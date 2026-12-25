"use strict";
(function(){
  const api=window.AICatalog, host=document.getElementById("module-library");
  const el=(tag, text, cls)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x};
  const link=(text,path,cls)=>{const x=el("a",text,cls);x.href=path;return x};
  const id=s=>document.getElementById(s);
  let rows;
  try{rows=api.validateRegistry(api.modules)}catch{
    id("catalog-summary").textContent="The module library could not load. You can still use the audience guide above.";
    id("catalog-controls").hidden=true;id("catalog-pathway").hidden=true;return;
  }
  const labels={beginner:"Beginner",intermediate:"Intermediate",advanced:"Advanced"};
  const audienceLabels={younger:"Younger learners",everyday:"Everyday & older adults",students:"Students",creators:"Creators",business:"Small business",builders:"Builders & developers"};
  const stageMeta={
    start:["01 · Start","Understand the basics before you use a tool."],
    practice:["02 · Practice","Experiment with real mechanisms and clearly labelled simulations."],
    build:["03 · Build","Use what you learned to design a small tested project."]
  };
  const byId=new Map(rows.map(r=>[r.id,r]));
  const stateKey="ai-catalog-filters-v1";
  const resumeKey="ai-last-opened-lab-v1";
  const levelControl=id("catalog-level"), statusControl=id("catalog-status");
  let active="all";
  function restore(){try{
    const saved=JSON.parse(sessionStorage.getItem(stateKey)||"{}");
    if(["all","guide"].includes(saved.active))active=saved.active;
    if(["all",...api.levels].includes(saved.level))levelControl.value=saved.level;
    if(["all","available","coming-later"].includes(saved.status))statusControl.value=saved.status;
    id("catalog-pathway").open=saved.pathway===true;
  }catch{}}
  restore();
  function persist(){
    try{sessionStorage.setItem(stateKey,JSON.stringify({active,level:levelControl.value,status:statusControl.value,pathway:id("catalog-pathway").open}))}catch{}
  }
  let audience=api.audiences.includes(host.dataset.currentAudience)?host.dataset.currentAudience:"students";
  const chosen=()=>rows.filter(row=>(active==="all"||row.audiences.includes(audience))&&(id("catalog-level").value==="all"||row.level===id("catalog-level").value)&&(id("catalog-status").value==="all"||row.status===id("catalog-status").value));
  const time=row=>row.minutes?row.minutes[0]===row.minutes[1]?row.minutes[0]+" min (estimate)":row.minutes[0]+"–"+row.minutes[1]+" min (estimate)":"Time to be confirmed";
  const prerequisites=row=>row.prerequisites.length?row.prerequisites.map(x=>byId.get(x).title).join(", "):"No prior experience needed";
  function renderPathway(){
    const container=id("pathway-stages");container.replaceChildren();
    const visible=chosen();
    api.stages.forEach(stage=>{
      const group=el("li",null,"path-stage");group.append(el("h4",stageMeta[stage][0]),el("p",stageMeta[stage][1]));
      const list=el("ul");
      const modules=visible.filter(m=>m.stage===stage);
      if(!modules.length)list.append(el("li","No matching module yet","small"));
      modules.forEach(row=>{
        const item=el("li");
        item.append(row.status==="available"?link(row.title,row.path):el("span",row.title+" · Coming later"));
        list.append(item);
      });
      group.append(list);container.append(group);
    });
  }
  function renderResume(){
    const host=id("session-resume");host.replaceChildren();host.hidden=true;
    let saved;
    try{saved=JSON.parse(sessionStorage.getItem(resumeKey)||"null")}catch{return}
    if(!saved||typeof saved!=="object")return;
    const last=rows.find(r=>r.status==="available"&&r.path===saved.path);
    if(!last)return;
    const foundationTopics=["ai-basics","prompting","verify","ai-safety","check-sources","prompt-source"];
    const promptCases=["plant","beginner","everyday","creator","business"];
    const projectCases=["student","creator","business"];
    let path=last.path;
    if(path==="learning-hub/"){
      if(promptCases.includes(saved.scenario))path+="?scenario="+saved.scenario;
      if(foundationTopics.includes(saved.topic))path+="#"+saved.topic;
    }else if(path==="project-builder/"&&projectCases.includes(saved.scenario))path+="?scenario="+saved.scenario;
    host.append(el("p","THIS TAB ONLY","tag"),el("h2","Pick up where you left off"));
    const actions=el("div",null,"resume-actions");
    actions.append(link("Reopen "+last.title+" →",path,"resume-primary"));
    const fits=rows.filter(r=>r.status==="available"&&r.audiences.includes(audience));
    const pos=fits.findIndex(r=>r.id===last.id);
    const next=fits.slice(pos+1).find(r=>r.id!==last.id)||fits.find(r=>r.id!==last.id);
    if(next)actions.append(link("Try next: "+next.title+" →",next.path,"resume-next"));
    host.append(actions,el("p","Remembers the last lab opened in this tab, not completion or experiment settings. The next suggestion follows your chosen guide; explore in any order.","small"));
    host.hidden=false;
  }
  function render(){
    const found=chosen(), available=found.filter(x=>x.status==="available").length;
    id("catalog-summary").textContent=found.length+" of "+rows.length+" modules · "+available+" available now · "+(found.length-available)+" coming later";
    id("catalog-guide-label").textContent="For "+audienceLabels[audience];
    id("catalog-all").setAttribute("aria-pressed",String(active==="all"));
    id("catalog-guide").setAttribute("aria-pressed",String(active==="guide"));
    const grid=id("catalog-grid");grid.replaceChildren();
    for(const row of found){
      const future=row.status!=="available";
      const card=el("article",null,"module-card"+(future?" future":""));card.dataset.moduleId=row.id;
      const meta=el("div",null,"module-meta"), icon=el("span",row.icon,"icon");icon.setAttribute("aria-hidden","true");
      const badge=el("span",future?"Coming later":"Available now","module-badge"+(future?" pending":""));
      meta.append(icon,badge);
      card.append(meta,el("p",labels[row.level]+" · "+time(row),"tag"),el("h3",row.title),el("p",row.description));
      const suggestion=el("p",row.prerequisites.length?"Suggested first: "+prerequisites(row):prerequisites(row),"module-prereq");card.append(suggestion);
      if(row.audiences.includes(audience))card.append(el("p","Fits your selected guide","module-fit"));
      const details=el("details",null,"module-details");
      details.append(el("summary","Who it is for"),el("p",row.audiences.map(x=>audienceLabels[x]).join(" · ")));
      card.append(details);
      card.append(future?el("p","Planned · not available to open yet","module-launch disabled"):link(row.action+" →",row.path,"module-launch"));
      grid.append(card);
    }
    id("catalog-empty").hidden=found.length!==0;renderPathway();renderResume();persist();
  }
  id("catalog-pathway").addEventListener("toggle",persist);
  id("catalog-all").onclick=()=>{active="all";render()};
  id("catalog-guide").onclick=()=>{active="guide";render()};
  id("catalog-level").onchange=render;id("catalog-status").onchange=render;
  id("catalog-reset").onclick=()=>{active="all";id("catalog-level").value="all";id("catalog-status").value="all";render();id("catalog-all").focus()};
  document.addEventListener("ai-guide-change",event=>{if(api.audiences.includes(event.detail?.id)){if(event.detail.restored)restore();audience=event.detail.id;render()}});
  window.addEventListener("pageshow",event=>{if(event.persisted){restore();const current=host.dataset.currentAudience;if(api.audiences.includes(current))audience=current;render()}});
  render();
})();
