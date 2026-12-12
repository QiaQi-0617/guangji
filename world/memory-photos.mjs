export function createPhotoViewer(dialog) {
  const title=dialog.querySelector("#photo-title");
  const date=dialog.querySelector("#photo-date");
  const picture=dialog.querySelector("#photo-image");
  const closeButton=dialog.querySelector("#photo-close");
  const previous=dialog.querySelector("#photo-previous");
  const next=dialog.querySelector("#photo-next");
  let photos=[];
  let current=0;

  function display(index) {
    if(!photos[index])return;
    current=index;
    const {label,date:caption,url}=photos[index].userData;
    title.textContent=label;
    date.textContent=caption;
    picture.alt=label;
    picture.src=url;
    const focused=document.activeElement;
    previous.disabled=index===0;
    next.disabled=index===photos.length-1;
    // Keep arrow keys inside the dialog when the clicked button becomes disabled.
    if(focused===next&&next.disabled)previous.focus({preventScroll:true});
    if(focused===previous&&previous.disabled)next.focus({preventScroll:true});
  }
  function open(items,index) {
    if(!items[index])return;
    photos=items;
    display(index);
    if(!dialog.open)dialog.showModal();
    closeButton.focus();
  }
  previous.addEventListener("click",()=>display(current-1));
  next.addEventListener("click",()=>display(current+1));
  closeButton.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("keydown",event=>{
    if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
      event.preventDefault();
      display(current+(event.key==="ArrowLeft"?-1:1));
    }
  });
  dialog.addEventListener("close",()=>{
    picture.removeAttribute("src");
    photos=[];
  });
  return {open};
}
