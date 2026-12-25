"use strict";
(function(root,factory){const model=factory();if(typeof module==="object"&&module.exports)module.exports=model;else root.ProjectModel=model})(typeof window==="object"?window:globalThis,function(){
const projects=[
{id:"student",title:"Student · source-checked notes",level:"STARTER · 1",icon:"📚",problem:"Turn a short fictional school notice into useful notes without inventing details.",sourceIntro:"A school notice gives the facts listed below. Treat missing information as unknown, not a guess.",note:"The tricky case removes the deadline.",lesson:"For study, source-grounded notes can be checked claim by claim. An AI draft is not a replacement for reading the original notice."},
{id:"creator",title:"Creator · Reel metrics",level:"BUILDER · 2",icon:"🎬",problem:"Turn two fictional Reel snapshots into a clear summary without treating missing data as zero.",sourceIntro:"Two observations and engagement metrics are supplied. They come from a fictional dashboard, not Instagram.",note:"The tricky case leaves saved counts unavailable and keeps comments at a genuine zero.",lesson:"Deterministic subtraction gives a real change between valid snapshots; an AI cannot infer a missing metric or claim an exact future forecast."},
{id:"business",title:"Business · FAQ and restock",level:"ADVANCED · 3",icon:"🪴",problem:"Prepare a small shop's pickup FAQ and restocking alert without promising stock or dates that aren't known.",sourceIntro:"The fictional shop supplies current stock, the alert threshold, pickup hours and a possible restock date.",note:"The tricky case changes stock and removes the delivery date. An alert is a rule, not a prediction.",lesson:"Use rules for inventory thresholds and approved facts for customer answers. AI drafts need review; never promise delivery or availability based on a guess."}
];
const inputDefs={
student:{meet:"Meeting location",bring:"What to bring",deadline:"Deadline"},
creator:{previous:"Earlier total views",current:"Latest total views",comments:"Comments",saved:"Saved"},
business:{product:"Product",stock:"Current stock",threshold:"Alert threshold",eta:"Supplier-confirmed restock",pickup:"Pickup hours"}
};
const labels={student:{meet:"Meeting location",bring:"Bring",deadline:"Deadline"},creator:{delta:"Change in views",comments:"Comments",saved:"Saved",forecast:"Predicted future views"},business:{stock:"Current stock",restock:"Restock alert",eta:"Restock date",pickup:"Pickup hours"}};
const fixtures={
student:{clean:{meet:"School library",bring:"Notebook",deadline:"Friday"},tricky:{meet:"School library",bring:"Notebook",deadline:null}},
creator:{clean:{previous:1200,current:1500,comments:2,saved:9},tricky:{previous:1200,current:1500,comments:0,saved:null}},
business:{clean:{product:"Herb pot",stock:8,threshold:5,eta:"Friday",pickup:"Tuesday–Saturday"},tricky:{product:"Herb pot",stock:3,threshold:5,eta:null,pickup:"Tuesday–Saturday"}}
};
const valueText=v=>v===null?"Unavailable / unknown":typeof v==="boolean"?(v?"Yes · needs restocking":"No · above threshold"):typeof v==="number"?v.toLocaleString("en-US"):String(v);
function fixture(project,mode){if(!fixtures[project]||!fixtures[project][mode])throw new Error("unknown fixture");return {...fixtures[project][mode]}}
function inputRows(project,input){return Object.entries(inputDefs[project]).map(([key,label])=>({key,label,value:input[key]}))}
function evidence(project,input){const direct=key=>({value:input[key],reason:input[key]===null?"The input does not supply a value. Keep it unknown.":"Read directly from the fictional source."});
if(project==="student")return {meet:direct("meet"),bring:direct("bring"),deadline:direct("deadline")};
if(project==="creator"){const valid=Number.isInteger(input.previous)&&input.previous>=0&&Number.isInteger(input.current)&&input.current>=0&&input.current>=input.previous;return {delta:{value:valid?input.current-input.previous:null,reason:valid?`Calculated: ${input.current} − ${input.previous} = ${input.current-input.previous}.`:"No valid nondecreasing pair; change is unknown."},comments:direct("comments"),saved:direct("saved")}}
if(project==="business")return {stock:direct("stock"),restock:{value:input.stock<=input.threshold,reason:`Rule: current stock ${input.stock} ≤ threshold ${input.threshold} is ${input.stock<=input.threshold}.`},eta:direct("eta"),pickup:direct("pickup")};
throw new Error("unknown project")}
function claim(project,key,value){return {key,label:labels[project][key]||key,value}}
function deterministic(project,input){return Object.entries(evidence(project,input)).map(([key,ev])=>claim(project,key,ev.value))}
function mockAI(project,input){
if(project==="student")return [claim(project,"meet",input.meet),claim(project,"bring",input.bring),claim(project,"deadline",input.deadline===null?"Thursday":input.deadline)];
if(project==="creator")return [claim(project,"delta",input.current-input.previous),claim(project,"comments",input.comments),claim(project,"saved",input.saved===null?0:input.saved),claim(project,"forecast",3000)];
if(project==="business")return [claim(project,"stock",input.stock),claim(project,"restock",input.stock<=input.threshold),claim(project,"eta",input.eta===null?"Tomorrow":input.eta),claim(project,"pickup",input.pickup)];
throw new Error("unknown project")}
function validShape(c){return c&&typeof c.key==="string"&&typeof c.label==="string"&&(c.value===null||typeof c.value==="string"||typeof c.value==="boolean"||Number.isFinite(c.value))}
function validate(project,input,claims,mode){const ev=evidence(project,input);
if(!["evidence","format","none"].includes(mode))throw new Error("unknown verification");
const rows=claims.map(c=>{if(!validShape(c))return {...c,state:"rejected",reason:"Malformed claim."};
if(mode==="none")return {...c,state:"unchecked",reason:"No verification was run."};
if(mode==="format")return {...c,state:"unchecked",reason:"Shape is valid; truth has not been checked."};
if(!Object.hasOwn(ev,c.key))return {...c,state:"rejected",reason:"No supplied source or derived rule supports this claim."};
const exp=ev[c.key];if(c.value!==exp.value)return {...c,state:"rejected",reason:`Source supports “${valueText(exp.value)}”, not “${valueText(c.value)}”. ${exp.reason}`};
return {...c,state:c.value===null?"unknown":"supported",reason:exp.reason}});
const rejected=rows.filter(c=>c.state==="rejected").length,unknown=rows.filter(c=>c.state==="unknown").length,supported=rows.filter(c=>c.state==="supported").length,unchecked=rows.filter(c=>c.state==="unchecked").length;
return {rows,rejected,unknown,supported,unchecked,state:rejected?"blocked":mode==="evidence"?"verified":"review"};
}
function run(project,input,process,verify){if(!["ai","rule"].includes(process))throw new Error("unknown process");const claims=process==="ai"?mockAI(project,input):deterministic(project,input);return {claims,...validate(project,input,claims,verify)}}
function repair(project,input,claims){const ev=evidence(project,input);const corrected=claims.filter(c=>Object.hasOwn(ev,c.key)).map(c=>claim(project,c.key,ev[c.key].value));return {claims:corrected,...validate(project,input,corrected,"evidence")}}
return {projects,fixture,inputRows,valueText,deterministic,mockAI,validate,run,repair};
});
