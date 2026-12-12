// A short-lived, non-extractable key lets the original relative URLs work for readers and downloads.
const scope=self.registration.scope;
const encoder=new TextEncoder();
const types={html:"text/html; charset=utf-8",js:"text/javascript",mjs:"text/javascript",css:"text/css",
  json:"application/json",webp:"image/webp",jpg:"image/jpeg",pdf:"application/pdf",zip:"application/zip",csv:"text/csv; charset=utf-8"};
const lifetime=15*60*1000;
const memorySources=new Set(["world/memory-scenes.mjs","world/journeys.mjs","world/lianyungang.mjs","world/wuxi.mjs"]);
let session=null;
let pending=null;
let revision=0;

importScripts("./world/manuscript-store.js");

self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));

function stored(action,value){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("guangji-room-1",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("room");
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction("room",action==="read"?"readonly":"readwrite");
      const store=tx.objectStore("room");
      const op=action==="read"?store.get("session"):action==="write"?store.put(value,"session"):store.delete("session");
      tx.oncomplete=()=>{db.close();resolve(op.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  });
}
function decrypt(key,bytes,path){
  return crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.subarray(0,12),additionalData:encoder.encode(path)},
    key,bytes.subarray(12));
}
async function directory(key,box){
  const packed=Uint8Array.from(atob(box),c=>c.charCodeAt(0));
  const decoded=await decrypt(key,packed,"guangji-1");
  return JSON.parse(new TextDecoder().decode(decoded));
}
async function readSession(){
  const version=revision;
  const saved=await stored("read");
  if(!saved)return null;
  if(saved.until<=Date.now()){
    if(version===revision)await stored("delete");
    return null;
  }
  const files=await directory(saved.key,saved.box);
  if(version!==revision)return null;
  session={key:saved.key,until:saved.until,files};
  return session;
}
async function active(){
  if(session&&session.until>Date.now())return session;
  if(!pending)pending=readSession().finally(()=>{pending=null;});
  return pending;
}
async function unlock(code){
  const version=revision;
  const response=await fetch(new URL("vault/seal.json",scope),{cache:"no-store"});
  if(!response.ok)throw Error("unavailable");
  const {salt,rounds,box}=await response.json();
  const base=await crypto.subtle.importKey("raw",encoder.encode(code),"PBKDF2",false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({
    name:"PBKDF2",hash:"SHA-256",iterations:rounds,
    salt:Uint8Array.from(salt.match(/../g),byte=>parseInt(byte,16))
  },base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  let files;
  try{files=await directory(key,box);}catch{return {error:"wrong"};}
  if(version!==revision)return {error:"locked"};
  const until=Date.now()+lifetime;
  await stored("write",{key,until,box});
  if(version!==revision)return {error:"locked"};
  session={key,files,until,memoriesCurrent:true};
  return {until};
}
async function lock(){
  await manuscriptQueue;
  revision++;
  session=null;
  await stored("delete");
  const tabs=await self.clients.matchAll({type:"window"});
  for(const client of tabs)client.postMessage({type:"locked"});
  return {until:0};
}
self.addEventListener("message",event=>{
  if(!event.source?.url.startsWith(scope)||!event.ports[0])return;
  const {type,code}=event.data||{};
  event.waitUntil((async()=>{
    let result;
    try{
      if(type==="unlock"&&typeof code==="string")result=await unlock(code);
      else if(typeof type==="string"&&type.startsWith("books:"))result=await manuscripts(type,code||{});
      else if(type==="lock")result=await lock();
      else result={until:(await active())?.until||0};
    }catch{result={error:"unavailable"};}
    event.ports[0].postMessage(result);
  })());
});

function denied(request){
  if(request.mode==="navigate")return Response.redirect(new URL("?door",scope),302);
  return new Response("Locked",{status:403,headers:{"Cache-Control":"no-store"}});
}
async function refreshMemories(current,edition){
  if(current.memoriesCurrent&&(!edition||!current.memoryEdition||current.memoryEdition===edition)){
    if(edition)current.memoryEdition=edition;
    return;
  }
  current.refreshingMemories??=(async()=>{
    try{
      const response=await fetch(new URL("vault/seal.json",scope),{cache:"no-store"});
      if(!response.ok)return;
      const {box}=await response.json();
      const files=await directory(current.key,box);
      if(session===current&&Date.now()<current.until){
        current.files=files;
        current.memoriesCurrent=true;
        current.memoryEdition=edition??current.memoryEdition;
      }
    }catch{
      // Offline sessions can still use their cached encrypted files.
    }finally{
      current.refreshingMemories=null;
    }
  })();
  await current.refreshingMemories;
}
async function serve(request,name){
  const current=await active();
  if(!current)return denied(request);
  if(memorySources.has(name)||name.startsWith("assets/keepsakes/")){
    const edition=name==="world/memory-scenes.mjs"
      ?new URL(request.url).searchParams.get("v")?.replace(/-ready$/,""):null;
    await refreshMemories(current,edition);
    if(session!==current||Date.now()>=current.until)return denied(request);
  }
  const item=current.files[name];
  if(!item?.id)return new Response(null,{status:404});
  const response=await fetch(new URL("vault/"+item.id,scope));
  if(!response.ok)return new Response(null,{status:response.status});
  const bytes=new Uint8Array(await response.arrayBuffer());
  const data=await decrypt(current.key,bytes,name);
  if(session!==current||Date.now()>=current.until)return denied(request);
  const ext=name.split(".").pop();
  const headers=new Headers({"Content-Type":types[ext]||"application/octet-stream",
    "Cache-Control":"private, no-store","Accept-Ranges":"bytes","X-Content-Type-Options":"nosniff",
    "Referrer-Policy":"no-referrer"});
  if(ext==="zip"||ext==="csv")headers.set("Content-Disposition",'attachment; filename="'+name.split("/").pop()+'"');
  const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get("Range")||"");
  let code=200,start=0,end=data.byteLength-1;
  if(range){
    start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]));
    if(start>end)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+data.byteLength}});
    code=206;
    headers.set("Content-Range","bytes "+start+"-"+end+"/"+data.byteLength);
  }
  headers.set("Content-Length",String(end-start+1));
  return new Response(request.method==="HEAD"?null:new Uint8Array(data,start,end-start+1),{headers,status:code});
}
self.addEventListener("fetch",event=>{
  if(!event.request.url.startsWith(scope))return;
  let name=event.request.url.slice(scope.length).split(/[?#]/)[0];
  try{name=decodeURIComponent(name);}catch{return;}
  if(!name||name==="index.html"||name==="gate.js"||name.startsWith("vault/")||
    ["assets/first-light.webp","assets/starlight/amber.webp","assets/type/folio.woff","assets/type/OFL.txt"].includes(name))return;
  if(name.startsWith("world/")&&!memorySources.has(name)&&!/^world\/(?:collection|objects|desk|read|moon-pond)\./.test(name))return;
  if(!/^(?:works|scripts|notes|projects|assets|world)\//.test(name)&&!/^[-\w]+\.(?:html|css|js)$/.test(name))return;
  if(name.endsWith("/"))name+="index.html";
  event.respondWith(serve(event.request,name).catch(()=>new Response("Unavailable",{status:503})));
});
