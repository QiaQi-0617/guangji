/* Loaded by the room's service worker. All titles and text stay encrypted on disk. */
const manuscriptAAD = new TextEncoder().encode(scope+"manuscripts/1");
const manuscriptDecoder = new TextDecoder();
let manuscriptQueue = Promise.resolve();

function draftTransaction(mode, run) {
  return new Promise((resolve,reject)=>{
    const opening = indexedDB.open("guangji-manuscripts:"+scope,1);
    opening.onupgradeneeded = ()=>opening.result.createObjectStore("books",{keyPath:"id"});
    opening.onerror = ()=>reject(opening.error);
    opening.onsuccess = ()=>{
      const db = opening.result;
      const tx = db.transaction("books",mode);
      const request = run(tx.objectStore("books"));
      tx.oncomplete = ()=>{db.close();resolve(request.result);};
      tx.onabort = ()=>{db.close();reject(tx.error);};
    };
  });
}

async function unsealDraft(key,stored) {
  const plain = await crypto.subtle.decrypt(
    {name:"AES-GCM",iv:stored.iv,additionalData:manuscriptAAD},key,stored.box);
  return {...JSON.parse(manuscriptDecoder.decode(plain)),id:stored.id,revision:stored.revision};
}

async function manuscripts(type,data) {
  const operation = manuscriptQueue.then(async()=>{
    const access = await active();
    if (!access) return {error:"locked"};
    const {key} = access;
    if (!key.usages.includes("encrypt")) return {error:"reopen"};
    if (type === "books:list") {
      const all = await draftTransaction("readonly",books=>books.getAll());
      const own = all.filter(book=>book.id.startsWith("book:"));
      const visible = await Promise.all(own.map(book=>unsealDraft(key,book)));
      if(session!==access||Date.now()>=access.until)return {error:"locked"};
      return {books:visible.map(({id,title})=>({id,title}))};
    }
    const {id} = data;
    if (typeof id !== "string" || !/^(book|appendix):.{1,350}$/.test(id)) return {error:"invalid"};
    const stored = await draftTransaction("readonly",books=>books.get(id));
    if (session!==access||Date.now()>=access.until) return {error:"locked"};
    if (type === "books:read") {
      const book = stored ? await unsealDraft(key,stored) : null;
      return session===access&&Date.now()<access.until ? {book} : {error:"locked"};
    }
    if (type !== "books:save") return {error:"invalid"};
    const {title,text,revision:expected} = data;
    if (typeof title !== "string" || title.length > 80 || typeof text !== "string" ||
      text.length > 500000 || !Number.isInteger(expected)) return {error:"invalid"};
    if ((stored?.revision||0)!==expected) return {error:"conflict"};
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const box = await crypto.subtle.encrypt(
      {name:"AES-GCM",iv,additionalData:manuscriptAAD},key,encoder.encode(JSON.stringify({title,text})));
    if (session!==access||Date.now()>=access.until) return {error:"locked"};
    const next = expected+1;
    await draftTransaction("readwrite",books=>books.put({id,iv,box,revision:next}));
    return {revision:next};
  });
  manuscriptQueue = operation.catch(()=>{});
  return operation;
}
