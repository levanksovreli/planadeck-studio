export interface ChartExportOptions {
  svgElement: SVGSVGElement;
  boardTitle: string;
  chartTitle: string;
  isDark: boolean;
}

export interface BatchChartItem {
  svgElement: SVGSVGElement;
  chartTitle: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'chart';
}

function getSvgDimensions(svgElement: SVGSVGElement): { width: number; height: number } {
  const vb = svgElement.viewBox?.baseVal;
  if (vb && vb.width > 0 && vb.height > 0) {
    return { width: vb.width, height: vb.height };
  }
  const rect = svgElement.getBoundingClientRect();
  return {
    width: Math.max(400, Math.round(rect.width) || 560),
    height: Math.max(220, Math.round(rect.height) || 280),
  };
}

function serializeInnerSvg(svgElement: SVGSVGElement): string {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  const serializer = new XMLSerializer();
  // Remove outer <svg> wrapper? Easier: keep nested <svg> with x/y/width/height
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  return serializer.serializeToString(clone);
}

function formatCurrentDate(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function buildPresentationFrameSvg({
  svgElement,
  boardTitle,
  chartTitle,
  isDark,
}: ChartExportOptions): { svgString: string; width: number; height: number } {
  const { width: chartW, height: chartH } = getSvgDimensions(svgElement);
  const padX = 36;
  const padTop = 32;
  const headerH = 56;
  const footerH = 28;
  const padBottom = 20;

  const frameW = chartW + padX * 2;
  const frameH = padTop + headerH + chartH + footerH + padBottom;

  const bg = isDark ? '#0A0A0A' : '#FFFFFF';
  const border = isDark ? '#262626' : '#E2E8F0';
  const titleColor = isDark ? '#FFFFFF' : '#0F172A';
  const mutedColor = isDark ? '#A1A1AA' : '#64748B';
  const dividerColor = isDark ? '#262626' : '#F1F5F9';

  const dateLabel = formatCurrentDate();

  const innerClone = svgElement.cloneNode(true) as SVGSVGElement;
  innerClone.setAttribute('x', String(padX));
  innerClone.setAttribute('y', String(padTop + headerH));
  innerClone.setAttribute('width', String(chartW));
  innerClone.setAttribute('height', String(chartH));
  if (!innerClone.getAttribute('viewBox')) {
    innerClone.setAttribute('viewBox', `0 0 ${chartW} ${chartH}`);
  }
  const innerMarkup = new XMLSerializer().serializeToString(innerClone);

  const svgString = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${frameW}" height="${frameH}" viewBox="0 0 ${frameW} ${frameH}">
  <rect x="0.5" y="0.5" width="${frameW - 1}" height="${frameH - 1}" rx="16" fill="${bg}" stroke="${border}" />
  <text x="${padX}" y="${padTop + 12}" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="11" font-weight="600" fill="${mutedColor}" letter-spacing="0.04em">${escapeXml(boardTitle.toUpperCase())}</text>
  <text x="${padX}" y="${padTop + 34}" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="18" font-weight="700" fill="${titleColor}">${escapeXml(chartTitle)}</text>
  <text x="${frameW - padX}" y="${padTop + 32}" text-anchor="end" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="11" font-weight="500" fill="${mutedColor}">${escapeXml(dateLabel)}</text>
  <line x1="${padX}" y1="${padTop + headerH - 10}" x2="${frameW - padX}" y2="${padTop + headerH - 10}" stroke="${dividerColor}" stroke-width="1" />
  ${innerMarkup}
  <text x="${frameW - padX}" y="${frameH - 16}" text-anchor="end" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="10" font-weight="500" fill="${mutedColor}">PlanaDeck Studio</text>
</svg>`;

  return { svgString, width: frameW, height: frameH };
}

export function buildBatchPresentationSvg(
  items: BatchChartItem[],
  boardTitle: string,
  isDark: boolean
): { svgString: string; width: number; height: number } {
  const pad = 36;
  const headerH = 60;
  const cardGap = 24;
  const cardPad = 24;
  const cardTitleH = 30;
  const footerH = 28;

  const measured = items.map((item) => ({
    ...item,
    ...getSvgDimensions(item.svgElement),
  }));

  const maxChartW = Math.max(...measured.map((m) => m.width), 520);
  const frameW = maxChartW + pad * 2 + cardPad * 2;

  let currentY = pad + headerH;
  const cardBlocks = measured.map((m) => {
    const cardW = frameW - pad * 2;
    const cardH = cardPad + cardTitleH + m.height + cardPad;
    const xOffset = pad + (cardW - m.width) / 2;
    const yOffset = currentY + cardPad + cardTitleH;

    const clone = m.svgElement.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('x', String(xOffset));
    clone.setAttribute('y', String(yOffset));
    clone.setAttribute('width', String(m.width));
    clone.setAttribute('height', String(m.height));
    if (!clone.getAttribute('viewBox')) {
      clone.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
    }
    const inner = new XMLSerializer().serializeToString(clone);

    const cardTop = currentY;
    currentY += cardH + cardGap;

    return {
      cardTop,
      cardW,
      cardH,
      title: m.chartTitle,
      inner,
    };
  });

  const frameH = currentY - cardGap + footerH + pad;
  const bg = isDark ? '#000000' : '#FAFAFA';
  const cardBg = isDark ? '#0A0A0A' : '#FFFFFF';
  const border = isDark ? '#262626' : '#E2E8F0';
  const titleColor = isDark ? '#FFFFFF' : '#0F172A';
  const mutedColor = isDark ? '#A1A1AA' : '#64748B';
  const dateLabel = formatCurrentDate();

  const cardsMarkup = cardBlocks
    .map(
      (c) => `
    <rect x="${pad}" y="${c.cardTop}" width="${c.cardW}" height="${c.cardH}" rx="12" fill="${cardBg}" stroke="${border}" />
    <text x="${pad + cardPad}" y="${c.cardTop + cardPad + 14}" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="14" font-weight="600" fill="${titleColor}">${escapeXml(c.title)}</text>
    ${c.inner}`
    )
    .join('\n');

  const svgString = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${frameW}" height="${frameH}" viewBox="0 0 ${frameW} ${frameH}">
  <rect x="0" y="0" width="${frameW}" height="${frameH}" fill="${bg}" />
  <text x="${pad}" y="${pad + 14}" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="11" font-weight="600" fill="${mutedColor}" letter-spacing="0.04em">ANALYTICS REPORT</text>
  <text x="${pad}" y="${pad + 38}" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="22" font-weight="700" fill="${titleColor}">${escapeXml(boardTitle)}</text>
  <text x="${frameW - pad}" y="${pad + 36}" text-anchor="end" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="12" font-weight="500" fill="${mutedColor}">${escapeXml(dateLabel)}</text>
  ${cardsMarkup}
  <text x="${frameW - pad}" y="${frameH - 18}" text-anchor="end" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="11" font-weight="500" fill="${mutedColor}">Generated with PlanaDeck Studio</text>
</svg>`;

  return { svgString, width: frameW, height: frameH };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSvgString(svgString: string, filenameBase: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${slugify(filenameBase)}.svg`);
}

export async function exportSvgAsPng2x(
  svgString: string,
  width: number,
  height: number,
  filenameBase: string
): Promise<void> {
  const svgBlob = new Blob([svgString], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to render SVG for PNG export'));
      img.src = url;
    });

    const scale = 2; // 2x retina resolution
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    );
    if (pngBlob) {
      triggerDownload(pngBlob, `${slugify(filenameBase)}.png`);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Keep unused helper avoided
export { serializeInnerSvg };
