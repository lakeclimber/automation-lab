"use strict";
const e=id=>document.getElementById(id);
const original=new TextEncoder().encode("Automation Lab sample\nKeep an independent copy.\n"),altered=original.slice();altered[0]^=1;
const MAX_SAMPLE=10*1024*1024;
let level="easy",copy=null,hashOriginal=null,runId=0;
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
function status(text,bad=false){e("status").textContent=text;e("status").className="status"+(bad?" bad":"");}
function compare(text,bad=false){e("compareSummary").textContent=text;e("compareSummary").className="compare-summary"+(bad?" bad":"")}
function path(key,state,text){e("path-"+key).dataset.state=state;e("path-"+key+"-state").textContent=text}
function ready(){return hashOriginal!==null;}
function clearReturn(){e("hashReturn").textContent="No returned file yet.";e("returnedSize").textContent="No restored bytes yet.";path("return","pending","Not retrieved");path("compare","pending","Not checked");compare("Waiting for a returned sample and comparison.")}
function focusResult(){e("status").focus({preventScroll:true});e("status").scrollIntoView({block:"nearest"})}
async function verify(bytes,origin,wantsFocus=true){
 const ticket=++runId;
 if(!ready()){status("SHA-256 is unavailable. Open the lab through HTTPS or localhost.",true);path("compare","bad","Unavailable");compare("No verified restore: SHA-256 unavailable.",true);return;}
 e("hashReturn").textContent="Calculating…";e("returnedSize").textContent=bytes.byteLength+" bytes";
 path("return","ready","Returned · "+bytes.byteLength+" bytes");path("compare","checking","Calculating SHA-256");compare("Calculating the returned fingerprint…");
 try{
 const h=await sha(bytes);if(ticket!==runId)return;
 e("hashReturn").textContent=h+"\n"+bytes.byteLength+" bytes";const equal=h===hashOriginal;
 e("copyText").textContent=origin+" · "+bytes.byteLength+" bytes";
 path("compare",equal?"pass":"bad",equal?"Match · verified sample":"Mismatch · reject");
 status(equal?"PASS: returned bytes match the known original. This verifies only this sample.":"FAIL: fingerprint does not match. Do not mark this as a verified restore.",!equal);
 compare(equal?"Fingerprints match · this returned sample has the same bytes as the known original.":"Fingerprints differ · reject this returned sample, even if its size or name matches.",!equal);
 if(wantsFocus)focusResult();
 }catch(error){if(ticket===runId){status("Could not calculate the fingerprint.",true);e("hashReturn").textContent="Not checked";path("compare","bad","Check failed");compare("The fingerprint check failed. No verified restore.",true)}}
}
const titles={easy:"Easy: make a separate copy",mid:"Intermediate: compare file fingerprints",hard:"Advanced: detect a damaged restore"};
const instructions={easy:"Save the fictional sample to a simulated secondary storage slot, then restore it. The slot exists only in browser memory, not Telegram.",mid:"Compare the known original fingerprint with the returned fictional sample you select. Its filename is not proof of integrity.",hard:"Compare the intact and same-size altered samples. The alternate candidate changes one byte; use actual SHA-256 to detect it."};
function setLevel(value){
 runId++;level=value;copy=null;for(const k of ["easy","mid","hard"])e(k).setAttribute("aria-pressed",String(k===value));
 e("easyActions").hidden=value!=="easy";e("midActions").hidden=value!=="mid";e("hardActions").hidden=value!=="hard";
 e("restore").disabled=true;e("copyText").textContent=value==="hard"?"Two generated candidates available.":"No verified separate copy yet.";
 e("restored").value="";e("title").textContent=titles[value];e("instruction").textContent=instructions[value];clearReturn();
 e("copyHint").textContent={easy:"In-memory secondary slot",mid:"Storage location not verified",hard:"Simulated return candidates"}[value];
 path("copy",value==="hard"?"ready":"pending",value==="hard"?"Two synthetic candidates":value==="mid"?"Location not tracked":"No copy yet");
 status(ready()?"Ready. Try this level.":"Calculating the original fingerprint…");
}
function download(bytes,type,name){const url=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
for(const k of ["easy","mid","hard"])e(k).addEventListener("click",()=>setLevel(k));
e("saveCopy").addEventListener("click",()=>{runId++;copy=original.slice();clearReturn();e("copyText").textContent="Saved in simulated slot · "+copy.byteLength+" bytes";e("restore").disabled=false;path("copy","ready","In-memory copy saved");status("Simulated copy exists. Restore it to verify the actual returned bytes.");});
e("restore").addEventListener("click",()=>{if(copy)verify(copy,"Simulated secondary copy");});
e("download").addEventListener("click",()=>{download(original,"text/plain","sample-note.txt");path("copy","ready","Download requested");status("Sample download requested. Its storage location is not verified. Choose the returned sample to check its bytes.");});
e("manifest").addEventListener("click",()=>{if(ready())download(JSON.stringify({source:"synthetic",name:"sample-note.txt",bytes:original.byteLength,sha256:hashOriginal},null,2)+"\n","application/json","sample-receipt.json");});
e("restored").addEventListener("change",async()=>{
 const file=e("restored").files[0];if(!file)return;const ticket=++runId;clearReturn();
 if(file.size>MAX_SAMPLE){e("hashReturn").textContent="Not checked";e("copyText").textContent="No sample bytes read.";path("return","bad","Over 10 MiB limit");path("compare","bad","Not checked");status("Sample checker limit: 10 MiB (about 10.5 MB). This file was not read. Use only the generated fictional sample.",true);compare("Oversized file not checked; no verified restore.",true);return;}
 try{const bytes=new Uint8Array(await file.arrayBuffer());if(ticket===runId){path("copy","ready","Local sample selected");verify(bytes,"Selected local sample")}}catch{if(ticket===runId){status("Could not read the selected sample.",true);path("return","bad","Read failed");path("compare","bad","Not checked");compare("No verified restore: file read failed.",true)}}
});
e("intact").addEventListener("click",()=>{path("copy","ready","Intact candidate chosen");verify(original.slice(),"Intact simulated restore")});
e("tamper").addEventListener("click",()=>{path("copy","ready","Altered candidate chosen");verify(altered,"Altered simulated restore")});
function size(on){document.body.classList.toggle("large",on);e("labLargeText").setAttribute("aria-pressed",String(on));e("labLargeText").textContent=on?"Standard text":"Larger text"}
try{size(sessionStorage.getItem("ai-guide-large")==="true")}catch{size(false)}
e("labLargeText").onclick=()=>{const on=!document.body.classList.contains("large");size(on);try{sessionStorage.setItem("ai-guide-large",String(on))}catch{}};
e("originalText").textContent=original.byteLength+" bytes · fictional sample";e("originalSize").textContent=original.byteLength+" bytes";setLevel("easy");
(async()=>{try{hashOriginal=await sha(original);e("hashOriginal").textContent=hashOriginal+"\n"+original.byteLength+" bytes";e("manifest").disabled=false;status("Ready. "+(level==="easy"?"Save and restore the example copy.":level==="mid"?"Choose the returned fictional sample.":"Compare both generated candidates."));}catch{e("hashOriginal").textContent="SHA-256 unavailable";status("Open through HTTPS or localhost.",true);e("manifest").disabled=true;path("original","bad","Fingerprint unavailable")}})();
