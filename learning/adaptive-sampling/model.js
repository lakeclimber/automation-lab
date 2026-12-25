"use strict";
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AdaptiveLab=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const HORIZON=180, STEPS=[1,2,3,5,10,15,30], fixedIntervals=[1,5,15,30];
 function median(xs){if(!xs.length)return null;const s=[...xs].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2}
 function mad(xs){const m=median(xs);return m===null?null:median(xs.map(x=>Math.abs(x-m)))}
 function makeScenario(id){
  if(!["steady","burst","batch","missing"].includes(id))throw new Error("Unknown scenario");
  let total=0;const truth=[];
  const event={steady:5,burst:83,batch:13,missing:34}[id];
  for(let t=0;t<=HORIZON;t++){
   let gain=0;
   if(t>0){
    if(id==="steady")gain=t>=5?6:0;
    if(id==="burst")gain=t>=83&&t<=88?100:t>=89&&t<=113?9:0;
    if(id==="batch")gain=t>=13&&t<=125?12:0;
    if(id==="missing")gain=t>=34&&t<=48?20:t>=49?3:0;
   }
   total+=gain;truth.push(total)
  }
  const visible=truth.map((v,t)=>id==="batch"?truth[Math.max(0,Math.floor((t-7)/10)*10)]:id==="missing"&&((t>=28&&t<=52)||(t>=112&&t<=118))?null:v);
  return {id,truth,visible,event,trigger:truth[event],horizon:HORIZON};
 }
 function validateSettings(s){
  if(!Number.isFinite(s.budget)||s.budget<1||!Number.isFinite(s.allowedRate)||s.allowedRate<1||![5,15,30].includes(s.freshness))throw new Error("Invalid budget, rate or freshness");
 }
 function nextInterval(state,t,value,settings){
  validateSettings(settings);
  const prior=state.last,prev=state.rates.slice(-5),priorMedian=median(prev),priorMAD=mad(prev);
  if(value===null||!Number.isFinite(value)||value<0){
   state.stable=0;state.interval=1;return {next:1,rate:null,median:priorMedian,mad:priorMAD,reason:"Missing reading; retry in 1 min",stable:0,deltaTime:null}
  }
  if(!prior){
   state.last={t,value};state.stable=0;state.interval=1;return {next:1,rate:null,median:null,mad:null,reason:"Baseline; collect another reading",stable:0,deltaTime:null}
  }
  const dt=t-prior.t;if(dt<=0)throw new Error("Timestamps must increase");
  const delta=value-prior.value,rate=delta/dt;
  state.last={t,value};
  if(rate<0){state.rates=[];state.stable=0;state.interval=1;return {next:1,rate:null,median:null,mad:null,reason:"Total decreased; reset rate history",stable:0,deltaTime:dt}}
  state.rates.push(rate);state.rates=state.rates.slice(-5);
  const m=median(state.rates),d=mad(state.rates);
  // A conservative estimate, not an upper bound on future activity.
  const estimated=Math.max(1,rate,m+2*d);
  const budgetCandidate=Math.max(1,Math.min(settings.freshness,Math.floor(settings.budget/estimated)));
  const goal=STEPS.filter(x=>x<=budgetCandidate).at(-1);
  const surprise=priorMedian!==null&&Math.abs(rate-priorMedian)>Math.max(settings.allowedRate,3*(priorMAD??0));
  const surge=rate>settings.allowedRate||surprise;
  let reason;
  if(surge){state.interval=1;state.stable=0;reason="Large observed rate or change; shorten now"}
  else if(goal<state.interval){state.interval=goal;state.stable=0;reason="Error budget suggests a shorter gap"}
  else{
   const steady=priorMedian!==null&&Math.abs(rate-priorMedian)<=Math.max(1,settings.allowedRate*.25,2*(priorMAD??0));
   state.stable=steady?state.stable+1:0;
   if(goal>state.interval&&state.stable>=3){
    state.interval=STEPS.find(x=>x>state.interval&&x<=goal)||state.interval;state.stable=0;
    reason=rate===0?"Three stable intervals; lengthen cautiously (unchanged, not proof of no activity)":"Three stable intervals; lengthen one step";
   }else reason=goal<=state.interval?"Hold interval within budget and freshness cap":"Wait for 3 stable intervals before lengthening";
  }
  return {next:state.interval,rate,median:m,mad:d,reason,stable:state.stable,deltaTime:dt}
 }
 function evaluate(data,kind,settings){
  validateSettings(settings);
  const state={last:null,rates:[],stable:0,interval:1},rows=[];
  const fixed=kind==="adaptive"?null:Number(kind);
  if(fixed!==null&&!fixedIntervals.includes(fixed))throw new Error("Unknown policy");
  for(let t=0;t<=data.horizon;){
   const value=data.visible[t]??null;let info;
   if(fixed===null)info=nextInterval(state,t,value,settings);
   else{const prior=state.last,dt=prior?t-prior.t:null;info={next:fixed,rate:value!==null&&prior&&value>=prior.value?(value-prior.value)/dt:null,median:null,mad:null,reason:value===null?"Missing reading; fixed timer unchanged":"Fixed interval",stable:null,deltaTime:value!==null&&prior?dt:null};if(value!==null)state.last={t,value}}
   rows.push({t,value,...info});t+=info.next;
  }
  const byTime=new Map(rows.map(r=>[r.t,r]));let last=null,age=null,errors=[],held=[],maxAge=0;
  for(let t=0;t<=data.horizon;t++){
   const row=byTime.get(t);if(row&&row.value!==null){last=row.value;age=t}
   held.push(last);
   if(last!==null){errors.push(Math.abs(data.truth[t]-last));maxAge=Math.max(maxAge,t-age)}
  }
  const detected=rows.find(r=>r.t>=data.event&&r.value!==null&&r.value>=data.trigger);
  const sum=errors.reduce((a,b)=>a+b,0);
  return {kind,rows,held,calls:rows.length,valid:rows.filter(r=>r.value!==null).length,missing:rows.filter(r=>r.value===null).length,mae:errors.length?sum/errors.length:null,maxError:errors.length?Math.max(...errors):null,maxAge,coverage:errors.length,overBudget:errors.filter(e=>e>settings.budget).length,detectedAt:detected?.t??null,delay:detected?detected.t-data.event:null}
 }
 return {HORIZON,STEPS,fixedIntervals,median,mad,makeScenario,nextInterval,evaluate,validateSettings};
});
