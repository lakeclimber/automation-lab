const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Bridge}=require('./inference-bridge.js');
const {webcrypto}=require('node:crypto');
const fs=require('node:fs');
const crypto=require('node:crypto');
function harness(){
  let frame,listener;
  const sent=[];
  const doc={createElement(){
    const attr={}, events={};
    frame={attrs:attr,events,contentWindow:{postMessage:(m,target)=>sent.push({m,target})},
      setAttribute:(k,v)=>attr[k]=v,addEventListener:(k,v)=>events[k]=v,
      remove(){this.removed=true;}};
    return frame;
  },body:{append(){}}};
  const win={crypto:webcrypto,setTimeout,clearTimeout,addEventListener:(k,v)=>listener=v,removeEventListener:()=>listener=undefined};
  const bridge=new Bridge(win,doc);
  return {bridge,frame,sent,ready(){frame.events.load();},
    emit(event){if(listener)listener(event);},
    valid(data){return {source:frame.contentWindow,origin:"null",data};}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test("sandbox only permits scripts; uses random request/channel IDs",async()=>{
  const h=harness();assert.equal(h.frame.attrs.sandbox,"allow-scripts");
  assert.equal(h.frame.attrs.referrerpolicy,"no-referrer");
  assert.equal(h.frame.src,"inference.html");h.ready();
  const pending=h.bridge.load("m","w","metadata");await tick();
  const {m,target}=h.sent[0];assert.equal(target,"*");
  assert.match(m.channel,/^[a-f0-9]{32}$/);assert.match(m.requestId,/^[a-f0-9]{32}$/);
  h.emit(h.valid({...m,kind:"response",ok:true,payload:{count:2}}));
  assert.deepEqual(await pending,{count:2});h.bridge.dispose();
});
test("foreign source, nonopaque origin, wrong channel and wrong request cannot settle",async()=>{
  const h=harness();h.ready();let settled=false;
  const pending=h.bridge.predict("image").then(v=>{settled=true;return v;});await tick();
  const m={...h.sent[0].m,kind:"response",ok:true,payload:[1]};
  h.emit({...h.valid(m),source:{}});h.emit({...h.valid(m),origin:"https://other.test"});
  h.emit(h.valid({...m,channel:"0".repeat(32)}));h.emit(h.valid({...m,requestId:"0".repeat(32)}));await tick();
  assert.equal(settled,false);
  h.emit(h.valid(m));assert.deepEqual(await pending,[1]);h.bridge.dispose();
});
test("dispose invalidates pending responses and removes frame",async()=>{
  const h=harness();h.ready();const p=h.bridge.predict("image");const rejected=assert.rejects(p,/replaced/);
  await tick();const m={...h.sent[0].m,kind:"response",ok:true,payload:[1]};h.bridge.dispose();
  await rejected;h.emit(h.valid(m));assert.equal(h.frame.removed,true);assert.equal(h.bridge.pending.size,0);
});
test("second iframe load disposes the session; no request reaches replaced frame",async()=>{
  const h=harness();h.ready();h.ready();assert.equal(h.frame.removed,true);
  await assert.rejects(h.bridge.predict("img"),/replaced/);assert.equal(h.sent.length,0);
});
test("child CSP pins exact inline hash and allows no general external host; parent does not use eval",()=>{
  const child=fs.readFileSync('inference.html','utf8');const inline=child.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash=crypto.createHash('sha384').update(inline).digest('base64');
  const csp=child.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(csp.includes("'sha384-"+hash+"'"));assert.ok(csp.includes("'unsafe-eval'"));
  assert.ok(csp.includes("connect-src 'none'"));assert.ok(csp.includes("form-action 'none'"));
  assert.ok(!csp.includes("cdn.jsdelivr.net"));
  assert.ok(inline.includes('window.parent===window||window.origin!=="null"'));
  const parent=fs.readFileSync('index.html','utf8').match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(!parent.includes('unsafe-eval'));assert.ok(!parent.includes("cdn.jsdelivr.net"));
});
