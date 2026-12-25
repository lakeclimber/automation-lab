"use strict";
(function(){
 const M=window.CompareLab,e=id=>document.getElementById(id);
 const n=(tag,text="",cls="")=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
 const pct=v=>v===null?"—":v.toFixed(1)+"%",pp=v=>v===null?"—":(v>0?"+":"")+v.toFixed(1)+" pp";
 const cohortLabel=c=>c==="curiosity"?"Question-curious sample":"Motion-curious sample";
 let latest=null;
 function settings(){return {a:{hook:e("a-hook").value,length:+e("a-length").value,cohort:e("a-cohort").value},b:{hook:e("b-hook").value,length:+e("b-length").value,cohort:e("b-cohort").value},size:+e("size").value,repeats:+e("repeats").value,seed:+e("seed").value,missing:e("missing").checked,zero:e("zero").checked}}
 function set(s){for(const side of ["a","b"])for(const k of ["hook","length","cohort"])e(side+"-"+k).value=String(s[side][k]);for(const key of ["size","repeats","seed"])e(key).value=String(s[key]);for(const k of ["missing","zero"])e(k).checked=s[k]}
 function note(el,msg,warn=false){el.textContent=msg;el.classList.toggle("warn",warn)}
 function design(){
  const s=settings(),d=M.assess(s);
  for(const side of ["a","b"]){const v=s[side],story=e(side+"-story");story.replaceChildren(n("span",v.hook==="question"?"?":"▶"),n("small",v.hook==="question"?"Ask “What happens next?”, then toy rolls":"Toy rolls right away"))}
  const msg=d.fair?"Fair toy comparison: only the hook differs. Both versions use the same duration and audience.":d.identical?"Identical controls. No hook change to test.":"Not a one-variable hook comparison: "+d.differences.join(", ")+". Match the other conditions before interpreting the hook.";
  note(e("design"),msg,!d.fair)
 }
 function invalidate(){latest=null;e("results").hidden=true;e("cross-result").hidden=true;e("jump").disabled=true;design();note(e("state"),"Settings changed. Run both versions before interpreting results.")}
 function bar(val,cls){const box=n("span","","bar"+(val===null?" missing":""));box.setAttribute("aria-hidden","true");if(val!==null){const fill=n("i","",cls);fill.style.width=val+"%";box.append(fill)}return box}
 function metric(value,label){const m=n("div","","metric");m.append(n("strong",value),n("span",label));return m}
 function cell(label,val,cls){const c=n("div","","trial-cell");c.append(n("span",label+": "+(val===null?"Missing":pct(val)),"bar-label"),bar(val,cls));return c}
 function show(s,r){
  const count=r.n+"/"+s.repeats,head=r.design.fair?"Only the hook differs under these simulated controls.":r.design.identical?"The versions are identical.":"Multiple or non-hook differences: cannot isolate the hook.";
  const observed=r.winner==="unknown"?"No complete matched pairs to compare.":r.winner==="tie"?"The mean difference is tied in this sample.":"Version "+r.winner+" has the higher paired mean in this sample; not a universal winner.";
  note(e("conclusion"),head+" "+observed,!r.design.fair||!r.n);
  e("summary").replaceChildren(metric(pct(r.aRate),"A mean (complete pairs)"),metric(pct(r.bRate),"B mean (complete pairs)"),metric(pp(r.delta),"B − A paired mean"),metric(count,"Complete matched trials"));
  const desc=r.range===null?"Variation unavailable: no complete pair.":r.n===1?"Only one complete pair: more trials are needed to examine variation.":"Observed paired difference range: "+pp(r.range[0])+" to "+pp(r.range[1])+"; A higher "+r.aHigher+", B higher "+r.bHigher+", ties "+r.ties+". Not a confidence interval.";
  e("uncertainty").textContent=desc+" Missing pairs excluded: "+r.missing+". All measured trials remain below; a genuine zero stays a recorded result.";
  const chart=e("trial-chart"),body=e("trials");chart.replaceChildren();body.replaceChildren();
  for(const t of r.rows){const row=n("div","","trial-row");row.append(n("span","Trial "+t.trial,"trial-title"),cell("A",t.aRate,"a"),cell("B",t.bRate,"b"));chart.append(row);const tr=n("tr"),th=n("th",t.trial);th.scope="row";tr.append(th);for(const val of [t.a+" / "+s.size+" ("+pct(t.aRate)+")",t.b===null?"Missing":t.b+" / "+s.size+" ("+pct(t.bRate)+")",pp(t.delta)])tr.append(n("td",val));body.append(tr)}
 }
 function run(){const s=settings(),r=M.compare(s);latest={s,r};e("cross-result").hidden=true;show(s,r);e("results").hidden=false;e("jump").disabled=false;note(e("state"),"Comparison calculated. "+r.n+" complete matched trial"+(r.n===1?"":"s")+"; "+r.missing+" missing. Inspect the results.");}
 function jump(target){target.focus({preventScroll:true});target.scrollIntoView({block:"start"})}
 function cross(){if(!latest)return;const {s}=latest,rs=M.compareCohorts(s),host=e("cross-chart");host.replaceChildren();for(const r of rs){const m=n("article","","metric");m.append(n("h3",cohortLabel(r.cohort)),n("div","A: "+pct(r.aRate),"comparison-rate"),bar(r.aRate,"a"),n("div","B: "+pct(r.bRate),"comparison-rate"),bar(r.bRate,"b"),n("strong",pp(r.delta)),n("span",r.winner==="unknown"?"No complete pairs":r.winner==="tie"?"Tied averages":"Higher mean: "+r.winner));host.append(m)}
  const reversal=rs[0].winner!==rs[1].winner&&[rs[0].winner,rs[1].winner].every(x=>x==="A"||x==="B"),fair=rs.every(x=>x.design.fair);
  const msg=reversal?"The higher mean reverses across the two fictional samples.":"The higher mean does not reverse in this run.";note(e("cross-summary"),msg+" "+(fair?"Only the hook differs within each shared-audience run.":"Other condition differences remain; this cannot isolate a hook effect.")+" Report both samples.",!fair);e("cross-result").hidden=false;jump(e("cross-result"))}
 for(const id of ["a-hook","a-length","a-cohort","b-hook","b-length","b-cohort","size","repeats","seed","missing","zero"])e(id).addEventListener("change",invalidate);
 e("match").onclick=()=>{const s=settings();s.b.length=s.a.length;s.b.cohort=s.a.cohort;set(s);invalidate()};
 e("confound").onclick=()=>{e("b-length").value=e("a-length").value==="6"?"10":"6";invalidate()};
 e("run").onclick=run;e("rerun").onclick=()=>{run();jump(e("results"))};e("jump").onclick=()=>{if(latest)jump(e("results"))};e("cross").onclick=cross;
 e("reset").onclick=()=>{set(M.defaults());invalidate();note(e("state"),"Reset. Ready to run again.")};set(M.defaults());design();
})();
