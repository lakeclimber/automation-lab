"use strict";
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.Workflow=factory();})(globalThis,function(){
const sample=[{id:"m01",timestamp:"2026-01-01T09:00:00Z",text:"Try the lesson"},{id:"m02",timestamp:"2026-01-01T09:01:00Z",text:"Check the result"}];
function fixture(name){let records=sample.map(x=>({...x}));switch(name){case "clean":break;case "duplicate":records.push({...records[0]});break;case "conflict":records.push({...records[0],text:"Different content"});break;case "missing":records.pop();break;case "invalid":records[1].timestamp="not-a-date";break;default:throw new Error("Unknown scenario");}return {source:"synthetic",expected_ids:["m01","m02"],records};}
function validate(input){
 const valid=[],invalid=[];
 for(const [index,row] of input.records.entries()){
 const validTime=typeof row.timestamp==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(row.timestamp)&&Number.isFinite(Date.parse(row.timestamp))&&new Date(row.timestamp).toISOString()===row.timestamp.replace("Z",".000Z");
 if(typeof row.id!=="string"||!row.id||!validTime||typeof row.text!=="string"){invalid.push({index,id:typeof row.id==="string"?row.id:null,reason:"Missing ID/text or invalid UTC timestamp"});continue;}
 valid.push({id:row.id,timestamp:row.timestamp,text:row.text});
 }
 return {...input,valid,invalid};
}
function dedup(state){
 const seen=new Map(),conflicts=new Set();let duplicates=0;
 for(const row of state.valid){
  if(!seen.has(row.id)){seen.set(row.id,row);continue;}
  if(JSON.stringify(seen.get(row.id))===JSON.stringify(row))duplicates++;
  else conflicts.add(row.id);
 }
 return {...state,unique:Array.from(seen.values()).filter(x=>!conflicts.has(x.id)),duplicates,conflicts:[...conflicts]};
}
function verify(state){
 const ids=new Set(state.unique.map(v=>v.id)),expected=new Set(state.expected_ids);
 const missing=state.expected_ids.filter(id=>!ids.has(id)),unexpected=state.unique.filter(x=>!expected.has(x.id)).map(x=>x.id);
 const ok=!state.invalid.length&&!state.conflicts.length&&!missing.length&&!unexpected.length;
 return {source:"synthetic",status:ok?"verified_fixture":"needs_review",ready_to_download:ok,received:state.records.length,unique:state.unique.length,duplicates_removed:state.duplicates,invalid:state.invalid,conflicting_ids:state.conflicts,missing_expected_ids:missing,unexpected_ids:unexpected,records:state.unique};
}
function run(name){return verify(dedup(validate(fixture(name))));}
return {fixture,validate,dedup,verify,run};
});