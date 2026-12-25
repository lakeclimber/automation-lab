"use strict";
(function(){
 const M=window.ImageEval,e=id=>document.getElementById(id);let ids=new Set(M.presets.balanced),preset="balanced",model=null,set="mixed",weight=.8,last=null,baseline=null;
 const n=(tag,text="",cls="")=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
 const pct=x=>Math.round(x*100)+"%",cap=s=>s[0].toUpperCase()+s.slice(1);
 const wording={warm:"Orange",cool:"Blue",circle:"Circle",square:"Square",abstain:"Unsure"};
 function bar(name,value){const box=n("div"),label=n("div","","bar-label"),track=n("div","","bar"),fill=n("span");label.append(n("span",name),n("strong",pct(value)));track.setAttribute("aria-hidden","true");fill.className="bar-pct";fill.style.width=pct(value);track.append(fill);box.append(label,track);return box}
 function canvas(tile){const c=document.createElement("canvas");c.width=M.SIZE;c.height=M.SIZE;c.setAttribute("aria-hidden","true");const ctx=c.getContext("2d");ctx.putImageData(new ImageData(tile.pixels,M.SIZE,M.SIZE),0,0);return c}
 function tileButton(tile,checked,kind){const b=n("button","","tile");b.type="button";b.dataset.tile=tile.id;b.setAttribute("aria-pressed",String(checked));b.setAttribute("aria-label","Image "+tile.id.split("-").pop().toUpperCase()+", "+wording[tile.color]+" "+wording[tile.label]+", "+kind);b.append(canvas(tile),n("strong",wording[tile.color]+" "+wording[tile.label]),n("small",kind));return b}
 function status(id,text,warn=false){const p=e(id);p.textContent=text;p.classList.toggle("warn",warn)}
 function renderTraining(){
   const grid=e("train-grid");grid.replaceChildren();
   for(const t of M.training){const b=tileButton(t,ids.has(t.id),ids.has(t.id)?"Included":"Excluded");
     b.onclick=()=>{const focus=t.id;ids.has(t.id)?ids.delete(t.id):ids.add(t.id);preset=null;invalidateTraining();renderTraining();grid.querySelector('[data-tile="'+focus+'"]').focus()};grid.append(b)}
   for(const name of Object.keys(M.presets))e(name).setAttribute("aria-pressed",String(preset===name));
   const counts=M.classes.map(c=>M.training.filter(t=>ids.has(t.id)&&t.label===c).length);
   status("train-summary",counts[0]+" circles · "+counts[1]+" squares selected"+(Math.min(...counts)===0?" · Both labels needed":Math.max(...counts)>Math.min(...counts)*2?" · Uneven class coverage":""),Math.min(...counts)===0);
   e("train").disabled=counts.includes(0);
 }
 function invalidateResult(reason){last=null;e("results").hidden=true;e("inspect-latest").disabled=true;e("test").disabled=!model;e("rerun").disabled=!model;status("test-status",reason||"Settings changed. Run a fresh held-out test to see the result.")}
 function invalidateTraining(){model=null;e("go-test").disabled=true;e("prototypes").hidden=true;invalidateResult("Training examples changed. Train again before testing.");status("train-status","Training examples changed. Ready to retrain.")}
 function choosePreset(name){preset=name;ids=new Set(M.presets[name]);invalidateTraining();renderTraining()}
 function train(){const result=M.train([...ids]);if(!result.ok){status("train-status",result.reason,true);return}
  model=result;const grid=e("prototype-grid");grid.replaceChildren();
  for(const c of M.classes){const p=model.prototypes[c],panel=n("article","","panel");panel.append(n("strong",wording[c]+" prototype · "+p.count+" tiles"),bar("Shape feature",p.shape),bar("Warm-colour share",p.warm));grid.append(panel)}
  e("prototypes").hidden=false;e("go-test").disabled=false;status("train-status","Trained locally on "+ids.size+" selected images. Now test the held-out set.");invalidateResult("Model trained. Run the held-out test.")}
 function renderTestSet(){for(const k of ["mixed","swap"])e(k).setAttribute("aria-pressed",String(set===k));const tiles=M[set],p=e("test-preview");p.replaceChildren();for(const c of M.classes){const selected=tiles.filter(t=>t.label===c),box=n("div","","panel");box.append(n("strong",selected.length+" unseen "+c+"s"),n("p",selected.filter(t=>t.color==="warm").length+" orange · "+selected.filter(t=>t.color==="cool").length+" blue"));p.append(box)}}
 function changeSet(v){set=v;renderTestSet();invalidateResult()}
 function updateWeight(v){weight=v/100;e("shape-weight").value=String(v);e("weight-label").textContent=v+"% shape · "+(100-v)+"% colour";invalidateResult();status("feature-status","Feature weights changed; run a new held-out test.")}
 function showDetail(t){for(const b of e("prediction-grid").children)b.setAttribute("aria-pressed",String(b.dataset.tile===t.id));const fmt=x=>x.toFixed(3);status("prediction-detail",wording[t.label]+" known · "+wording[t.prediction]+" predicted. Shape "+fmt(t.features.shape)+", warm share "+fmt(t.features.warm)+". Distance to circle "+fmt(t.distances.circle)+", square "+fmt(t.distances.square)+". Difference "+fmt(t.margin)+(t.prediction==="abstain"?" ≤ 0.12: too close, so abstain.":" > 0.12: choose nearest prototype."),t.prediction!==t.label)}
 function run(){if(!model)return;last=M.evaluate(model,set,weight);e("accuracy").textContent=pct(last.accuracy)+" ("+last.correct+"/"+last.total+")";e("answered").textContent=(last.total-last.abstained)+"/"+last.total;e("abstained").textContent=String(last.abstained);
  const m=e("matrix-body");m.replaceChildren();for(const c of M.classes){const tr=n("tr"),h=n("th",wording[c]);h.scope="row";tr.append(h);for(const v of ["circle","square","abstain"])tr.append(n("td",String(last.matrix[c][v]),v===c?"correct":v==="abstain"?"uncertain":"wrong"));m.append(tr)}
  const scores=e("class-accuracy");scores.replaceChildren();for(const c of M.classes){const s=last.byClass[c],panel=n("div","","panel");panel.append(n("strong",wording[c]+": "+s.correct+" / "+s.total+" correct"),bar("Class accuracy",s.accuracy));scores.append(panel)}
  const grid=e("prediction-grid");grid.replaceChildren();for(const p of last.predictions){const b=tileButton(p,false,"Predicted: "+wording[p.prediction]);b.classList.add(p.prediction==="abstain"?"unsure":p.prediction===p.label?"good":"bad");b.onclick=()=>showDetail(p);grid.append(b)}
  status("prediction-detail","Choose a tile to inspect its measured features and prototype distances.");e("results").hidden=false;e("inspect-latest").disabled=false;status("test-status","Tested "+last.total+" unseen "+(set==="mixed"?"mixed-colour":"colour-reversal")+" tiles: "+last.correct+" correct, "+(last.total-last.correct-last.abstained)+" wrong, "+last.abstained+" unsure.");status("feature-status","Latest result uses "+Math.round(weight*100)+"% shape importance. Inspect the test results above.");return last}
 function compare(a,b){const panel=e("comparison-grid");panel.replaceChildren();for(const item of [a,b]){const box=n("div","","panel");box.append(n("strong",item.label),bar("Overall accuracy",item.result.accuracy),n("p",item.result.correct+"/"+item.result.total+" correct · "+item.result.abstained+" unsure"));panel.append(box)}e("comparison-note").textContent="Same eight colour-reversal tiles in both runs. Both training coverage and feature weights change; use manual controls to isolate either factor.";e("comparison").hidden=false}
 for(const name of Object.keys(M.presets))e(name).onclick=()=>choosePreset(name);
 for(const k of ["mixed","swap"])e(k).onclick=()=>changeSet(k);
 e("train").onclick=train;e("go-test").onclick=()=>{if(!model)return;e("test-area").focus({preventScroll:true});e("test-area").scrollIntoView({block:"start"})};e("test").onclick=run;e("rerun").onclick=()=>{run();e("test-area").focus({preventScroll:true});e("test-area").scrollIntoView({block:"start"})};e("shape-weight").oninput=()=>updateWeight(Number(e("shape-weight").value));
 e("inspect-latest").onclick=()=>{if(!last)return;e("results").focus({preventScroll:true});e("results").scrollIntoView({block:"start"})};
 e("shape-first").onclick=()=>updateWeight(80);e("colour-first").onclick=()=>updateWeight(0);
 e("shortcut").onclick=()=>{choosePreset("misleading");changeSet("swap");updateWeight(0);train();baseline={label:"Shortcut: colour-only, misleading examples",result:run()};e("comparison").hidden=true;status("feature-status","Shortcut result: "+baseline.result.correct+"/"+baseline.result.total+" correct. Now choose Repair with balance to compare results on the same held-out pictures.",true)};
 e("repair").onclick=()=>{choosePreset("balanced");changeSet("swap");updateWeight(80);train();const repaired={label:"Repair: shape-first, balanced examples",result:run()};if(baseline)compare(baseline,repaired);else status("feature-status","Repaired settings tested. Try the shortcut first to compare the two runs.")};
 e("reset").onclick=()=>{baseline=null;e("comparison").hidden=true;choosePreset("balanced");changeSet("mixed");updateWeight(80);status("train-status","Ready to train.");status("test-status","Train first, then test. No result yet.")};
 renderTraining();renderTestSet();
})();
