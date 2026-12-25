"use strict";const e=id=>document.getElementById(id),M=window.SensorModel;
const state={level:"observe",interval:5,missing:false,outlier:false,noise:false,offset:false,correct:false,threshold:40,last:null};
const instructions={observe:"Start by comparing 1-minute and 10-minute intervals. More frequent sampling produces more observations in the same fictional window, not automatically more accurate data.",uncertainty:"Inject missing, out-of-range, noisy and offset readings. Compare raw values with quality-check results. Apply an offset correction only when its known reference supports it.",alert:"Use the latest scheduled checked sample to test a simple threshold. Try missing, invalid or uncalibrated input and see the rule withhold a decision."};
function msg(id,text,warn=false){e(id).textContent=text;e(id).classList.toggle("warn",warn)}
function el(tag,text="",cls=""){const a=document.createElement(tag);a.textContent=text;if(cls)a.className=cls;return a}
function invalidate(reason){state.last=null;e("data-panel").hidden=true;e("jump-results").hidden=true;e("rule").disabled=true;msg("run-state",reason||"Ready to collect a fictional 30-minute run.");msg("rule-state","Collect simulated data first.")}
function updateControls(){
 document.querySelectorAll("[data-level]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.level===state.level)));
 e("instructions").textContent=instructions[state.level];e("fault-controls").hidden=state.level==="observe";e("rule-panel").hidden=state.level!=="alert";
 document.querySelectorAll("[data-fault]").forEach(b=>b.setAttribute("aria-pressed",String(state[b.dataset.fault])));
 e("calibrate").disabled=!state.offset;e("calibrate").setAttribute("aria-pressed",String(state.correct));
 e("calibrate").textContent=state.correct?"Applied known −12 a.u. correction":"Apply known −12 a.u. correction";
 e("interval").value=String(state.interval);e("samplePlan").textContent=String(Math.floor(M.WINDOW/state.interval)+1);
 e("intervalHint").textContent=`Every ${state.interval} virtual minute${state.interval===1?"":"s"}, from minute 0 to minute 30 inclusive.`;
 e("threshold").value=String(state.threshold);e("thresholdValue").textContent=String(state.threshold);
}
function selectLevel(level){state.level=level;if(level==="observe"){state.missing=state.outlier=state.noise=state.offset=state.correct=false;invalidate("Return to the clean observation fixture. Collect again.")}
 else if(state.last){plot(state.last);msg("rule-state","Test the rule when you're ready.");e("rule").disabled=false;}
 else invalidate("Choose settings, then collect fictional readings.");
 updateControls()}
function value(v){return v===null?"Unknown":String(v)}
function svgNode(tag,attrs={},text=""){const a=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,String(v));if(text)a.textContent=text;return a}
function segments(rows,key){const runs=[];let current=[];for(const r of rows){if(r[key]===null||r.kind==="zero-reference"){if(current.length)runs.push(current);current=[]}else current.push(r)}if(current.length)runs.push(current);return runs}
function plot(result){
 const svg=e("plot");svg.replaceChildren();const rows=result.rows;
 svg.append(svgNode("title",{id:"plot-title"},"Fictional moisture sensor data"),svgNode("desc",{id:"plot-desc"},`Thirty virtual minutes; ${result.summary.scheduled} scheduled samples, ${result.summary.missing} missing, ${result.summary.rejected} rejected. The square marker at minute 0 is a distinct reference check excluded from the pot trend and mean. Missing readings are shown at the top independent of y-value. See the reading log for all values.`));
 const L=46,R=420,T=29,B=240,x=t=>L+(R-L)*t/30,y=v=>B-(B-T)*v/140;
 for(const v of [0,50,100,140]){svg.append(svgNode("line",{x1:L,y1:y(v),x2:R,y2:y(v),stroke:"#cad9c8","stroke-width":1}),svgNode("text",{x:L-7,y:y(v)+5,class:"axis-tick","text-anchor":"end",fill:"#486354","font-size":14},String(v)))}
 for(const t of [0,10,20,30]){svg.append(svgNode("line",{x1:x(t),y1:T,x2:x(t),y2:B,stroke:"#e0e8dc","stroke-width":1}),svgNode("text",{x:x(t),y:B+21,class:"axis-tick","text-anchor":"middle",fill:"#486354","font-size":14},String(t)))}
 svg.append(svgNode("line",{x1:L,y1:B,x2:R,y2:B,stroke:"#566c58","stroke-width":1.4}));
 if(state.level==="alert"){svg.append(svgNode("line",{x1:L,y1:y(state.threshold),x2:R,y2:y(state.threshold),"data-series":"threshold",stroke:"#ad3971","stroke-width":2.2,"stroke-dasharray":"6 4"}))}
 e("threshold-legend").hidden=state.level!=="alert";
 for(const run of segments(rows,"clean")){if(run.length>1)svg.append(svgNode("polyline",{points:run.map(r=>`${x(r.elapsed_min)},${y(r.clean)}`).join(" "),"data-series":"clean",fill:"none",stroke:"#136e46","stroke-width":2.6,"stroke-linejoin":"round"}))}
 for(const run of segments(rows,"mean3")){if(run.length>1)svg.append(svgNode("polyline",{points:run.map(r=>`${x(r.elapsed_min)},${y(r.mean3)}`).join(" "),"data-series":"mean",fill:"none",stroke:"#205eaf","stroke-width":3.1,"stroke-dasharray":"4 3","stroke-linejoin":"round"}))}
 for(const r of rows){const xx=x(r.elapsed_min);
 if(r.kind==="zero-reference"){
  const marker=(val,label,filled)=>{const yy=y(Math.min(140,Math.max(0,val)));const q=svgNode("rect",{"data-series":"reference","data-reference-kind":label,x:xx-4.3,y:yy-4.3,width:8.6,height:8.6,rx:.5,fill:filled?"#7444a0":"#fff",stroke:"#7444a0","stroke-width":1.8});q.append(svgNode("title",{},`Minute 0 separate reference check: ${label} ${val} a.u., ${r.quality}. Excluded from pot trend and mean.`));svg.append(q)};
  if(r.raw!==null)marker(r.raw,r.clean===r.raw?"raw and checked":"raw",false);
  if(r.clean!==null&&r.clean!==r.raw)marker(r.clean,"checked",true);
  continue;
 }
 if(r.raw===null){const m=svgNode("text",{"data-series":"missing",x:xx,y:17,"text-anchor":"middle",fill:"#822f39","font-size":19,"font-weight":800},"×");m.append(svgNode("title",{},`Minute ${r.elapsed_min}: missing, not zero`));svg.append(m)}
 else{const p=svgNode("circle",{"data-series":"raw","data-rejected":String(r.clean===null),cx:xx,cy:y(Math.min(140,Math.max(0,r.raw))),r:4.1,fill:r.clean===null?"#982d30":"#a75b16",stroke:"#fff","stroke-width":.8});p.append(svgNode("title",{},`Minute ${r.elapsed_min}: raw ${r.raw} a.u., ${r.quality}`));svg.append(p)}
 if(r.clean!==null){const yy=y(r.clean);const mark=svgNode("path",{"data-series":"checked-point",d:`M ${xx} ${yy-3.3} L ${xx+3.3} ${yy} L ${xx} ${yy+3.3} L ${xx-3.3} ${yy} Z`,fill:"#136e46",stroke:"#fff","stroke-width":.5});mark.append(svgNode("title",{},`Minute ${r.elapsed_min}: checked ${r.clean} a.u.`));svg.append(mark)}
 if(r.mean3!==null){svg.append(svgNode("circle",{"data-series":"mean-point",cx:xx,cy:y(r.mean3),r:2.8,fill:"#205eaf",stroke:"#fff","stroke-width":.6}))}}
}
function render(result){state.last=result;e("data-panel").hidden=false;e("jump-results").hidden=false;
 for(const k of ["scheduled","present","missing","rejected","eligible"])e(k).textContent=String(result.summary[k]);
 plot(result);
 const last=result.rows.at(-1);e("latest-time").textContent=last.timestamp_utc.replace("T"," ").replace(".000Z","Z");e("latest-raw").textContent=value(last.raw)+(last.raw===null?"":" a.u.");e("latest-clean").textContent=value(last.clean)+(last.clean===null?"":" a.u.");e("latest-quality").textContent=last.quality;
 const table=e("table");table.replaceChildren(...result.rows.map(r=>{const tr=el("tr");if(r.raw===null)tr.className="missing";else if(r.clean===null)tr.className="bad";tr.dataset.minute=String(r.elapsed_min);for(const [key,val] of [["timestamp",r.timestamp_utc.replace("T"," ").replace(".000Z","Z")],["kind",r.kind],["unit",r.unit],["raw",r.raw],["clean",r.clean],["mean3",r.mean3],["quality",r.quality]]){const td=el("td",val===null?"—":String(val),["raw","clean","mean3"].includes(key)?"num":"");td.dataset.field=key;if(val===null)td.setAttribute("aria-label","Unknown / unavailable");tr.append(td)}return tr}));
 const zero=result.rows.filter(r=>r.raw===0).length,checkedZero=result.rows.filter(r=>r.clean===0).length,means=result.rows.filter(r=>r.mean3!==null).length;
 msg("plot-summary",`${result.summary.scheduled} scheduled · ${result.summary.present} observed · ${result.summary.missing} missing · ${result.summary.rejected} rejected. ${zero?"A genuine raw numeric zero is present.":checkedZero?"A checked numeric zero is present after known correction.":"No raw or checked zero in this run."} The minute-0 reference is a separate check, not part of the pot trend. The 3-reading pot mean is available at ${means} scheduled times. The checked series and mean leave missing and rejected values unavailable.`);
 e("rule").disabled=false;msg("rule-state","Latest readings loaded. Choose a threshold and test the rule.");
 msg("run-state",`Collected ${result.summary.present} fictional observations at ${result.summary.scheduled} scheduled times. Use Jump to results to inspect the plot and quality log.`);
}
document.querySelectorAll("[data-level]").forEach(b=>b.onclick=()=>selectLevel(b.dataset.level));
e("interval").onchange=()=>{state.interval=Number(e("interval").value);updateControls();invalidate("Sampling interval changed. Collect a new fictional run.")};
document.querySelectorAll("[data-fault]").forEach(b=>b.onclick=()=>{const k=b.dataset.fault;state[k]=!state[k];if(!state.offset)state.correct=false;updateControls();invalidate("Fault settings changed. Collect again to inspect the result.")});
e("calibrate").onclick=()=>{if(!state.offset)return;state.correct=!state.correct;updateControls();invalidate("Calibration setting changed. Collect again to compare checked values.")};
e("run").onclick=()=>{render(M.generate(state))};
e("jump-results").onclick=event=>{event.preventDefault();if(!state.last)return;e("data-panel").focus({preventScroll:true});e("data-panel").scrollIntoView({block:"start"})};
e("reset").onclick=()=>{Object.assign(state,{interval:5,missing:false,outlier:false,noise:false,offset:false,correct:false,threshold:40});updateControls();invalidate("Settings reset. Collect a new run.")};
e("threshold").oninput=()=>{state.threshold=Number(e("threshold").value);e("thresholdValue").textContent=String(state.threshold);if(state.last){plot(state.last);msg("rule-state","Threshold changed. Test the rule again.")}};
e("rule").onclick=()=>{if(!state.last)return;const d=M.decision(state.last,state.threshold);msg("rule-state",d.label+" · "+d.reason,d.state==="withheld");e("rule-state").focus({preventScroll:true})};
e("download").onclick=()=>{if(!state.last)return;const url=URL.createObjectURL(new Blob([M.csv(state.last)],{type:"text/csv"})),a=document.createElement("a");a.href=url;a.download="fictional-sensor-readings.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
function size(on){document.body.classList.toggle("large",on);e("labLargeText").setAttribute("aria-pressed",String(on));e("labLargeText").textContent=on?"Standard text":"Larger text"}try{size(sessionStorage.getItem("ai-guide-large")==="true")}catch{size(false)}
e("labLargeText").onclick=()=>{const on=!document.body.classList.contains("large");size(on);try{sessionStorage.setItem("ai-guide-large",String(on))}catch{}};
updateControls();invalidate();
