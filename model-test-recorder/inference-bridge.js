/* Isolate the legacy inference runtime inside an opaque-origin sandbox. */
(function(root,factory){
  const API=factory();
  if(typeof module==="object"&&module.exports)module.exports=API;
  else root.TMInference=API;
})(typeof globalThis!=="undefined"?globalThis:this, function(){
  "use strict";
  const PROTOCOL="tm-recorder-v3";
  function randomId(crypto){
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
  }
  class Bridge {
    constructor(win,doc){
      this.win=win;this.doc=doc;this.channel=randomId(win.crypto);
      this.pending=new Map();this.closed=false;this.loaded=false;
      this.frame=doc.createElement("iframe");
      this.frame.hidden=true;
      this.frame.setAttribute("sandbox","allow-scripts");
      this.frame.setAttribute("referrerpolicy","no-referrer");
      this.frame.setAttribute("title","Isolated local inference runtime");
      this.frame.src="inference.html";
      this.onMessage=event=>{
        if(this.closed || event.source!==this.frame.contentWindow || event.origin!=="null")return;
        const data=event.data;
        if(!data || typeof data!=="object" || data.protocol!==PROTOCOL || data.channel!==this.channel || data.kind!=="response")return;
        const operation=this.pending.get(data.requestId);
        if(!operation)return;
        this.pending.delete(data.requestId);
        win.clearTimeout(operation.timer);
        if(data.ok===true)operation.resolve(data.payload);
        else if(data.ok===false)operation.reject(new Error({
          runtime:"Pinned inference runtime could not load. Check your connection and retry.",
          model:"Could not load the selected local image model. Use an intact trusted export.",
          prediction:"Could not predict this selected image."
        }[data.error]||"Isolated inference failed."));
        else operation.reject(new Error("Invalid inference response."));
      };
      win.addEventListener("message",this.onMessage);
      this.ready=new Promise((resolve,reject)=>{
        this.readyReject=reject;
        this.readyTimer=win.setTimeout(()=>{reject(new Error("Isolated runtime did not start."));this.dispose();},20000);
        this.frame.addEventListener("load",()=>{
          if(this.closed)return;
          if(this.loaded){this.dispose();return;}
          this.loaded=true;win.clearTimeout(this.readyTimer);resolve();
        });
      });
      doc.body.append(this.frame);
    }
    async request(action,payload){
      await this.ready;
      if(this.closed)throw new Error("Inference session was replaced.");
      const requestId=randomId(this.win.crypto);
      return new Promise((resolve,reject)=>{
        const timer=this.win.setTimeout(()=>{
          this.pending.delete(requestId);reject(new Error("Local inference timed out. Reload the model to retry."));this.dispose();
        },90000);
        this.pending.set(requestId,{resolve,reject,timer});
        try {
          this.frame.contentWindow.postMessage({protocol:PROTOCOL,channel:this.channel,kind:"request",requestId,action,payload},"*");
        } catch(err) {this.win.clearTimeout(timer);this.pending.delete(requestId);reject(err);}
      });
    }
    load(modelFile,weights,metadata){return this.request("load",{modelFile,weights,metadata});}
    predict(file){return this.request("predict",{file});}
    dispose(){
      if(this.closed)return;
      this.closed=true;
      this.win.clearTimeout(this.readyTimer);
      this.readyReject(new Error("Inference session was replaced."));
      for(const operation of this.pending.values()){
        this.win.clearTimeout(operation.timer);
        operation.reject(new Error("Inference session was replaced."));
      }
      this.pending.clear();this.win.removeEventListener("message",this.onMessage);this.frame.remove();
    }
  }
  return {Bridge};
});
