const params=new URLSearchParams(location.search);
const file=params.get("note")||"";
const title=params.get("title")||"课堂笔记";
const status=document.getElementById("status");
const work=params.get("work")||"";
const published=/^(?:(?:convection|tem|beta|optical-pumping|electro-optic)\/results|quantum\/quantum-notes|class-notes\/[a-z-]+)\.pdf$/.test(work);
if(published||/^[a-z0-9-]+\/notes-\d+\.pdf$/.test(file)){
  const original=document.getElementById("original");
  original.href=published?"../works/"+work:"../works/class-notes/core/archive/"+file;
  document.title=title+" · 湖边木屋";
  document.querySelector("h1").textContent=title;
  import("../works/reading/book.mjs?v=orbit").catch(()=>{status.textContent="请使用「独立阅读」打开。";});
} else {
  status.textContent="未找到这一篇笔记。";
}
