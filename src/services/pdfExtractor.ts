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
 * Client-side image OCR using Tesseract.js loaded lazily from CDN
 * so the main app bundle size stays minimal. Supports Turkish + English.
 */
export async function extractTextFromImageFile(
  file: File,
  onProgress?: (statusText: string) => void
): Promise<string> {
  onProgress?.('OCR motoru yükleniyor...');
  const dynamicImport = new Function('url', 'return import(url)') as (url: string) => Promise<any>;
  const tesseractMod = await dynamicImport(
    'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js'
  );
  const Tesseract = tesseractMod.default || tesseractMod;

  onProgress?.('Görsel taranıyor...');
  const result = await Tesseract.recognize(file, 'tur+eng', {
    logger: (m: any) => {
      if (m?.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(`Görsel okunuyor... %${Math.round(m.progress * 100)}`);
      }
    },
  });

  return String(result?.data?.text || '').trim();
}
