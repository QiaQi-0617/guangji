const pdfLink = document.querySelector("#original");
const status = document.querySelector("#status");
const figure = document.querySelector("figure");
const pager = document.querySelector(".pager");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const position = document.querySelector("output");

async function openBook() {
  const pdfjs = await import("./vendor/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", import.meta.url).href;
  const doc = await pdfjs.getDocument({url: pdfLink.href, useWasm: false, isEvalSupported: false}).promise;
  let pageNumber = 1;
  async function showPage(wanted) {
    previous.disabled = next.disabled = true;
    try {
      const page = await doc.getPage(wanted);
      const natural = page.getViewport({scale: 1});
      const width = Math.min(1800, Math.max(1100, figure.clientWidth * devicePixelRatio));
      const viewport = page.getViewport({scale: width / natural.width});
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", document.title + "，第 " + wanted + " 页");
      await page.render({canvas, viewport}).promise;
      figure.replaceChildren(canvas);
      page.cleanup();
      pageNumber = wanted;
      position.value = pageNumber + " / " + doc.numPages;
      status.hidden = true;
      pager.hidden = false;
    } finally {
      previous.disabled = pageNumber <= 1;
      next.disabled = pageNumber >= doc.numPages;
    }
  }
  function onError() {
    status.textContent = "此页暂未载入，可打开 PDF 原件阅读。";
    status.hidden = false;
  }
  previous.onclick = () => showPage(pageNumber - 1).catch(onError);
  next.onclick = () => showPage(pageNumber + 1).catch(onError);
  document.addEventListener("keydown", event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "ArrowLeft") previous.click();
    if (event.key === "ArrowRight") next.click();
  });
  await showPage(1);
}
openBook().catch(() => { status.textContent = "请打开 PDF 原件阅读。"; });
