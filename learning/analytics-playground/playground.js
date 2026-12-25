"use strict";
const $=id=>document.getElementById(id);
const fields=["Views","Reach","Likes","Comments","Saved","Shares"];
const normal=[120,80,9,0,null,3];
const configurations={
ocr:{source:"Dashboard pixels",processor:"Read text (OCR)",scenarios:[["clear","Clear picture"],["blur","Blurry picture (simulation)"]]},
dom:{source:"Rendered DOM",processor:"Select metric nodes",scenarios:[["normal","Page as expected"],["changed","Views node removed"]]},
api:{source:"Authorised endpoint",processor:"Parse returned JSON",scenarios:[["normal","Response available"],["lag","Older response (simulation)"],["denied","Permission denied (simulation)"]]}
};
let method="ocr",scenario="clear",currentValues=[],records=[];
function render(){
 const c=configurations[method];$("sourceNode").textContent=c.source;$("processNode").textContent=c.processor;
 document.querySelectorAll("[data-method]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.method===method)));
 $("scenarios").replaceChildren(...c.scenarios.map(([k,label])=>{let b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-pressed",String(k===scenario));b.onclick=()=>{scenario=k;render();};return b;}));
 let values=[...normal],note="",structure="";
 if(method==="ocr"){
   $("visualImage").hidden=false;$("visualStructure").hidden=true;$("visualImage").classList.toggle("blurred",scenario==="blur");
   note="Clear picture: actual recorded Tesseract result.";
   if(scenario==="blur"){values[0]=null;note="Simulated OCR failure: the blurred number cannot be trusted, so the log leaves views unavailable.";}
 } else {
   $("visualImage").hidden=true;$("visualStructure").hidden=false;
   if(method==="dom"){const nodes=[...document.querySelectorAll("#dashboard [data-metric]")].filter(n=>scenario!=="changed"||n.dataset.metric!=="views");values=fields.map(f=>{const n=nodes.find(n=>n.dataset.metric===f.toLowerCase());const v=n?.querySelector("strong").textContent.trim();return v&&/^\d+$/.test(v)?Number(v):null;});structure=nodes.map(n=>"<metric "+n.dataset.metric+"> "+n.querySelector("strong").textContent).join("\n");note=scenario==="changed"?"The views node is absent from the selected DOM. No guessing or OCR required.":"Read the actual synthetic DOM elements without an image.";}
   else{if(scenario==="lag"){values[0]=90;note="Simulated delayed API: the older 90-view snapshot is valid, but not necessarily current.";}else if(scenario==="denied"){values=fields.map(()=>null);note="Simulated permission error: no data returned. Nothing should be recorded as zero.";}else{note="Mock response: the API returns numbers, and omits saves.";}structure=scenario==="denied"?'HTTP 403 · permission denied':JSON.stringify(Object.fromEntries(fields.map((f,i)=>[f.toLowerCase(),values[i]]).filter(([,v])=>v!==null)),null,2);}
   $("visualStructure").textContent=structure;
 }
 $("sourceNote").textContent=method==="ocr"?"Actual screenshot of a fictional dashboard; blur behavior is a simulation.":method==="dom"?"Live extraction from the synthetic DOM.":"Fictional API response; no network request.";
 $("tiles").replaceChildren(...fields.map((f,i)=>{const el=document.createElement("div");el.className="tile";const name=document.createElement("small"),val=document.createElement("b"),bar=document.createElement("div"),fill=document.createElement("i");name.textContent=f;val.textContent=values[i]===null?"—":String(values[i]);val.setAttribute("aria-label",values[i]===null?"Unavailable":String(values[i]));bar.className="bar";bar.setAttribute("aria-hidden","true");fill.style.width=(values[i]===null?0:Math.min(100,values[i]/120*100))+"%";bar.append(fill);el.append(name,val,bar);return el;}));
 currentValues=[...values];$("feedback").textContent=note;
}
document.querySelectorAll("[data-method]").forEach(b=>b.addEventListener("click",()=>{method=b.dataset.method;scenario=configurations[method].scenarios[0][0];render();}));
render();

function showLog(){const host=$("logEntries");host.replaceChildren(...records.map(r=>{const row=document.createElement("div");row.className="tile";const label=document.createElement("strong"),data=document.createElement("small");label.textContent=r.method.toUpperCase()+" · "+r.scenario+" · "+r.timestamp;data.textContent=fields.map((f,i)=>f+": "+(r.values[i]===null?"Unavailable":r.values[i])).join(" · ");row.append(label,data);return row;}));if(!records.length){const p=document.createElement("p");p.className="muted";p.textContent="Your recorded snapshots will appear here.";host.append(p);}}
$("recordSnapshot").onclick=()=>{records.unshift({method,scenario,timestamp:new Date().toISOString(),values:[...currentValues]});showLog();};$("clearSnapshots").onclick=()=>{records=[];showLog();};
