import { validateTextFreeSvg } from './validation';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const RASTER_SCALE = 3;

export type ExportFormat = 'svg' | 'png' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  fileName: string;
  width: number;
  height: number;
}

interface RasterResult {
  blob: Blob;
  dataUrl: string;
}

/**
 * Serializes a live SVG element with an explicit namespace and pixel size so it
 * can be validated and rasterized independently of the surrounding staff UI.
 */
export function serializeSvg(
  svg: SVGSVGElement,
  width: number,
  height: number,
): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', SVG_NAMESPACE);
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  return new XMLSerializer().serializeToString(clone);
}

export function assertTextFree(source: string): void {
  const result = validateTextFreeSvg(source);
  if (!result.ok) {
    throw new Error(`Export blocked: ${result.violations.join(' ')}`);
  }
}

function loadSvgImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The SVG could not be rasterized.'));
    };

    image.src = url;
  });
}

async function rasterize(
  source: string,
  width: number,
  height: number,
): Promise<RasterResult> {
  const image = await loadSvgImage(source);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * RASTER_SCALE));
  canvas.height = Math.max(1, Math.round(height * RASTER_SCALE));

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas rendering is unavailable in this browser.');
  }

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('PNG encoding failed.'));
    }, 'image/png');
  });

  return { blob, dataUrl: canvas.toDataURL('image/png') };
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function writePdf(
  dataUrl: string,
  width: number,
  height: number,
  fileName: string,
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({
    orientation: width >= height ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [width, height],
    compress: true,
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, width, height, undefined, 'FAST');
  pdf.save(fileName);
}

/**
 * Exports validated patient artwork. The PDF embeds the chart as a raster image
 * and adds no text of its own.
 */
export async function exportSvgElement(
  svg: SVGSVGElement,
  options: ExportOptions,
): Promise<void> {
  const source = serializeSvg(svg, options.width, options.height);
  assertTextFree(source);

  if (options.format === 'svg') {
    downloadBlob(
      new Blob([source], { type: 'image/svg+xml;charset=utf-8' }),
      `${options.fileName}.svg`,
    );
    return;
  }

  const raster = await rasterize(source, options.width, options.height);

  if (options.format === 'png') {
    downloadBlob(raster.blob, `${options.fileName}.png`);
    return;
  }

  await writePdf(
    raster.dataUrl,
    options.width,
    options.height,
    `${options.fileName}.pdf`,
  );
}

/**
 * Prints the sticker sheet through a minimal, text-free HTML wrapper.
 */
export function printSvgElement(
  svg: SVGSVGElement,
  width: number,
  height: number,
): void {
  const source = serializeSvg(svg, width, height);
  assertTextFree(source);

  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);

  const doc = frame.contentDocument;
  if (!doc) {
    frame.remove();
    throw new Error('The print frame could not be created.');
  }

  doc.open();
  doc.write(
    `<!doctype html><html><head><meta charset="utf-8"><style>@page{margin:8mm}html,body{margin:0;padding:0;background:#fff}svg{display:block;width:auto;height:auto;max-width:100%;max-height:281mm;margin:0 auto}</style></head><body>${source}</body></html>`,
  );
  doc.close();

  const win = frame.contentWindow;
  if (!win) {
    frame.remove();
    throw new Error('The print window could not be created.');
  }

  const cleanup = () => window.setTimeout(() => frame.remove(), 1500);
  win.addEventListener('afterprint', cleanup);
  window.setTimeout(() => {
    win.focus();
    win.print();
  }, 300);
}
