/**
 * Client-side PDF text extractor using pdfjs-dist served from /public.
 * Preserves table rows by grouping PDF text items by Y coordinate and sorting by X coordinate.
 */
export async function extractTextFromPdfBuffer(arrayBuffer: ArrayBuffer): Promise<string> {
  // Load ES module directly from /public at runtime so Metro never bundles or breaks import.meta
  const dynamicImport = new Function('url', 'return import(url)') as (url: string) => Promise<any>;
  const pdfjsLib = await dynamicImport('/pdf.min.mjs');

  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Group items into visual rows based on Y coordinate
    const rows: { y: number; items: { x: number; text: string }[] }[] = [];

    for (const item of textContent.items as any[]) {
      const str = String(item.str || '').trim();
      if (!str) continue;

      const x = Number(item.transform?.[4] ?? 0);
      const y = Number(item.transform?.[5] ?? 0);

      let targetRow = rows.find((r) => Math.abs(r.y - y) <= 4);
      if (!targetRow) {
        targetRow = { y, items: [] };
        rows.push(targetRow);
      }
      targetRow.items.push({ x, text: str });
    }

    // PDF Y coordinate runs bottom-to-top, so sort descending for reading order
    rows.sort((a, b) => b.y - a.y);

    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      const line = row.items
        .map((i) => i.text.replace(/\u00a0/g, ' '))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (line) {
        allLines.push(line);
      }
    }
  }

  return allLines.join('\n');
}

/**
 * Upscales small bank statement images and increases contrast (grayscale)
 * on an offscreen canvas so Tesseract.js reads tiny table digits much more accurately.
 */
async function preprocessImageForOcr(file: File): Promise<Blob | File> {
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const minTargetWidth = 1800;
    const scale = bitmap.width < minTargetWidth ? Math.min(3, minTargetWidth / bitmap.width) : 1;
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);

    // Grayscale + mild contrast boost to sharpen thin table text
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const contrast = 1.45;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      let boosted = (gray - 128) * contrast + 128;
      if (boosted < 0) boosted = 0;
      else if (boosted > 255) boosted = 255;
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }
    ctx.putImageData(imgData, 0, 0);

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((blob) => resolve(blob || file), 'image/png');
    });
  } catch {
    return file;
  }
}

/**
 * Client-side image OCR using Tesseract.js loaded lazily from CDN
 * so the main app bundle size stays minimal. Supports Turkish + English.
 */
export async function extractTextFromImageFile(
  file: File,
  onProgress?: (statusText: string) => void
): Promise<string> {
  onProgress?.('Görsel netleştiriliyor...');
  const prepared = await preprocessImageForOcr(file);

  onProgress?.('OCR motoru yükleniyor...');
  const dynamicImport = new Function('url', 'return import(url)') as (url: string) => Promise<any>;
  const tesseractMod = await dynamicImport(
    'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js'
  );
  const Tesseract = tesseractMod.default || tesseractMod;

  onProgress?.('Görsel taranıyor...');
  const worker = await Tesseract.createWorker('tur+eng', 1, {
    logger: (m: any) => {
      if (m?.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(`Görsel okunuyor... %${Math.round(m.progress * 100)}`);
      }
    },
  });

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: '6',
      preserve_interword_spaces: '1',
    });
    const result = await worker.recognize(prepared);
    return String(result?.data?.text || '').trim();
  } finally {
    await worker.terminate();
  }
}
