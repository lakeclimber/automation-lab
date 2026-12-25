"use strict";
const data=[
 {id:"m01",sender:"Ari",direction:"incoming",timestamp:"2026-01-01T09:00:00Z",text:"Can we test the sample page?"},
 {id:"m02",sender:"Me",direction:"outgoing",timestamp:"2026-01-01T09:01:00Z",text:"Yes, use fictional messages only."},
 {id:"m03",sender:"Ari",direction:"incoming",timestamp:"2026-01-01T09:02:00Z",text:"I found the message class."},
 {id:"m04",sender:"Me",direction:"outgoing",timestamp:"2026-01-01T09:03:00Z",text:"Great. Let's extract a few fields."},
 {id:"m05",sender:"Ari",direction:"incoming",timestamp:"2026-01-01T09:04:00Z",text:"Does this include older messages?"},
 {id:"m06",sender:"Me",direction:"outgoing",timestamp:"2026-01-01T09:05:00Z",text:"Only if they're loaded and selected."}
];
const byId=id=>document.getElementById(id);
const fixture=byId("fixture"), input=byId("selector");
let loaded=3, result=null;
function el(tag, cls, text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function mount(){
 fixture.replaceChildren();
 for(const m of data.slice(-loaded)){
  const node=el("article","message");
  node.dataset.id=m.id;node.dataset.direction=m.direction;
  const time=el("time","",m.timestamp.slice(11,16)+" UTC");time.dateTime=m.timestamp;
  node.append(el("span","sender",m.sender),time,el("span","body",m.text));
  fixture.append(node);
 }
 byId("mounted").textContent=loaded+" / "+data.length;
 byId("load").disabled=loaded===data.length;
 byId("htmlView").textContent=Array.from(fixture.children, n=>n.outerHTML.replace(/><span/g, ">\n  <span").replace(/><time/g, ">\n  <time").replace(/><\/article>/g, ">\n</article>")).join("\n\n");
}
function invalidate(reason){
 result=null;byId("download").disabled=true;byId("jsonView").textContent="Run the extraction to see your output.";
 byId("coverage").textContent=reason||"Capture a selection to see coverage.";
 for(const node of fixture.querySelectorAll(".selected"))node.classList.remove("selected");
 byId("status").classList.remove("error");byId("status").textContent="Ready.";
}
function extract(){
 invalidate();
 const selector=input.value.trim();let nodes;
 try{
  if(!selector)throw new Error("Enter a CSS selector.");
  nodes=Array.from(fixture.querySelectorAll(selector));
  if(nodes.some(node=>!node.matches(".message")||node.parentElement!==fixture))throw new Error("Select message cards, not their child elements. Try .message.");
 }catch(error){
  byId("status").textContent=error instanceof DOMException?"Invalid CSS selector. Try .message.":error.message;
  byId("status").classList.add("error");return;
 }
 const messages=nodes.map(node=>({
  id:node.getAttribute("data-id"),
  sender:node.querySelector(".sender").textContent,
  direction:node.getAttribute("data-direction"),
  timestamp:node.querySelector("time").dateTime,
  text:node.querySelector(".body").textContent
 }));
 const full=loaded===data.length&&messages.length===data.length;
 result={schema_version:1,source:"synthetic-dom-lab",selector,coverage:{status:full?"complete_synthetic_fixture":"partial",known_fixture_total:data.length,mounted:loaded,captured:messages.length},messages};
 nodes.forEach(node=>node.classList.add("selected"));
 byId("jsonView").textContent=JSON.stringify(result,null,2);
 byId("coverage").textContent=full?"Complete for this known six-message fixture only. Real chats may have unknown totals.":"Partial: "+messages.length+" captured out of "+data.length+" known synthetic messages; "+loaded+" currently mounted.";
 byId("status").textContent=messages.length+" message"+(messages.length===1?"":"s")+" matched.";
 byId("download").disabled=false;
}
function preset(value){input.value=value;extract();}
byId("all").addEventListener("click",()=>preset(".message"));
byId("outgoing").addEventListener("click",()=>preset('.message[data-direction="outgoing"]'));
byId("extract").addEventListener("click",extract);
input.addEventListener("input",()=>invalidate("Selector changed; run extraction before downloading."));
input.addEventListener("keydown",e=>{if(e.key==="Enter")extract();});
byId("load").addEventListener("click",()=>{loaded=data.length;mount();invalidate("Earlier messages mounted; extract again to update the result.");});
byId("reset").addEventListener("click",()=>{loaded=3;input.value=".message";mount();invalidate();extract();});
byId("download").addEventListener("click",()=>{
 if(!result)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)+"\n"],{type:"application/json"}));
 const a=el("a");a.href=url;a.download="synthetic-chat-export.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
byId("codeView").textContent=`const root = document.querySelector("#fixture");
const nodes = root.querySelectorAll(selector);
const records = Array.from(nodes, node => ({
  id: node.getAttribute("data-id"),
  sender: node.querySelector(".sender").textContent,
  direction: node.getAttribute("data-direction"),
  timestamp: node.querySelector("time").dateTime,
  text: node.querySelector(".body").textContent
}));
const json = JSON.stringify(records, null, 2);`;
mount();extract();
