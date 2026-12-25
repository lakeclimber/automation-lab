"use strict";
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.CompareLab=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const hooks=["question","action"],cohorts=["curiosity","motion"],lengths=[6,10],sampleSizes=[20,40,80],repeatCounts=[1,3,6,12],seeds=[11,37,73];
 const defaults=()=>({a:{hook:"question",cohort:"curiosity",length:6},b:{hook:"action",cohort:"curiosity",length:6},size:40,repeats:6,seed:11,missing:false,zero:false});
 function validate(s){for(const c of [s.a,s.b])if(!c||!hooks.includes(c.hook)||!cohorts.includes(c.cohort)||!lengths.includes(c.length))throw Error("Invalid condition");if(!sampleSizes.includes(s.size)||!repeatCounts.includes(s.repeats)||!seeds.includes(s.seed)||typeof s.missing!=="boolean"||typeof s.zero!=="boolean")throw Error("Invalid repeated-trial settings")}
 // A deterministic 32-bit integer mixer. Shared seed/trial/viewer gives matched simulated draws.
 function uniform(seed,trial,viewer){let x=(seed+Math.imul(trial+1,0x9e3779b1)+Math.imul(viewer+1,0x85ebca6b))|0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296}
 function probability(c,seed,trial,zero){if(zero&&trial===0)return 0;const preferred=(c.cohort==="curiosity"&&c.hook==="question")||(c.cohort==="motion"&&c.hook==="action");const duration=c.length===6?0.03:-0.12,variation=(uniform(seed,trial,999)-.5)*.22;return Math.min(1,Math.max(0,.45+(preferred?.16:-.12)+duration+variation))}
 function retained(c,s,trial){const p=probability(c,s.seed,trial,s.zero);let n=0;for(let i=0;i<s.size;i++)if(uniform(s.seed,trial,i)<p)n++;return n}
 function assess(s){const differences=[];if(s.a.hook!==s.b.hook)differences.push("hook");if(s.a.length!==s.b.length)differences.push("clip length");if(s.a.cohort!==s.b.cohort)differences.push("audience sample");return {differences,fair:differences.length===1&&differences[0]==="hook",identical:differences.length===0}}
 function compare(s){
  validate(s);const design=assess(s),rows=[];
  for(let t=0;t<s.repeats;t++){const a=retained(s.a,s,t),rawB=retained(s.b,s,t),b=s.missing&&t===Math.min(1,s.repeats-1)?null:rawB;rows.push({trial:t+1,a,b,aRate:a/s.size*100,bRate:b===null?null:b/s.size*100,delta:b===null?null:(b-a)/s.size*100})}
  const paired=rows.filter(r=>r.delta!==null),n=paired.length;
  const sum=k=>paired.reduce((total,r)=>total+r[k],0),aRate=n?sum("a")/(n*s.size)*100:null,bRate=n?sum("b")/(n*s.size)*100:null;
  const delta=n?sum("delta")/n:null,range=n?[Math.min(...paired.map(r=>r.delta)),Math.max(...paired.map(r=>r.delta))]:null;
  return {design,rows,n,missing:rows.length-n,aRate,bRate,delta,range,winner:delta===null?"unknown":Math.abs(delta)<1e-9?"tie":delta>0?"B":"A",aHigher:paired.filter(r=>r.delta<0).length,bHigher:paired.filter(r=>r.delta>0).length,ties:paired.filter(r=>r.delta===0).length};
 }
 // Same conditions, repeat count, sample size and seed; alter the shared cohort only.
 function compareCohorts(s){validate(s);return cohorts.map(cohort=>({cohort,...compare({...s,a:{...s.a,cohort},b:{...s.b,cohort}})}))}
 return{defaults,hooks,cohorts,lengths,sampleSizes,repeatCounts,seeds,uniform,probability,retained,assess,compare,compareCohorts,validate}
});
