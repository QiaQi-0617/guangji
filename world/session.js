(()=>{
  const root=new URL("../",document.currentScript.src);
  const home=location.pathname===root.pathname||location.pathname===root.pathname+"index.html";
  const service=navigator.serviceWorker;
  let expiry=0,timer=0;
  let closed=false;
  function leave(){
    if(closed)return;
    closed=true;
    document.documentElement.style.visibility="hidden";
    sessionStorage.removeItem("guangji-lakeside-position");
    sessionStorage.removeItem("guangji-arrival");
    if(window===top)location.replace(root.href);
  }
  function ask(type,code){
    return new Promise((resolve,reject)=>{
      const channel=new MessageChannel();
      const timeout=setTimeout(()=>reject(Error("timeout")),16000);
      channel.port1.onmessage=event=>{
        clearTimeout(timeout);channel.port1.close();
        resolve(event.data);
      };
      service.controller.postMessage({type,code},[channel.port2]);
    });
  }
  async function close(){
    try{await ask("lock");}finally{leave();}
  }
  function monitor(until){
    expiry=until;
    clearTimeout(timer);
    if(expiry)timer=setTimeout(()=>leave(),Math.max(1,expiry-Date.now()));
  }
  async function status(){
    const state=await ask("status");
    monitor(state.until||0);
    if(!expiry&&!home)leave();
    return !!expiry;
  }
  async function connect(){
    if(!service||!window.isSecureContext)throw Error("unsupported");
    await service.register(new URL("gate.js",root),{scope:root.href,updateViaCache:"none"});
    await service.ready;
    if(!service.controller)await new Promise(resolve=>service.addEventListener("controllerchange",resolve,{once:true}));
    return status();
  }
  service?.addEventListener("message",event=>{if(event.data?.type==="locked"&&(!home||expiry))leave();});
  window.addEventListener("pageshow",async event=>{
    if(!event.persisted)return;
    if(closed){location.replace(root.href);return;}
    const wasOpen=!!expiry;
    if(wasOpen||!home){
      document.documentElement.style.visibility="hidden";
      try{
        if(await status())document.documentElement.style.visibility="";
        else leave();
      }catch{leave();}
    }
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="visible"&&expiry&&Date.now()>=expiry)leave();
  });
  const ready=connect().catch(()=>{if(!home)leave();return false;});
  window.cabinAccess={ready,close,books:(action,data)=>ask("books:"+action,data),async open(code){
    if(!service?.controller)return {error:"unsupported"};
    const result=await ask("unlock",code);
    if(result.until)monitor(result.until);
    return result;
  }};
})();
