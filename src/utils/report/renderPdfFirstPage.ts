/**
 * [성적표 업로드] 고른 PDF의 첫 장을 캔버스에 그린다.
 * 기기 안에서만 처리하며 파일을 서버로 보내지 않는다.
 * pdfjs는 용량이 커서 파일을 고른 뒤에만 내려받는다. 구형 모바일 브라우저 때문에 legacy 빌드를 쓴다.
 */
export const renderPdfFirstPage = async (file: File, canvas: HTMLCanvasElement, signal: AbortSignal) => {
  const [{ getDocument, PDFWorker }, { default: PdfWorker }, data] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker'),
    file.arrayBuffer(),
  ]);
  signal.throwIfAborted();
  const port = new PdfWorker();
  const worker = PDFWorker.create({ port });
  const task = getDocument({ data, worker });
  try {
    const page = await (await task.promise).getPage(1);
    signal.throwIfAborted();
    const original = page.getViewport({ scale: 1 });
    // 캔버스가 놓인 칸 안에 전체가 들어가도록 맞추고, 고해상도 화면에서 흐리지 않게 배율을 곱한다.
    const { clientWidth, clientHeight } = canvas.parentElement ?? canvas;
    const fit = Math.min(clientWidth / original.width, clientHeight / original.height);
    const viewport = page.getViewport({ scale: fit * Math.max(window.devicePixelRatio, 2) });
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvas, viewport }).promise;
    signal.throwIfAborted();
  } finally {
    await task.destroy();
    worker.destroy();
    port.terminate();
  }
};
