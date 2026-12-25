"use strict";
(function(root,factory){const model=factory();if(typeof module==="object"&&module.exports)module.exports=model;else root.SensorModel=model})(typeof window==="object"?window:globalThis,function(){
const WINDOW=30,START=Date.UTC(2026,0,1,8,0,0),UNIT="a.u.",NOISE=7,OFFSET=12;
const allowed=[1,3,5,10],noise=[0,4,-7,6,-5,3,-2,7];
function reference(t){return t===0?0:Math.round(55+8*Math.sin(t/5)-0.6*t)}
function settings(opts={}){const interval=Number(opts.interval??5);if(!allowed.includes(interval))throw new Error("Unsupported sampling interval");return {interval,missing:opts.missing===true,outlier:opts.outlier===true,noise:opts.noise===true,offset:opts.offset===true,correct:opts.offset===true&&opts.correct===true}}
function tidy(n){return Math.round(n*100)/100}
function generate(opts){const s=settings(opts),times=[];for(let t=0;t<=WINDOW;t+=s.interval)times.push(t);const n=times.length,rows=[];
for(let i=0;i<n;i++){
 const t=times[i],miss=s.missing&&(i===Math.max(1,Math.floor(n/3))||i===n-1),out=s.outlier&&(i===Math.max(1,n-2)||(!s.missing&&i===n-1));
 let raw=miss?null:out?130:reference(t)+(s.noise?noise[i%noise.length]:0)+(s.offset?OFFSET:0);
 let clean=null, quality="valid";
 if(miss)quality="missing";
 else{
 const corrected=s.correct?raw-OFFSET:raw;
 if(out||corrected<0||corrected>100)quality="out-of-range";
 else if(s.offset&&!s.correct)quality="uncalibrated";
 else{clean=corrected;quality=s.correct?(s.noise?"corrected + noisy":"corrected"):(s.noise?"noisy (known bound)":"valid")}
 }
 const time=new Date(START+t*60000).toISOString();
 rows.push({index:i,timestamp_utc:time,elapsed_min:t,kind:i===0?"zero-reference":"pot-reading",unit:UNIT,raw,clean,mean3:null,quality});
 if(rows.length>=3){const recent=rows.slice(-3);if(recent.every(r=>r.kind==="pot-reading"&&r.clean!==null))rows[i].mean3=tidy(recent.reduce((a,r)=>a+r.clean,0)/3)}
}
return {settings:s,rows,summary:{scheduled:n,present:rows.filter(r=>r.raw!==null).length,missing:rows.filter(r=>r.raw===null).length,rejected:rows.filter(r=>r.raw!==null&&r.clean===null).length,eligible:rows.filter(r=>r.clean!==null).length}};
}
function decision(result,threshold){if(!Number.isFinite(threshold)||threshold<0||threshold>100)throw new Error("Invalid demo threshold");const latest=result.rows.at(-1);
 if(!latest||latest.kind!=="pot-reading"||latest.raw===null)return {state:"withheld",label:"Decision withheld",reason:"The latest scheduled sample is missing. Do not use a previous reading or infer zero."};
 if(latest.clean===null)return {state:"withheld",label:"Decision withheld",reason:latest.quality==="uncalibrated"?"The latest reading has a known uncorrected calibration offset. Correct using known reference evidence or measure again.":"The latest reading is invalid or out of range. Check the instrument and obtain a valid measurement."};
 if(result.settings.noise&&Math.abs(latest.clean-threshold)<=NOISE)return {state:"withheld",label:"Decision withheld",reason:"The threshold is within the known simulated ±7 a.u. noise band around the latest checked reading. This fixture cannot justify a confident decision."};
 const below=latest.clean<threshold;return {state:below?"below":"not-below",label:below?"Demo rule: below threshold":"Demo rule: at or above threshold",reason:`Latest checked value ${latest.clean} a.u. ${below?"<":"≥"} demo threshold ${threshold} a.u. No real alert, equipment action or irrigation advice.`};
}
function csv(result){const header="timestamp_utc,elapsed_min,sample_kind,unit,raw,checked,mean3,quality,source";const text=v=>v===null?"":String(v);return header+"\n"+result.rows.map(r=>[r.timestamp_utc,r.elapsed_min,r.kind,r.unit,r.raw,r.clean,r.mean3,r.quality,"synthetic"].map(text).join(",")).join("\n")+"\n"}
return {WINDOW,UNIT,NOISE,OFFSET,settings,reference,generate,decision,csv};
});
