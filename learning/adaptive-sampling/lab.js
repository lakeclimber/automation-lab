"use strict";
(function(){
 const M=window.AdaptiveLab,e=id=>document.getElementById(id),fmt=v=>v===null?"—":Number.isInteger(v)?String(v):v.toFixed(1);
 let scenario="burst", result=null;
 const notes={steady:"A small gain starts at minute 5 and continues regularly. A fixed timer can be enough for this case.",burst:"The count stays at genuine zero, then jumps rapidly near minute 83. The timer cannot see that jump until a later read.",batch:"The fictional provider exposes only occasional older totals. Repeated unchanged reads do not prove the underlying count is unchanged.",missing:"The provider is unavailable during two windows. A missing read is not zero; the last valid value is stale."};
 const n=(tag,text="",cls="")=>{const v=document.createElement(tag);v.textContent=text;if(cls)v.className=cls;return v};
 function getSettings(){return {budget:+e("budget").value,allowedRate:+e("allowed").value,freshness:+e("freshness").value}}
 function labels(){e("budget-label").textContent=e("budget").value+" counts";e("allowed-label").textContent=e("allowed").value+" counts/min";e("scenario-note").textContent=notes[scenario];for(const b of document.querySelectorAll("[data-scenario]"))b.setAttribute("aria-pressed",String(b.dataset.scenario===scenario))}
 function invalidate(){result=null;e("results").hidden=true;e("jump").disabled=true;e("status").textContent="Settings changed. Run the simulated timers to see new results."}
 function svg(tag,attrs,parent){const a=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,String(v));parent.append(a);return a}
 function draw(data,a,f){
  const chart=e("plot");[...chart.children].filter(x=>!["title","desc"].includes(x.localName)).forEach(x=>x.remove());
  const width=560,x=t=>83+width*t/data.horizon,y=v=>283-246*v/Math.max(1,...data.truth);
  const detectionEnd=a.detectedAt??data.horizon;
  svg("rect",{x:x(data.event),y:37,width:Math.max(1,x(detectionEnd)-x(data.event)),height:246,fill:"#fff0d3"},chart);
  for(let i=0;i<=3;i++){const v=Math.round(Math.max(...data.truth)*i/3);svg("line",{x1:83,y1:y(v),x2:643,y2:y(v),stroke:"#d9e3d5"},chart);svg("text",{x:75,y:y(v)+5,"text-anchor":"end"},chart).textContent=v}
  for(const t of [0,45,90,135,180]){svg("line",{x1:x(t),y1:37,x2:x(t),y2:283,stroke:"#e0e9dd"},chart);svg("text",{x:x(t),y:320,"text-anchor":t===0?"start":t===180?"end":"middle"},chart).textContent=t}
  function line(values,color,dash){let d="",fresh=true;for(let t=0;t<values.length;t++){if(values[t]===null){fresh=true;continue}d+=(fresh?"M":"L")+x(t)+","+y(values[t])+" ";fresh=false}svg("path",{d,stroke:color,"stroke-width":dash?2:3,fill:"none","stroke-dasharray":dash?"6 4":"none"},chart)}
  line(data.visible,"#a8712c",true);line(data.truth,"#17342a",false);
  // Causal estimates use a step, not interpolation through future readings.
  for(const [r,color,isSquare] of [[f,"#345fbc",true],[a,"#177f53",false]]){
   let d="",prior=null;for(let t=0;t<r.held.length;t++){let v=r.held[t];if(v===null){prior=null;continue}if(prior===null)d+="M"+x(t)+","+y(v)+" ";else d+="H"+x(t)+" V"+y(v)+" ";prior=v}svg("path",{d,stroke:color,"stroke-width":1.4,opacity:.65,fill:"none"},chart);
   for(const q of r.rows)if(q.value===null){svg("rect",{x:x(q.t)-2.8,y:isSquare?335:347,width:5.6,height:5.6,stroke:"#972b42","stroke-width":1.5,fill:"white"},chart)}else if(isSquare){svg("rect",{x:x(q.t)-3.1,y:y(q.value)-3.1,width:6.2,height:6.2,fill:color,stroke:"white","stroke-width":.7},chart)}else svg("circle",{cx:x(q.t),cy:y(q.value),r:3.4,fill:color,stroke:"white","stroke-width":.7},chart)
  }
  e("plot-desc").textContent="Dense synthetic reference starts at zero, ends at "+data.truth.at(-1)+". Event starts minute "+data.event+". Adaptive timer detects "+(a.detectedAt===null?"not within the experiment":"at minute "+a.detectedAt)+", fixed timer "+(f.detectedAt===null?"not within the experiment":"at minute "+f.detectedAt)+". Missing calls shown beneath the axis. Full numeric values are in the tables.";
 }
 function metrics(r,label){const box=n("article","","metric");box.append(n("h3",label),n("strong",r.calls+" calls"),n("small",r.valid+" valid · "+r.missing+" unavailable"));const ul=n("ul");for(const s of ["Mean error: "+fmt(r.mae)+" counts","Worst error: "+fmt(r.maxError)+" counts","Detection delay: "+(r.delay===null?"Not detected":r.delay+" min"),"Longest time since valid read: "+r.maxAge+" min","Scored minutes: "+r.coverage+"/181"])ul.append(n("li",s));box.append(ul);return box}
 function renderTable(data,results,a,f){
  const body=e("comparison");body.replaceChildren();for(const r of results){const row=n("tr"),head=n("th",r.kind==="adaptive"?"Adaptive":"Fixed "+r.kind+" min");head.scope="row";row.append(head);for(const v of [r.calls,r.missing,fmt(r.mae),fmt(r.maxError),r.overBudget,r.delay===null?"Not detected":r.delay+" min"])row.append(n("td",v));body.append(row)}
  const log=e("log");log.replaceChildren();for(const q of a.rows){const row=n("tr");if(q.value===null)row.className="missing";for(const v of [q.t,fmt(q.value),fmt(q.deltaTime),fmt(q.rate),fmt(q.median),fmt(q.mad),q.next+" min",q.reason])row.append(n("td",v));log.append(row)}
  const dense=e("dense-table"),am=new Map(a.rows.map(r=>[r.t,r.value])),fm=new Map(f.rows.map(r=>[r.t,r.value]));dense.replaceChildren();const observed=(map,t)=>!map.has(t)?"—":map.get(t)===null?"Missing":fmt(map.get(t));
  for(let t=0;t<=data.horizon;t++){const row=n("tr");for(const v of [t,data.truth[t],data.visible[t]===null?"Missing":fmt(data.visible[t]),observed(am,t),fmt(a.held[t]),observed(fm,t),fmt(f.held[t])])row.append(n("td",v));dense.append(row)}
 }
 function run(){
  const settings=getSettings(),data=M.makeScenario(scenario),a=M.evaluate(data,"adaptive",settings),f=M.evaluate(data,e("fixed").value,settings),results=[...M.fixedIntervals.map(k=>M.evaluate(data,k,settings)),a];result={data,a,f,settings,results};
  e("results").hidden=false;draw(data,a,f);e("metrics").replaceChildren(metrics(a,"Adaptive timer"),metrics(f,"Fixed "+f.kind+" min timer"));renderTable(data,results,a,f);
  e("result-summary").textContent="The synthetic event begins at minute "+data.event+". Adaptive "+(a.delay===null?"does not detect its changed count within the experiment":"first detects its changed count "+a.delay+" min later")+". Fixed "+f.kind+" min "+(f.delay===null?"does not detect it within the experiment":"detects it "+f.delay+" min later")+". These are calculated results, not forecasts.";
  e("budget-note").textContent="Adaptive spent "+a.overBudget+" scored minutes above the "+settings.budget+"-count error target; fixed "+f.kind+" min spent "+f.overBudget+". The budget is not guaranteed, and unchanged readings can conceal a delayed provider. "+(a.calls<f.calls?"Adaptive used fewer calls than this fixed timer.":a.calls>f.calls?"Adaptive used more calls than this fixed timer.":"Both timers used the same number of calls.")+" No timer is always best.";
  e("status").textContent="Simulation complete. "+a.calls+" adaptive calls; "+f.calls+" fixed calls. Inspect the calculated results.";e("jump").disabled=false;
 }
 const jump=()=>{if(!result)return;e("results").focus({preventScroll:true});e("results").scrollIntoView({block:"start"})};
 document.querySelectorAll("[data-scenario]").forEach(b=>b.onclick=()=>{scenario=b.dataset.scenario;labels();invalidate()});
 for(const id of ["budget","allowed","freshness","fixed"]){e(id).addEventListener("input",()=>{labels();invalidate()});e(id).addEventListener("change",()=>{labels();invalidate()})}
 e("run").onclick=run;e("rerun").onclick=()=>{run();jump()};e("jump").onclick=jump;
 e("reset").onclick=()=>{scenario="burst";e("budget").value=60;e("allowed").value=20;e("freshness").value=30;e("fixed").value=15;labels();invalidate();e("status").textContent="Reset. Ready to run again."};
 labels();
})();
