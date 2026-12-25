"use strict";
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.ImageEval=api})(typeof window!=="undefined"?window:globalThis,function(){
  const SIZE=24, classes=Object.freeze(["circle","square"]), COLORS=Object.freeze({warm:[198,60,41],cool:[38,108,183]});
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  function make(id,label,color,cx,cy,r){
    if(!classes.includes(label)||!Object.hasOwn(COLORS,color)||![cx,cy,r].every(Number.isInteger)||r<3||cx-r<0||cy-r<0||cx+r>=SIZE||cy+r>=SIZE)throw Error("Invalid synthetic tile");
    const rgb=COLORS[color],pixels=new Uint8ClampedArray(SIZE*SIZE*4);
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
      const dx=x-cx,dy=y-cy;const filled=label==="circle"?dx*dx+dy*dy<=r*r:Math.abs(dx)<=r&&Math.abs(dy)<=r;
      const i=(y*SIZE+x)*4;pixels.set(filled?[...rgb,255]:[246,248,242,255],i);
    }
    return {id,label,color,pixels};
  }
  // Distinct coordinate/size combinations prevent training replay. Labels are known from generation.
  const training=[
    make("tr-c1","circle","warm",11,11,5),make("tr-c2","circle","warm",12,12,7),
    make("tr-c3","circle","cool",10,12,6),make("tr-c4","circle","cool",13,10,5),
    make("tr-c5","circle","warm",10,10,7),make("tr-c6","circle","cool",12,13,6),
    make("tr-s1","square","warm",11,11,6),make("tr-s2","square","warm",13,12,5),
    make("tr-s3","square","cool",12,11,7),make("tr-s4","square","cool",10,10,5),
    make("tr-s5","square","warm",9,13,5),make("tr-s6","square","cool",13,13,6)
  ];
  const mixed=[
    make("te-m1","circle","warm",13,11,6),make("te-m2","circle","cool",11,10,7),
    make("te-m3","circle","warm",11,14,5),make("te-m4","circle","cool",9,9,5),
    make("te-m5","square","warm",10,11,7),make("te-m6","square","cool",11,12,5),
    make("te-m7","square","warm",14,10,5),make("te-m8","square","cool",12,14,6)
  ];
  const swap=[
    make("te-x1","circle","cool",10,10,5),make("te-x2","circle","cool",13,13,7),
    make("te-x3","circle","cool",13,12,6),make("te-x4","circle","cool",9,12,5),
    make("te-x5","square","warm",12,10,7),make("te-x6","square","warm",10,13,6),
    make("te-x7","square","warm",12,12,5),make("te-x8","square","warm",11,13,7)
  ];
  const presets=Object.freeze({
    balanced:training.map(t=>t.id),
    misleading:training.filter(t=>(t.label==="circle")===(t.color==="warm")).map(t=>t.id),
    imbalanced:["tr-c1","tr-c2","tr-c3","tr-c4","tr-c5","tr-c6","tr-s3"]
  });
  function extract(pixels){
    if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==SIZE*SIZE*4)throw Error("Expected one 24×24 RGBA tile");
    let count=0,minX=SIZE,minY=SIZE,maxX=-1,maxY=-1,warm=0;
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
      const i=(y*SIZE+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      if(Math.max(r,g,b)-Math.min(r,g,b)<30)continue;
      count++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);if(r>b)warm++;
    }
    if(!count)return null;
    const fill=count/((maxX-minX+1)*(maxY-minY+1));
    return {shape:clamp((fill-.65)/.35,0,1),warm:warm/count,fill};
  }
  function train(ids){
    if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!training.some(t=>t.id===id)))throw Error("Choose training tiles only");
    const prototypes={};
    for(const c of classes){
      const samples=training.filter(t=>ids.includes(t.id)&&t.label===c).map(t=>extract(t.pixels));
      if(!samples.length)return {ok:false,reason:"Add at least one circle and one square."};
      prototypes[c]={count:samples.length,shape:samples.reduce((s,x)=>s+x.shape,0)/samples.length,warm:samples.reduce((s,x)=>s+x.warm,0)/samples.length};
    }
    return {ok:true,prototypes};
  }
  function predict(model,pixels,shapeWeight){
    if(!model?.ok||!Number.isFinite(shapeWeight)||shapeWeight<0||shapeWeight>1)throw Error("Train first and choose a valid feature weight");
    const f=extract(pixels);
    if(!f)return {prediction:"abstain",margin:0,features:null,distances:null};
    const distances=Object.fromEntries(classes.map(c=>{const p=model.prototypes[c];return [c,Math.sqrt(shapeWeight*(f.shape-p.shape)**2+(1-shapeWeight)*(f.warm-p.warm)**2)]}));
    const [first,second]=classes.slice().sort((a,b)=>distances[a]-distances[b]);
    const margin=distances[second]-distances[first];
    return {prediction:margin<=.12?"abstain":first,margin,features:f,distances};
  }
  function evaluate(model,set,weight){
    const tiles=set==="mixed"?mixed:set==="swap"?swap:null;
    if(!tiles)throw Error("Unknown held-out test set");
    const matrix=Object.fromEntries(classes.map(c=>[c,{circle:0,square:0,abstain:0}]));
    const predictions=tiles.map(tile=>{const res=predict(model,tile.pixels,weight);matrix[tile.label][res.prediction]++;return {...tile,...res}});
    const correct=classes.reduce((s,c)=>s+matrix[c][c],0),total=tiles.length,abstained=classes.reduce((s,c)=>s+matrix[c].abstain,0);
    const byClass=Object.fromEntries(classes.map(c=>{const total=Object.values(matrix[c]).reduce((s,n)=>s+n,0);return [c,{correct:matrix[c][c],total,accuracy:matrix[c][c]/total}]}));
    return {predictions,matrix,correct,total,abstained,accuracy:correct/total,byClass};
  }
  return Object.freeze({SIZE,classes,training,mixed,swap,presets,make,extract,train,predict,evaluate});
});
