"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AICatalog = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const audiences = Object.freeze(["younger","everyday","students","creators","business","builders"]);
  const levels = Object.freeze(["beginner","intermediate","advanced"]);
  const stages = Object.freeze(["start","practice","build"]);
  const modules = [
    {
      id:"foundations", title:"Explore AI", icon:"⌘",
      description:"Try prompting, recognise bad answers, check evidence and learn scam safety.",
      stage:"start", level:"beginner", audiences:[...audiences],
      path:"learning-hub/", status:"available", prerequisites:[],
      minutes:[5,40], action:"Explore the foundations"
    },
    {
      id:"tiny-model", title:"Train a tiny model", icon:"⌗",
      description:"Train a real text classifier in your browser and see how bad examples change predictions.",
      stage:"practice", level:"intermediate", audiences:["younger","students","builders"],
      path:"tiny-ai/", status:"available", prerequisites:["foundations"],
      minutes:[5,12], action:"Train and test"
    },
    {
      id:"analytics", title:"Collect analytics", icon:"⇄",
      description:"Compare a recorded OCR example, structured page text and a simulated API. Inspect failures and record readings.",
      stage:"practice", level:"intermediate", audiences:["creators","business","builders"],
      path:"analytics-playground/", status:"available", prerequisites:["foundations"],
      minutes:[8,15], action:"Try the data routes"
    },
    {
      id:"project-builder", title:"Build your first AI workflow", icon:"◇",
      description:"Connect input, process, verification and output. Compare simulated AI drafts with real rule code and repair unsupported claims.",
      stage:"build", level:"advanced", audiences:["students","creators","business","builders"],
      path:"project-builder/", status:"available", prerequisites:["foundations"],
      minutes:[10,20], action:"Build a workflow"
    },
    {
      id:"safe-backup", title:"Backup & restore a sample", icon:"⬡",
      description:"Make a simulated separate copy, recover a fictional sample, then use real SHA-256 to detect a same-size changed file. Telegram is only a secondary-copy option; the lab never connects to it.",
      stage:"practice", level:"beginner", audiences:["everyday","students","creators","business","builders"],
      path:"backup-restore/", status:"available", prerequisites:[],
      minutes:[5,12], action:"Try a verified restore"
    },
    {
      id:"sensor-data", title:"Collect reliable sensor data", icon:"⌁",
      description:"Measure a fictional agriculture sensor, change sampling intervals, compare quality-checked readings and a moving mean, and test a deterministic threshold only when the input is reliable.",
      stage:"practice", level:"intermediate", audiences:["students","builders"],
      path:"sensor-data/", status:"available", prerequisites:["foundations"],
      minutes:[8,18], action:"Try the sensor lab"
    },
    {
      id:"image-evaluation", title:"Evaluate an image classifier", icon:"▧",
      description:"Train a local classifier on generated shapes, test unseen colour variations and inspect its mistakes, abstentions and the effect of shortcut learning.",
      stage:"practice", level:"intermediate", audiences:["younger","students","creators","builders"],
      path:"image-model-evaluation/", status:"available", prerequisites:["foundations"],
      minutes:[10,15], action:"Train and evaluate images"
    },
    {
      id:"adaptive-sampling", title:"Choose when to check data", icon:"◷",
      description:"Compare fixed timers and a causal adaptive timer on fictional cumulative counts. Change the budget, rate and freshness cap, then inspect calls, errors and missed bursts.",
      stage:"practice", level:"intermediate", audiences:["students","creators","builders"],
      path:"adaptive-sampling/", status:"available", prerequisites:["foundations"],
      minutes:[8,15], action:"Compare sampling timers"
    },
    {
      id:"compare-experiments", title:"Compare two experiments", icon:"⇆",
      description:"Compare two fictional video hooks, match conditions, repeat measured trials, inspect missing results, then see how changing the sample can reverse a winner.",
      stage:"build", level:"advanced", audiences:["students","creators","builders"],
      path:"compare-experiments/", status:"available", prerequisites:["foundations"],
      minutes:[8,15], action:"Compare controlled experiments"
    }
  ];
  const keys = ["id","title","icon","description","stage","level","audiences","path","status","prerequisites","minutes","action"];
  function check(ok,message){ if(!ok) throw new Error(message); }
  function validText(s){return typeof s==="string"&&s.trim().length>0;}
  function validId(s){return typeof s==="string"&&/^[a-z][a-z0-9-]*$/.test(s);}
  function validateRegistry(rows) {
    check(Array.isArray(rows)&&rows.length>0,"Registry must be a non-empty array");
    const byId=new Map(), paths=new Set();
    for(const row of rows){
      check(row&&typeof row==="object"&&!Array.isArray(row),"Module must be an object");
      check(Object.keys(row).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(row,k)),"Module fields do not match schema");
      check(validId(row.id)&&!byId.has(row.id),"Invalid or duplicate module ID");
      byId.set(row.id,row);
      check(validText(row.title)&&validText(row.description)&&validText(row.icon),"Missing module text");
      check(levels.includes(row.level)&&stages.includes(row.stage),"Unknown level or pathway stage");
      check(Array.isArray(row.audiences)&&row.audiences.length>0&&new Set(row.audiences).size===row.audiences.length&&row.audiences.every(a=>audiences.includes(a)),"Invalid audience tags");
      check(Array.isArray(row.prerequisites)&&new Set(row.prerequisites).size===row.prerequisites.length&&row.prerequisites.every(validId),"Invalid prerequisites");
      const durationValid=Array.isArray(row.minutes)&&row.minutes.length===2&&row.minutes.every(n=>Number.isSafeInteger(n)&&n>0&&n<=240)&&row.minutes[0]<=row.minutes[1];
      if(row.status==="available"){
        check(typeof row.path==="string"&&/^(?:[a-z0-9][a-z0-9-]*\/)+$/.test(row.path)&&!paths.has(row.path),"Available module requires a unique safe relative directory path");
        paths.add(row.path);
        check(durationValid&&validText(row.action),"Available module requires an estimated duration and action");
      }else{
        check(row.status==="coming-later","Unknown module status");
        check(row.path===null&&row.action===null,"Coming-later module must not have a launch link");
        check(row.minutes===null||durationValid,"Invalid estimated duration");
      }
    }
    for(const row of rows) {
      for(const id of row.prerequisites) {
        check(id!==row.id&&byId.has(id),"Unknown or self prerequisite");
        check(row.status!=="available"||byId.get(id).status==="available","Available module cannot depend on an unavailable module");
        check(stages.indexOf(byId.get(id).stage)<=stages.indexOf(row.stage),"Prerequisite must be at the same or earlier pathway stage");
      }
    }
    const visiting=new Set(), visited=new Set();
    function visit(id){
      check(!visiting.has(id),"Prerequisite cycle");
      if(visited.has(id))return;
      visiting.add(id);byId.get(id).prerequisites.forEach(visit);visiting.delete(id);visited.add(id);
    }
    rows.forEach(row=>visit(row.id));
    return rows;
  }
  modules.forEach(row=>{Object.freeze(row.audiences);Object.freeze(row.prerequisites);if(row.minutes)Object.freeze(row.minutes);Object.freeze(row)});
  Object.freeze(modules);
  return Object.freeze({audiences,levels,stages,modules,validateRegistry});
});
