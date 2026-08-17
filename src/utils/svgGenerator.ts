import { NutritionItem, TableSettings } from '../types';

export function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Estimates character width for CJK vs Latin text
 */
export function estimateTextWidth(text: string, fontSize: number): number {
  if (!text) return 0;
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    // CJK and full-width characters
    if (code > 255 || (code >= 0x4e00 && code <= 0x9fff)) {
      w += fontSize * 1.02;
    } else {
      w += fontSize * 0.58;
    }
  }
  return w;
}

/**
 * Automatically calculates optimal column width ratios based on content length
 */
export function calculateOptimalColumnRatios(
  items: NutritionItem[],
  settings: Partial<TableSettings>
): { col1Ratio: number; col2Ratio: number; col3Ratio: number } {
  const headerFontSize = settings.headerFontSize || 12.5;
  const bodyFontSize = settings.bodyFontSize || 12.5;

  const col1H = settings.col1Header || '项目';
  const col2H = settings.col2Header || '每100克(g)';
  const col3H = settings.col3Header || '营养素参考值% / NRV%';

  // Col 1 max width
  let maxCol1 = estimateTextWidth(col1H, headerFontSize);
  items.forEach((item) => {
    const prefix = item.isSubItem ? (settings.subItemPrefix || '一') : '';
    const itemW = estimateTextWidth(prefix + item.name, bodyFontSize) + (item.isSubItem ? 10 : 0);
    if (itemW > maxCol1) maxCol1 = itemW;
  });

  // Col 2 max width
  let maxCol2 = estimateTextWidth(col2H, headerFontSize);
  items.forEach((item) => {
    const itemW = estimateTextWidth(item.value, bodyFontSize);
    if (itemW > maxCol2) maxCol2 = itemW;
  });

  // Col 3 max width
  let maxCol3 = estimateTextWidth(col3H, headerFontSize);
  items.forEach((item) => {
    const itemW = estimateTextWidth(item.nrv || '-', bodyFontSize);
    if (itemW > maxCol3) maxCol3 = itemW;
  });

  // Add margin buffers per column
  const pad1 = 20;
  const pad2 = 24;
  const pad3 = 24;

  const total = (maxCol1 + pad1) + (maxCol2 + pad2) + (maxCol3 + pad3);

  let r1 = (maxCol1 + pad1) / total;
  let r2 = (maxCol2 + pad2) / total;
  let r3 = 1 - r1 - r2;

  // Minimum safety bounds
  r1 = Math.max(0.24, Math.min(0.44, r1));
  r2 = Math.max(0.26, Math.min(0.42, r2));
  r3 = 1 - r1 - r2;

  if (r3 < 0.28 && col3H.length > 8) {
    r3 = 0.34;
    const remain = 1 - r3;
    const sum12 = r1 + r2;
    r1 = remain * (r1 / sum12);
    r2 = remain - r1;
  }

  const col1Ratio = Math.round(r1 * 100) / 100;
  const col2Ratio = Math.round(r2 * 100) / 100;
  const col3Ratio = Math.round((1 - col1Ratio - col2Ratio) * 100) / 100;

  return { col1Ratio, col2Ratio, col3Ratio };
}

/**
 * Checks if a nutrient row should be bolded (e.g. GB 28050 mandatory core items)
 */
export function isItemBold(item: NutritionItem, highlightCore = true): boolean {
  if (item.isBold !== undefined) {
    return item.isBold;
  }
  if (!highlightCore) return false;
  if (item.isSubItem) return false;
  const clean = item.name.trim().replace(/^[一—\-·\s]+/, '');
  return ['能量', '蛋白质', '脂肪', '碳水化合物', '钠'].includes(clean);
}

export interface SvgGeometry {
  totalWidth: number;
  totalHeight: number;
  contentX: number;
  contentY: number;
  contentWidth: number;
  titleHeight: number;
  headerHeight: number;
  rowsHeight: number;
  footnoteHeight: number;
  col1W: number;
  col2W: number;
  col3W: number;
  col1X: number;
  col2X: number;
  col3X: number;
  col1Anchor: string;
  col2Anchor: string;
  col3Anchor: string;
}

export function calculateGeometry(items: NutritionItem[], settings: TableSettings): SvgGeometry {
  const {
    width,
    paddingX,
    paddingY,
    titleHeight: rawTitleHeight,
    showTitle,
    headerHeight,
    rowHeight,
    showFootnote,
    footnote,
    col1Ratio,
    col2Ratio,
    col1Align,
    col2Align,
    col3Align,
  } = settings;

  const contentX = paddingX;
  const contentY = paddingY;
  const contentWidth = width - paddingX * 2;

  const actualTitleHeight = showTitle ? rawTitleHeight : 0;
  const rowsHeight = items.length * rowHeight;
  
  // Footnote height estimate: if footnote exists and is enabled
  let footnoteHeight = 0;
  if (showFootnote && footnote.trim()) {
    const lines = Math.ceil(footnote.length / 32);
    footnoteHeight = Math.max(26, lines * 18 + 8);
  }

  const innerContentHeight = actualTitleHeight + headerHeight + rowsHeight + footnoteHeight;
  const totalHeight = paddingY * 2 + innerContentHeight;

  // Exact column width distribution
  const col1W = Math.round(contentWidth * col1Ratio);
  const col2W = Math.round(contentWidth * col2Ratio);
  const col3W = contentWidth - col1W - col2W;

  // Column boundaries
  const col1Left = contentX;
  const col1Right = col1Left + col1W;

  const col2Left = col1Right;
  const col2Right = col2Left + col2W;

  const col3Left = col2Right;
  const col3Right = contentX + contentWidth;

  const col1Offset = settings.col1Offset ?? 8;
  const col2Offset = settings.col2Offset ?? 6;
  const col3Offset = settings.col3Offset ?? 8;

  // Column 1 text coordinate & anchor
  let col1X = col1Left + col1Offset;
  let col1Anchor = 'start';
  if (col1Align === 'center') {
    col1X = col1Left + col1W / 2;
    col1Anchor = 'middle';
  } else if (col1Align === 'right') {
    col1X = col1Right - col1Offset;
    col1Anchor = 'end';
  }

  // Column 2 text coordinate & anchor
  let col2X = col2Right - col2Offset;
  let col2Anchor = 'end';
  if (col2Align === 'center') {
    col2X = col2Left + col2W / 2;
    col2Anchor = 'middle';
  } else if (col2Align === 'left') {
    col2X = col2Left + col2Offset;
    col2Anchor = 'start';
  }

  // Column 3 text coordinate & anchor
  let col3X = col3Right - col3Offset;
  let col3Anchor = 'end';
  if (col3Align === 'center') {
    col3X = col3Left + col3W / 2;
    col3Anchor = 'middle';
  } else if (col3Align === 'left') {
    col3X = col3Left + col3Offset;
    col3Anchor = 'start';
  }

  return {
    totalWidth: width,
    totalHeight,
    contentX,
    contentY,
    contentWidth,
    titleHeight: actualTitleHeight,
    headerHeight,
    rowsHeight,
    footnoteHeight,
    col1W,
    col2W,
    col3W,
    col1X,
    col2X,
    col3X,
    col1Anchor,
    col2Anchor,
    col3Anchor,
  };
}

export function generateNutritionSvg(items: NutritionItem[], settings: TableSettings): string {
  const geo = calculateGeometry(items, settings);
  const {
    showTitle,
    title,
    titlePlacement = 'outside',
    col1Header,
    col2Header,
    col3Header,
    footnote,
    showFootnote,
    fontFamily,
    titleFontSize,
    titleBold,
    headerFontSize,
    headerBold,
    bodyFontSize,
    footnoteFontSize,
    bgColor,
    isTransparentBg,
    textColor,
    headerTextColor,
    headerBgColor,
    titleTextColor,
    titleBgColor,
    borderColor,
    dividerColor,
    outerBorderWidth,
    cornerRadius,
    showOuterBorder,
    showInnerVerticalBorders,
    titleAlign,
    subItemPrefix,
    headerWrap,
  } = settings;

  // 1. Table Top Border Line controls
  const showTopBorder = settings.showTopBorder ?? true;
  const topBorderFullWidth = settings.topBorderFullWidth ?? false;
  const effectiveTopBorderWidth = settings.topBorderWidth ?? settings.headerBorderWidth ?? 1.5;

  // 2. Header Bottom Divider Line controls
  const showHeaderDivider = settings.showHeaderDivider ?? true;
  const headerDividerFullWidth = settings.headerDividerFullWidth ?? false;
  const effectiveHeaderDividerWidth = settings.headerDividerWidth ?? settings.headerBorderWidth ?? 1.2;

  // 3. Inner Row Dividers controls
  const showInnerHorizontalBorders = settings.showInnerHorizontalBorders ?? true;
  const innerHorizontalBorderFullWidth = settings.innerHorizontalBorderFullWidth ?? false;
  const effectiveInnerBorderWidth = settings.innerBorderWidth ?? 0.75;

  // 4. Items Bottom Divider controls
  const showItemsBottomBorder = settings.showItemsBottomBorder ?? true;
  const itemsBottomBorderFullWidth = settings.itemsBottomBorderFullWidth ?? false;
  const effectiveItemsBottomBorderWidth = settings.itemsBottomBorderWidth ?? settings.bottomBorderWidth ?? 1.2;

  // 5. Final Bottom Border controls
  const showBottomBorder = settings.showBottomBorder ?? false;
  const bottomBorderFullWidth = settings.bottomBorderFullWidth ?? false;
  const effectiveBottomBorderWidth = settings.bottomBorderWidth ?? 1.5;

  const width = geo.totalWidth;
  const height = geo.totalHeight;
  const cx = geo.contentX;
  const cw = geo.contentWidth;

  const effectiveDividerColor = dividerColor && dividerColor.trim() ? dividerColor : borderColor;
  const effectiveHeaderTextColor = headerTextColor && headerTextColor.trim() ? headerTextColor : textColor;
  const effectiveTitleTextColor = titleTextColor && titleTextColor.trim() ? titleTextColor : textColor;

  const lines: string[] = [];

  // SVG Header with standard XML & namespaces
  lines.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  lines.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`);
  lines.push(`  <defs>`);
  lines.push(`    <style>`);
  lines.push(`      .nt-text { font-family: ${fontFamily}; fill: ${textColor}; }`);
  lines.push(`      .nt-title { font-size: ${titleFontSize}px; font-weight: ${titleBold ? 'bold' : 'normal'}; fill: ${effectiveTitleTextColor}; }`);
  lines.push(`      .nt-header { font-size: ${headerFontSize}px; font-weight: ${headerBold ? 'bold' : 'normal'}; fill: ${effectiveHeaderTextColor}; }`);
  lines.push(`      .nt-bold-item { font-size: ${bodyFontSize}px; font-weight: bold; }`);
  lines.push(`      .nt-regular-item { font-size: ${bodyFontSize}px; font-weight: normal; }`);
  lines.push(`      .nt-subitem { font-size: ${bodyFontSize}px; font-weight: normal; }`);
  lines.push(`      .nt-footnote { font-size: ${footnoteFontSize}px; font-weight: normal; }`);
  lines.push(`      .nt-line { stroke: ${borderColor}; stroke-linecap: square; }`);
  lines.push(`      .nt-div-line { stroke: ${effectiveDividerColor}; stroke-linecap: square; }`);
  lines.push(`    </style>`);
  lines.push(`  </defs>`);

  // Background rect
  if (!isTransparentBg) {
    lines.push(`  <!-- Background -->`);
    lines.push(`  <rect x="0" y="0" width="${width}" height="${height}" fill="${bgColor}" />`);
  }

  const isTitleOutside = showTitle && Boolean(title.trim()) && titlePlacement === 'outside';
  const isTitleInside = showTitle && Boolean(title.trim()) && titlePlacement === 'inside';
  const actualTitleHeight = (showTitle && Boolean(title.trim())) ? geo.titleHeight : 0;

  // Table bounding box calculation
  const tableX = cx;
  const tableW = cw;
  const tableTopY = isTitleOutside ? (geo.contentY + actualTitleHeight) : geo.contentY;
  const tableInnerHeight = (isTitleInside ? actualTitleHeight : 0) + geo.headerHeight + geo.rowsHeight + (showFootnote && footnote.trim() ? geo.footnoteHeight : 0);

  // Table Outer Frame / Box (Only frames the table itself; if title is outside, title sits outside above the frame)
  if (showOuterBorder && outerBorderWidth > 0) {
    lines.push(`  <!-- Table Outer Border -->`);
    lines.push(`  <rect x="${tableX}" y="${tableTopY}" width="${tableW}" height="${tableInnerHeight}" rx="${cornerRadius}" ry="${cornerRadius}" fill="none" stroke="${borderColor}" stroke-width="${outerBorderWidth}" />`);
  }

  let currentY = geo.contentY;

  // 1. Outside Title (Clean standalone header above table)
  if (isTitleOutside) {
    const titleCenterY = currentY + actualTitleHeight / 2;
    let titleX = cx + cw / 2;
    let titleAnchor = 'middle';
    if (titleAlign === 'left') {
      titleX = cx;
      titleAnchor = 'start';
    } else if (titleAlign === 'right') {
      titleX = cx + cw;
      titleAnchor = 'end';
    }

    lines.push(`  <!-- Table Title (Outside Table) -->`);
    lines.push(`  <text class="nt-text nt-title" x="${titleX}" y="${titleCenterY}" text-anchor="${titleAnchor}" dominant-baseline="central">${escapeXml(title)}</text>`);
    currentY += actualTitleHeight;
  }

  // 2. Inside Title (Title as Top Row of Table)
  if (isTitleInside) {
    const titleCenterY = currentY + actualTitleHeight / 2;
    let titleX = cx + cw / 2;
    let titleAnchor = 'middle';
    if (titleAlign === 'left') {
      titleX = cx + 6;
      titleAnchor = 'start';
    } else if (titleAlign === 'right') {
      titleX = cx + cw - 6;
      titleAnchor = 'end';
    }

    // Optional fill for inside title cell
    if (titleBgColor && titleBgColor.trim()) {
      lines.push(`  <!-- Inside Title Cell Background -->`);
      lines.push(`  <rect x="${cx}" y="${currentY}" width="${cw}" height="${actualTitleHeight}" fill="${titleBgColor}" />`);
    }

    // Top border if outer box is disabled
    if (!showOuterBorder && showTopBorder) {
      const topX1 = topBorderFullWidth ? 0 : cx;
      const topX2 = topBorderFullWidth ? width : cx + cw;
      lines.push(`  <!-- Top Table Border -->`);
      lines.push(`  <line class="nt-line" x1="${topX1}" y1="${currentY}" x2="${topX2}" y2="${currentY}" stroke-width="${effectiveTopBorderWidth}" />`);
    }

    lines.push(`  <!-- Table Title (Inside Table First Row) -->`);
    lines.push(`  <text class="nt-text nt-title" x="${titleX}" y="${titleCenterY}" text-anchor="${titleAnchor}" dominant-baseline="central">${escapeXml(title)}</text>`);
    currentY += actualTitleHeight;

    // Divider separating inside title row and column headers row
    const divX1 = topBorderFullWidth ? 0 : cx;
    const divX2 = topBorderFullWidth ? width : cx + cw;
    lines.push(`  <!-- Inside Title Bottom Divider Line -->`);
    lines.push(`  <line class="nt-line" x1="${divX1}" y1="${currentY}" x2="${divX2}" y2="${currentY}" stroke-width="${effectiveTopBorderWidth}" />`);
  }

  // If title was outside or not shown, and outer border is disabled, render top table border line
  if (!isTitleInside && !showOuterBorder && showTopBorder) {
    const topX1 = topBorderFullWidth ? 0 : cx;
    const topX2 = topBorderFullWidth ? width : cx + cw;
    lines.push(`  <!-- 1. Top Table Border Line -->`);
    lines.push(`  <line class="nt-line" x1="${topX1}" y1="${currentY}" x2="${topX2}" y2="${currentY}" stroke-width="${effectiveTopBorderWidth}" />`);
  }

  // 3. Table Column Headers
  // Header background fill (XLS Style)
  if (headerBgColor && headerBgColor.trim()) {
    lines.push(`  <!-- Header Row Background (XLS Style) -->`);
    lines.push(`  <rect x="${cx}" y="${currentY}" width="${cw}" height="${geo.headerHeight}" fill="${headerBgColor}" />`);
  }

  const headerCenterY = currentY + geo.headerHeight / 2;
  lines.push(`  <!-- Column Headers -->`);
  lines.push(`  <text class="nt-text nt-header" x="${geo.col1X}" y="${headerCenterY}" text-anchor="${geo.col1Anchor}" dominant-baseline="central">${escapeXml(col1Header)}</text>`);
  lines.push(`  <text class="nt-text nt-header" x="${geo.col2X}" y="${headerCenterY}" text-anchor="${geo.col2Anchor}" dominant-baseline="central">${escapeXml(col2Header)}</text>`);

  // Column 3 Header (supports wrapped double-line or standard single line)
  const shouldWrapCol3 = headerWrap && col3Header.includes('/');
  if (shouldWrapCol3) {
    const [line1, line2] = col3Header.split('/').map((s) => s.trim());
    lines.push(`  <text class="nt-text nt-header" x="${geo.col3X}" y="${headerCenterY - 6}" text-anchor="${geo.col3Anchor}" dominant-baseline="central">`);
    lines.push(`    <tspan x="${geo.col3X}">${escapeXml(line1)}</tspan>`);
    lines.push(`    <tspan x="${geo.col3X}" dy="12" font-size="${Math.max(9, headerFontSize - 1.5)}px">/ ${escapeXml(line2)}</tspan>`);
    lines.push(`  </text>`);
  } else {
    lines.push(`  <text class="nt-text nt-header" x="${geo.col3X}" y="${headerCenterY}" text-anchor="${geo.col3Anchor}" dominant-baseline="central">${escapeXml(col3Header)}</text>`);
  }

  currentY += geo.headerHeight;

  // 4. Header Bottom Divider Line (between headers and rows)
  if (showHeaderDivider) {
    const hDivX1 = headerDividerFullWidth ? 0 : cx;
    const hDivX2 = headerDividerFullWidth ? width : cx + cw;
    lines.push(`  <!-- 2. Header Bottom Divider -->`);
    lines.push(`  <line class="nt-line" x1="${hDivX1}" y1="${currentY}" x2="${hDivX2}" y2="${currentY}" stroke-width="${effectiveHeaderDividerWidth}" />`);
  }

  // 3. Nutrient Rows
  items.forEach((item, index) => {
    const rowY = currentY + index * settings.rowHeight;
    const rowCenterY = rowY + settings.rowHeight / 2;

    // Optional row background fill (XLS style)
    if (item.rowBgColor && item.rowBgColor.trim()) {
      lines.push(`  <!-- Row ${index + 1} Background Fill -->`);
      lines.push(`  <rect x="${cx}" y="${rowY}" width="${cw}" height="${settings.rowHeight}" fill="${item.rowBgColor}" />`);
    }

    const bold = isItemBold(item, settings.highlightCoreNutrients ?? true);
    const fontWeightAttr = bold ? 'bold' : 'normal';
    const itemClass = item.isSubItem ? 'nt-subitem' : (bold ? 'nt-bold-item' : 'nt-regular-item');
    const customTextColorStyle = item.textColor && item.textColor.trim() ? ` fill="${item.textColor}"` : '';

    // Sub-item indent text handling
    let displayName = item.name;
    let itemX = geo.col1X;

    if (item.isSubItem) {
      const prefix = subItemPrefix || '一';
      if (!displayName.startsWith(prefix) && !displayName.startsWith('—') && !displayName.startsWith('-')) {
        displayName = `${prefix}${displayName}`;
      }
      if (geo.col1Anchor === 'start') {
        itemX = geo.col1X + 10;
      }
    }

    lines.push(`  <!-- Row ${index + 1}: ${escapeXml(item.name)} (${bold ? 'Bold/Core' : 'Regular'}) -->`);
    lines.push(`  <g id="row-${item.id}">`);
    lines.push(`    <text class="nt-text ${itemClass}" font-weight="${fontWeightAttr}"${customTextColorStyle} x="${itemX}" y="${rowCenterY}" text-anchor="${geo.col1Anchor}" dominant-baseline="central">${escapeXml(displayName)}</text>`);
    lines.push(`    <text class="nt-text ${itemClass}" font-weight="${fontWeightAttr}"${customTextColorStyle} x="${geo.col2X}" y="${rowCenterY}" text-anchor="${geo.col2Anchor}" dominant-baseline="central">${escapeXml(item.value)}</text>`);
    lines.push(`    <text class="nt-text ${itemClass}" font-weight="${fontWeightAttr}"${customTextColorStyle} x="${geo.col3X}" y="${rowCenterY}" text-anchor="${geo.col3Anchor}" dominant-baseline="central">${escapeXml(item.nrv || '-')}</text>`);
    lines.push(`  </g>`);

    // Row dividing line (can be full width or bounded by paddingX)
    if (showInnerHorizontalBorders && index < items.length - 1) {
      const lineY = rowY + settings.rowHeight;
      const lineX1 = innerHorizontalBorderFullWidth ? 0 : cx;
      const lineX2 = innerHorizontalBorderFullWidth ? width : cx + cw;
      lines.push(`  <line class="nt-div-line" x1="${lineX1}" y1="${lineY}" x2="${lineX2}" y2="${lineY}" stroke-width="${effectiveInnerBorderWidth}" stroke-opacity="0.8" />`);
    }
  });

  // Vertical divider lines if enabled
  if (showInnerVerticalBorders) {
    const v1X = cx + geo.col1W;
    const v2X = cx + geo.col1W + geo.col2W;
    const tableTopY = currentY - geo.headerHeight;
    const tableBottomY = currentY + geo.rowsHeight;
    lines.push(`  <!-- Inner Vertical Dividers -->`);
    lines.push(`  <line class="nt-div-line" x1="${v1X}" y1="${tableTopY}" x2="${v1X}" y2="${tableBottomY}" stroke-width="${effectiveInnerBorderWidth}" stroke-opacity="0.6" />`);
    lines.push(`  <line class="nt-div-line" x1="${v2X}" y1="${tableTopY}" x2="${v2X}" y2="${tableBottomY}" stroke-width="${effectiveInnerBorderWidth}" stroke-opacity="0.6" />`);
  }

  currentY += geo.rowsHeight;

  // 4. Items Bottom Divider Line (below last nutrient item)
  if (showItemsBottomBorder) {
    const itmBotX1 = itemsBottomBorderFullWidth ? 0 : cx;
    const itmBotX2 = itemsBottomBorderFullWidth ? width : cx + cw;
    lines.push(`  <!-- 4. Items Bottom Divider Line -->`);
    lines.push(`  <line class="nt-line" x1="${itmBotX1}" y1="${currentY}" x2="${itmBotX2}" y2="${currentY}" stroke-width="${effectiveItemsBottomBorderWidth}" />`);
  }

  // 5. Footnote / Warning Section & Final Bottom Border
  if (showFootnote && footnote.trim()) {
    const fnY = currentY + 14;
    const fnOffsetLeft = settings.col1Offset ?? 8;
    const fnOffsetRight = settings.col3Offset ?? 8;
    let fnX = cx + cw / 2;
    let fnAnchor = 'middle';
    if (settings.footnoteAlign === 'left') {
      fnX = cx + fnOffsetLeft;
      fnAnchor = 'start';
    } else if (settings.footnoteAlign === 'right') {
      fnX = cx + cw - fnOffsetRight;
      fnAnchor = 'end';
    }

    lines.push(`  <!-- Footnote / Warning -->`);
    lines.push(`  <text class="nt-text nt-footnote" x="${fnX}" y="${fnY}" text-anchor="${fnAnchor}" dominant-baseline="central" opacity="0.9">${escapeXml(footnote)}</text>`);
    currentY += geo.footnoteHeight;
  }

  // 5. Final Bottom Line (if enabled)
  if (showBottomBorder) {
    const botX1 = bottomBorderFullWidth ? 0 : cx;
    const botX2 = bottomBorderFullWidth ? width : cx + cw;
    lines.push(`  <!-- 5. Final Bottom Border Line -->`);
    lines.push(`  <line class="nt-line" x1="${botX1}" y1="${currentY}" x2="${botX2}" y2="${currentY}" stroke-width="${effectiveBottomBorderWidth}" />`);
  }

  lines.push(`</svg>`);

  return lines.join('\n');
}

/**
 * Downloads the given SVG string as a .svg file
 */
export function downloadSvgFile(svgContent: string, filename = 'nutrition-facts.svg') {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Renders SVG to a High-DPI PNG and downloads it
 */
export function downloadPngFromSvg(svgContent: string, width: number, height: number, scale = 3, filename = 'nutrition-facts.png') {
  return new Promise<void>((resolve, reject) => {
    const svgBlob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const blobURL = window.URL.createObjectURL(svgBlob);
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        window.URL.revokeObjectURL(blobURL);
        reject(new Error('Canvas 2D context not available'));
        return;
      }

      // High quality smoothing
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.scale(scale, scale);
      ctx.drawImage(image, 0, 0);

      canvas.toBlob((blob) => {
        if (!blob) {
          window.URL.revokeObjectURL(blobURL);
          reject(new Error('Failed to create PNG blob'));
          return;
        }
        const pngUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(pngUrl);
        window.URL.revokeObjectURL(blobURL);
        resolve();
      }, 'image/png');
    };

    image.onerror = (err) => {
      window.URL.revokeObjectURL(blobURL);
      reject(err);
    };

    image.src = blobURL;
  });
}
