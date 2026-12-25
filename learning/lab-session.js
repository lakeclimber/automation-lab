"use strict";
(function(){
  // Store only whitelisted local lesson routes, never input or completion data.
  const match=location.pathname.match(/\/([a-z][a-z0-9-]*)\/(?:index\.html)?$/);
  if(!match)return;
  const path=match[1]+"/", topics=["ai-basics","prompting","verify","ai-safety","check-sources","prompt-source"];
  const promptCases=["plant","beginner","everyday","creator","business"], projectCases=["student","creator","business"];
  function remember(){
    const record={path};
    if(path==="learning-hub/"){
      const topic=document.body.dataset.currentTopic;
      if(topics.includes(topic))record.topic=topic;
      const scenario=document.querySelector("#prompt-case")?.value || new URLSearchParams(location.search).get("scenario");
      if(promptCases.includes(scenario))record.scenario=scenario;
    }else if(path==="project-builder/"){
      const scenario=document.querySelector("[data-project][aria-pressed=true]")?.dataset.project;
      if(projectCases.includes(scenario))record.scenario=scenario;
    }
    try{sessionStorage.setItem("ai-last-opened-lab-v1",JSON.stringify(record))}catch{}
  }
  remember();
  document.addEventListener("ai-lab-route-change",remember);
  document.addEventListener("change",event=>{if(event.target.id==="prompt-case")remember()});
  document.addEventListener("click",event=>{if(event.target.closest("[data-project]"))remember()});
  window.addEventListener("pageshow",remember);
})();
