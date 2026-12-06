const dialog = document.getElementById("manuscript");
const heading = document.getElementById("manuscript-heading");
const index = document.getElementById("manuscript-index");
const editor = document.getElementById("manuscript-editor");
const title = document.getElementById("manuscript-title");
const page = document.getElementById("manuscript-text");
const status = document.getElementById("manuscript-status");
const back = document.getElementById("manuscript-back");
const create = document.getElementById("manuscript-create");
const close = document.getElementById("manuscript-close");
const access = window.cabinAccess;

const explanations = {
  locked:"木屋已上锁", reopen:"请锁门后重新开门",
  conflict:"这本书已在另一标签页修改。请先复制此处的文字。",
  unavailable:"暂时无法保存", invalid:"这本书已达到容量上限"
};

async function send(action,record) {
  const response = await access.books(action,record);
  if (response.error) throw Error(explanations[response.error]||explanations.unavailable);
  return response;
}

export async function manuscripts(onBooksChanged) {
  let books = [];
  let current = null;
  let dirty = false;
  let timer = 0;
  let saving = null;
  let leaving = false;
  let ticket = 0;

  async function refresh() {
    const result = await send("list");
    books = result.books;
    onBooksChanged(books);
  }
  function list() {
    current = null;
    editor.hidden = back.hidden = true;
    index.hidden = create.hidden = false;
    dialog.classList.remove("own-manuscript");
    heading.textContent = "手稿";
    const entries = books.map(book=>{
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = book.title||"无题";
      button.onclick = ()=>open(book.id,book.title,true);
      const item = document.createElement("li");
      item.append(button);
      return item;
    });
    index.replaceChildren(...entries);
    status.textContent = books.length ? "" : "还没有手稿";
  }
  function showDialog() {
    if (!dialog.open) dialog.showModal();
  }
  async function open(id,label,fromShelf=false) {
    const request = ++ticket;
    current = null;
    dialog.classList.remove("own-manuscript");
    heading.textContent = label||"新书";
    editor.hidden = index.hidden = create.hidden = true;
    back.hidden = !fromShelf;
    status.textContent = "正在翻开…";
    showDialog();
    try {
      const result = await send("read",{id});
      if (request!==ticket) return;
      const own = id.startsWith("book:");
      current = result.book||{id,title:own ? "" : label,text:"",revision:0};
      title.value = own ? current.title : "";
      dialog.classList.toggle("own-manuscript",own);
      title.hidden = !own;
      page.value = current.text;
      editor.hidden = false;
      status.textContent = current.revision ? "已保存" : "";
      if (own&&!title.value) title.focus();
      else page.focus();
    } catch (error) {
      if (request===ticket) status.textContent = error.message;
    }
  }
  function shelf() {
    showDialog();
    list();
    create.focus();
  }
  create.onclick = ()=>open("book:"+crypto.randomUUID(),"新书",true);

  function save() {
    clearTimeout(timer);
    if (saving) return saving;
    if (!current||!dirty) return Promise.resolve(true);
    dirty = false;
    const record = {...current,title:title.hidden ? current.title : title.value.trim(),text:page.value};
    status.textContent = "正在保存…";
    saving = send("save",record).then(({revision})=>{
      current = {...record,revision};
      status.textContent = dirty ? "等待保存…" : "已保存";
      return true;
    }).catch(error=>{
      dirty = true;
      status.textContent = error.message;
      return false;
    }).finally(()=>{saving=null;});
    return saving;
  }

  async function flush() {
    do {
      if (!await save()) return false;
    } while (dirty);
    return true;
  }

  function schedule(event) {
    dirty = true;
    status.textContent = "等待保存…";
    clearTimeout(timer);
    if (!event.isComposing) timer = setTimeout(flush,220);
  }
  for (const field of [title,page]) {
    field.addEventListener("input",schedule);
    field.addEventListener("compositionend",schedule);
  }
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden&&dialog.open&&dirty)void flush();
  });
  window.addEventListener("pagehide",()=>{if(dirty)void flush();});

  async function putAway(returnToIndex) {
    if (leaving) return;
    leaving = true;
    ++ticket;
    if (await flush()) {
      const refreshShelf = current?.id.startsWith("book:")&&
        !books.some(book=>book.id===current.id&&book.title===current.title);
      current = null;
      title.value = page.value = "";
      if (refreshShelf) {
        try {await refresh();}
        catch(error) {if(returnToIndex)status.textContent=error.message;}
      }
      if (returnToIndex) shelf();
      else dialog.close();
    }
    leaving = false;
  }
  back.onclick = ()=>putAway(true);
  close.onclick = ()=>putAway(false);
  dialog.addEventListener("cancel",event=>{event.preventDefault();putAway(false);});
  try {await refresh();}
  catch { /* Existing reading and exploration still work. */ }
  return {
    shelf,
    edit(id,label) {open(id,label);},
    get open() {return dialog.open;}
  };
}
