const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./recorder-core.js');
const SOURCE = fs.readFileSync('recorder-ui.js', 'utf8');

function makeHarness() {
  let window, document, lastBlob, lastDownload, confirmResult = true, delayPredict = null;
  const frames=[], nodes=new Map(), blobs=new Map();let urlId=0;
  class Node {
    constructor(tag='div') { this.tagName=tag;this.children=[];this._text='';this.attrs={};this._value='';this.disabled=false;this.hidden=false;this.listeners={};this.files=[];this.style={};this.naturalWidth=224;this.naturalHeight=224;
      this.classList={values:new Set(),toggle:(key,force)=>{if(force===undefined)force=!this.classList.values.has(key);force?this.classList.values.add(key):this.classList.values.delete(key);return force;}};
    }
    set textContent(s){this._text=String(s);this.children=[];}
    get textContent(){return this._text+this.children.map(c=>c.textContent??String(c)).join('');}
    set value(s){this._value=String(s);if(this._value==='')this.files=[];}
    get value(){return this._value;}
    append(...xs){this.children.push(...xs);}
    replaceChildren(...xs){this.children=[];this._text='';this.append(...xs);}
    setAttribute(k,v){this.attrs[k]=String(v);}
    removeAttribute(k){delete this[k];delete this.attrs[k];}
    remove(){}
    addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
    async emit(k){for(const fn of this.listeners[k]??[])await fn({target:this});}
    click(){if(this.tagName==='a'){lastBlob=blobs.get(this.href);lastDownload=this.download;return;}return this.emit('click');}
    async decode(){return true;}
  }
  document={head:new Node('head'),body:new Node('body'),createTextNode:s=>({textContent:String(s)}),createElement:t=>new Node(t),getElementById:id=>{if(!nodes.has(id))nodes.set(id,new Node(id==='preview'?'img':'div'));return nodes.get(id);}};
  window={TMRecorder:core,confirm:()=>confirmResult,TMInference:{Bridge:class {
    constructor(){this.closed=false;frames.push(this);}
    async load(_m,_w,meta){this.labels=JSON.parse(await meta.text()).labels;return {labels:this.labels,count:this.labels.length};}
    async predict(){if(delayPredict)await delayPredict;return this.labels.map((className,i)=>({className,probability:i===0?.8:.2}));}
    dispose(){this.closed=true;}
  }}};
  const context={window,document,Option:function(text,val){const n=new Node('option');n.textContent=text;n.value=val;return n;},Blob,URL:{createObjectURL:b=>{const id='blob:'+ ++urlId;blobs.set(id,b);return id;},revokeObjectURL:id=>blobs.delete(id)},Date,setTimeout:fn=>{fn();return 0;},queueMicrotask,console};
  vm.runInNewContext(SOURCE,context);
  const $=id=>document.getElementById(id);
  const modelFile=new File([JSON.stringify({modelTopology:{},weightsManifest:[{paths:['./model.weights.bin'],weights:[{name:'dummy'}]}]})],'model.json',{type:'application/json'});
  const weights=new File([new Uint8Array([1])],'model.weights.bin');
  const metadata=labels=>new File([JSON.stringify({labels})],'metadata.json',{type:'application/json'});
  const image=new File([new Uint8Array([1])],'image.png',{type:'image/png'});
  const turn=()=>new Promise(resolve=>setImmediate(resolve));
  async function loadModel(labels) {
    $('modelFile').files=[modelFile];$('weightsFile').files=[weights];$('metadataFile').files=[metadata(labels)];
    await $('loadModel').emit('click');
  }
  return {$, frames, modelFile, weights, metadata, image, turn, loadModel,
    setConfirm:v=>confirmResult=v,setDelay:p=>delayPredict=p,download:()=>({blob:lastBlob,name:lastDownload})};
}
test('synthetic UI initial state, record once, unknowns, CSV without loading any inference frame', async()=>{
  const h=makeHarness(), $=h.$;
  assert.equal(h.frames.length,0);assert.equal($('count').textContent,'0');assert.equal($('record').disabled,false);
  await $('record').emit('click');assert.equal($('count').textContent,'1');assert.equal($('record').disabled,true);
  for(let i=0;i<4;i++){await $('nextDemo').emit('click');await $('record').emit('click');}
  assert.equal($('count').textContent,'5');assert.equal($('labeled').textContent,'4');assert.equal($('accuracy').textContent,'75.0%');
  await $('download').emit('click');
  const d=h.download();assert.match(d.name,/session-1\.csv$/);const text=await d.blob.text();
  assert.ok(text.includes('session_started_at_utc'));assert.match($('downloadStatus').textContent,/CSV download prepared/);assert.equal(h.frames.length,0);
  h.setConfirm(false);await $('modelMode').emit('click');assert.equal($('count').textContent,'5');
  h.setConfirm(true);await $('reset').emit('click');assert.equal($('accuracy').textContent,'—');assert.equal($('download').disabled,true);
});
test('real-mode UI only creates an inference frame on demand and keeps model sessions separate',async()=>{
  const h=makeHarness(),$=h.$;
  await $('modelMode').emit('click');assert.equal(h.frames.length,0);
  await h.loadModel(['A','B']);assert.equal(h.frames.length,1);assert.equal(h.frames[0].closed,false);
  $('imageFile').files=[h.image];await $('imageFile').emit('change');await h.turn();assert.equal($('predictImage').disabled,false);
  await $('predictImage').emit('click');assert.equal($('record').disabled,false);
  $('expected').value='B';await $('record').emit('click');assert.equal($('count').textContent,'1');assert.equal($('accuracy').textContent,'0.0%');
  $('metadataFile').files=[h.metadata(['Cat','Dog'])];await $('metadataFile').emit('change');
  assert.equal($('imagePane').hidden,true);assert.equal($('count').textContent,'1');
  await $('loadModel').emit('click');assert.equal($('count').textContent,'0');assert.equal(h.frames.length,2);assert.equal(h.frames[0].closed,true);
  assert.equal($('sessionBadge').textContent,'Session 3');
});
test('late async model prediction cannot appear in a new synthetic session',async()=>{
  const h=makeHarness(),$=h.$;
  await $('modelMode').emit('click');await h.loadModel(['A','B']);
  $('imageFile').files=[h.image];await $('imageFile').emit('change');await h.turn();
  let release;h.setDelay(new Promise(resolve=>release=resolve));
  const pending=$('predictImage').emit('click');
  await h.turn();await $('demoMode').emit('click');release();await pending;
  assert.match($('predictionSummary').textContent,/Leaf/);assert.equal(h.frames[0].closed,true);
  assert.equal($('count').textContent,'0');assert.equal($('modeBadge').textContent,'Synthetic demo · illustrative data');
});

test('reset while predicting prevents late unrecorded evidence from returning',async()=>{
  const h=makeHarness(),$=h.$;
  await $('modelMode').emit('click');await h.loadModel(['A','B']);
  $('imageFile').files=[h.image];await $('imageFile').emit('change');await h.turn();
  await $('predictImage').emit('click');await $('record').emit('click');
  assert.equal($('count').textContent,'1');
  let release;h.setDelay(new Promise(resolve=>release=resolve));
  const pending=$('predictImage').emit('click');
  await h.turn();await $('reset').emit('click');release();await pending;
  assert.equal($('count').textContent,'0');assert.equal($('record').disabled,true);
  assert.match($('predictionSummary').textContent,/No unrecorded prediction/);
});
test('leaving model mode during local file read prevents lazy inference initialization',async()=>{
  const h=makeHarness(),$=h.$;
  await $('modelMode').emit('click');
  let release;const delay=new Promise(resolve=>release=resolve);
  $('modelFile').files=[{size:h.modelFile.size,text:async()=>{await delay;return h.modelFile.text();}}];
  $('weightsFile').files=[h.weights];$('metadataFile').files=[h.metadata(['A','B'])];
  const loading=$('loadModel').emit('click');
  await h.turn();await $('demoMode').emit('click');
  release();await loading;
  assert.equal(h.frames.length,0);assert.equal($('modeBadge').textContent,'Synthetic demo · illustrative data');
});
