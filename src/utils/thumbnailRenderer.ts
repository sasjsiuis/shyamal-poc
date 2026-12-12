import type {
  BrandLogoSlot,
  FontOption,
  LogoBadgeStyle,
  LogoSettings,
  LogoShape,
  ProceduralStyleType,
  RectBox,
  TemplateConfig,
} from '../types/card';

export const THUMBNAIL_STYLE_TYPES = new Set<ProceduralStyleType>([
  'yt-scrim-center-logo',
  'yt-brush-bars',
  'yt-gradient-left-wordmark',
  'yt-dual-framed-gold',
  'yt-three-panel-halftone',
  'yt-crimson-broadcast',
  'yt-maroon-gold-split',
  'yt-top-left-tv-band',
  'yt-two-tone-split-bar',
  'yt-quote-portrait-split',
  'yt-breaking-ribbon',
  'yt-podcast-spotlight',
  'yt-editorial-minimal',
  'yt-sport-clash',
  'yt-tech-neon',
]);

export function isThumbnailStyleType(styleType: ProceduralStyleType): boolean {
  return THUMBNAIL_STYLE_TYPES.has(styleType);
}

function drawRounded(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  box: RectBox,
  zoom = 1,
  panX = 0,
  panY = 0,
  isExport = true,
  deleted = false,
  extraFocusOffsetX = 0,
  extraZoomMul = 1
): void {
  if (deleted || !img || !img.complete || img.naturalWidth === 0) {
    ctx.save();
    const grad = ctx.createLinearGradient(box.x, box.y, box.x + box.width, box.y + box.height);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(box.x, box.y, box.width, box.height);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();

  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;
  const coverScale = Math.max(box.width / imgW, box.height / imgH);
  const clampedPanX = Math.max(-100, Math.min(100, Number.isFinite(panX) ? panX : 0));
  const clampedPanY = Math.max(-100, Math.min(100, Number.isFinite(panY) ? panY : 0));
  const panActiveBoost =
    zoom <= 1.02 && (Math.abs(clampedPanX) > 1 || Math.abs(clampedPanY) > 1) ? 1.12 : 1.0;
  const effectiveScale = coverScale * Math.max(0.5, zoom) * extraZoomMul * panActiveBoost;
  const drawW = imgW * effectiveScale;
  const drawH = imgH * effectiveScale;

  const maxShiftX = Math.max(0, (drawW - box.width) / 2);
  const maxShiftY = Math.max(0, (drawH - box.height) / 2);
  const offsetX = (clampedPanX / 100) * maxShiftX;
  const offsetY = (clampedPanY / 100) * maxShiftY;

  const baseDx = box.x + (box.width - drawW) / 2;
  const baseDy = box.y + (box.height - drawH) / 2;
  const dx = baseDx + offsetX + extraFocusOffsetX * box.width;
  const dy = baseDy + offsetY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = isExport ? 'high' : 'medium';
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function drawHalftoneCornerDots(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  cols: number,
  rows: number,
  step: number,
  maxRadius: number,
  color: string,
  fadeFrom: 'left' | 'right'
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const progress = fadeFrom === 'left' ? 1 - c / cols : c / cols;
      const vertFade = 1 - Math.abs(r / rows - 0.5) * 0.7;
      const rad = maxRadius * Math.max(0, progress * vertFade);
      if (rad < 0.6) continue;
      ctx.beginPath();
      ctx.arc(startX + c * step, startY + r * step, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBroadcastGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  strokeColor: string,
  dotColor?: string
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;
  for (let gx = x; gx <= x + w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y; gy <= y + h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }
  if (dotColor) {
    ctx.fillStyle = dotColor;
    for (let gx = x + step; gx < x + w; gx += step * 2) {
      for (let gy = y + step; gy < y + h; gy += step * 2) {
        ctx.fillRect(gx - 2, gy - 2, 4, 4);
      }
    }
  }
  ctx.restore();
}

function drawRadarRingAccent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseR: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * i * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 1.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFocusRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color = '#ef4444'
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawKickerBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  textColor: string,
  align: 'left' | 'center' | 'right' = 'left'
): void {
  const clean = text.trim();
  if (!clean) return;
  ctx.save();
  ctx.font = `800 24px 'Hind Siliguri', 'Kalpurush', sans-serif`;
  const w = Math.min(460, Math.max(120, ctx.measureText(clean).width + 38));
  const h = 42;
  const rx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.shadowColor = 'rgba(0,0,0,0.38)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = bgColor;
  drawRounded(ctx, rx, y, w, h, 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clean, rx + w / 2, y + h / 2 + 1);
  ctx.restore();
}

/**
 * Draws jagged paint-brush strokes directly behind each headline line for `yt-brush-bars`.
 */
export function drawBrushStrokesBehindHeadline(
  ctx: CanvasRenderingContext2D,
  lineWidths: number[],
  firstLineCenterY: number,
  lineHeight: number,
  anchorX: number,
  align: 'left' | 'center' | 'right',
  renderedFontSize: number,
  accentColor: string,
  canvasWidth: number
): void {
  if (lineWidths.length === 0) return;

  for (let i = 0; i < lineWidths.length; i++) {
    const lineW = Math.max(220, lineWidths[i]);
    const cy = firstLineCenterY + i * lineHeight;
    const padX = Math.max(46, renderedFontSize * 0.72);
    const barW = Math.min(canvasWidth - 48, lineW + padX * 2);
    const barH = Math.max(62, renderedFontSize * 1.24);
    const bx =
      align === 'left'
        ? anchorX - padX * 0.5
        : align === 'right'
          ? anchorX - barW + padX * 0.5
          : anchorX - barW / 2;
    const by = cy - barH / 2 + renderedFontSize * 0.03;

    const fillColor = i === 0 ? '#ffffff' : accentColor || '#8b0000';

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = fillColor;

    // Deterministic distressed brush-stroke silhouette
    const teethL = 7;
    const teethR = 7;
    ctx.beginPath();
    ctx.moveTo(bx + 10, by + 2);
    for (let t = 0; t <= 8; t++) {
      const tx = bx + 10 + ((barW - 20) * t) / 8;
      const jitterY = (t % 2 === 0 ? -3.5 : 2.2) * ((i + t) % 3 === 0 ? 1.3 : 0.7);
      ctx.lineTo(tx, by + jitterY);
    }
    for (let t = 0; t < teethR; t++) {
      const ty = by + (barH * (t + 0.5)) / teethR;
      const extend = (t % 2 === 0 ? 16 : -6) + ((i * 5 + t * 3) % 9);
      ctx.lineTo(bx + barW + extend, ty);
    }
    for (let t = 8; t >= 0; t--) {
      const tx = bx + 10 + ((barW - 20) * t) / 8;
      const jitterY = barH + (t % 2 === 0 ? 3.5 : -2.2) * ((i + t) % 2 === 0 ? 1.2 : 0.8);
      ctx.lineTo(tx, by + jitterY);
    }
    for (let t = teethL - 1; t >= 0; t--) {
      const ty = by + (barH * (t + 0.5)) / teethL;
      const extend = (t % 2 === 0 ? -15 : 5) - ((i * 3 + t * 5) % 8);
      ctx.lineTo(bx + extend, ty);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export interface ThumbnailChromeOptions {
  dateTextOverride?: string;
  hideDate?: boolean;
  hideFooter?: boolean;
  hideDefaultBrand?: boolean;
  hasCustomLogo?: boolean;
  skipPhotoDraw?: boolean;
  photoDeleted?: boolean;
  secondaryPhotoImg?: HTMLImageElement | null;
  font?: FontOption;
}

export function renderThumbnailChrome(
  ctx: CanvasRenderingContext2D,
  template: TemplateConfig,
  photoImg: HTMLImageElement | null,
  zoom: number,
  panX: number,
  panY: number,
  isExport: boolean,
  opts?: ThumbnailChromeOptions
): BrandLogoSlot {
  const W = template.canvasWidth;
  const H = template.canvasHeight;
  const pal = template.palette || {
    bgPrimary: '#0f172a',
    bgSecondary: '#1e293b',
    accent: '#ef4444',
    footerBg: '#090d16',
    footerText: '#ffffff',
    badgeBg: '#dc2626',
    badgeText: '#ffffff',
    borderColor: '#facc15',
  };
  const pBox = template.photoBox;
  const skipPhoto = Boolean(opts?.skipPhotoDraw);
  const deleted = Boolean(opts?.photoDeleted);
  const secImg = opts?.secondaryPhotoImg || photoImg;
  const usingFallbackSecondary = !opts?.secondaryPhotoImg;
  const kicker = opts?.hideDate ? '' : template.kickerText?.trim() || '';
  const showFooterBar = !opts?.hideFooter;
  const website = template.websiteUrl?.trim() || '';

  const baseBg = ctx.createLinearGradient(0, 0, W, H);
  baseBg.addColorStop(0, pal.bgPrimary);
  baseBg.addColorStop(1, pal.bgSecondary);
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, W, H);

  // 1. Center-logo dark bottom scrim (Ref #0: youtube_thumbnail_39cd9a1d.png)
  if (template.styleType === 'yt-scrim-center-logo') {
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, pBox, zoom, panX, panY, isExport, deleted);
    }
    const scrim = ctx.createLinearGradient(0, H * 0.38, 0, H);
    scrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    scrim.addColorStop(0.28, 'rgba(0, 0, 0, 0.56)');
    scrim.addColorStop(0.55, 'rgba(0, 0, 0, 0.90)');
    scrim.addColorStop(1, 'rgba(0, 0, 0, 0.98)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, H * 0.34, W, H * 0.66);

    // Subtle crisp white horizontal rule below center circular logo slot
    if (!opts?.hideDefaultBrand || opts?.hasCustomLogo) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W / 2 - 58, 494, 116, 6);
    }
    if (kicker) {
      drawKickerBadge(ctx, kicker, 36, 30, pal.badgeBg, pal.badgeText, 'left');
    }
    return {
      x: W / 2 - 54,
      y: 382,
      maxWidth: 108,
      maxHeight: 102,
      align: 'center',
      surfaceIsDark: true,
      pillRadius: 54,
      padX: 8,
      padY: 8,
    };
  }

  // 2. Jagged brush-stroke headline bars (Ref #1: maxresdefault__1__fe2ba85f.jpg)
  if (template.styleType === 'yt-brush-bars') {
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, pBox, zoom, panX, panY, isExport, deleted);
    }
    const scrim = ctx.createLinearGradient(0, H * 0.48, 0, H);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, H * 0.48, W, H * 0.52);

    if (kicker) {
      drawKickerBadge(ctx, kicker, 38, 32, pal.badgeBg, pal.badgeText, 'left');
    }
    return {
      x: W - 156,
      y: 26,
      maxWidth: 122,
      maxHeight: 104,
      align: 'right',
      surfaceIsDark: true,
      pillRadius: 52,
      padX: 10,
      padY: 10,
    };
  }

  // 3. Editorial dark gradient + left wordmark + hairline (Ref #2: maxresdefault__2__43aae722.jpg)
  if (template.styleType === 'yt-gradient-left-wordmark') {
    if (!skipPhoto) {
      if (opts?.secondaryPhotoImg) {
        drawCoverPhoto(ctx, photoImg, { x: 0, y: 0, width: 690, height: 500 }, zoom, panX, panY, isExport, deleted);
        drawCoverPhoto(ctx, secImg, { x: 610, y: 0, width: 670, height: 540 }, zoom, panX, panY, isExport, deleted);
        // Smooth center seam dissolve
        const seamFade = ctx.createLinearGradient(570, 0, 740, 0);
        seamFade.addColorStop(0, 'rgba(15, 8, 12, 0)');
        seamFade.addColorStop(0.5, 'rgba(15, 8, 12, 0.58)');
        seamFade.addColorStop(1, 'rgba(15, 8, 12, 0)');
        ctx.fillStyle = seamFade;
        ctx.fillRect(570, 0, 170, 520);
      } else {
        drawCoverPhoto(ctx, photoImg, pBox, zoom, panX, panY, isExport, deleted);
      }
    }

    const vScrim = ctx.createLinearGradient(0, H * 0.25, 0, H);
    vScrim.addColorStop(0, 'rgba(18, 6, 10, 0)');
    vScrim.addColorStop(0.36, 'rgba(26, 6, 12, 0.72)');
    vScrim.addColorStop(0.65, pal.bgPrimary);
    vScrim.addColorStop(1, pal.bgSecondary);
    ctx.fillStyle = vScrim;
    ctx.fillRect(0, H * 0.25, W, H * 0.75);

    const hScrim = ctx.createLinearGradient(0, H * 0.36, W, H * 0.36);
    hScrim.addColorStop(0, 'rgba(10, 4, 8, 0.88)');
    hScrim.addColorStop(0.55, 'rgba(38, 6, 16, 0.42)');
    hScrim.addColorStop(1, 'rgba(10, 4, 8, 0.10)');
    ctx.fillStyle = hScrim;
    ctx.fillRect(0, H * 0.36, W, H * 0.64);

    // Subtle crisp horizontal hairline under wordmark
    const lineGrad = ctx.createLinearGradient(96, 464, 700, 464);
    lineGrad.addColorStop(0, 'rgba(255,255,255,0.88)');
    lineGrad.addColorStop(0.75, 'rgba(255,255,255,0.35)');
    lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lineGrad;
    ctx.fillRect(96, 462, 580, 2);

    if (kicker) {
      drawKickerBadge(ctx, kicker, 96, 36, pal.badgeBg, pal.badgeText, 'left');
    }
    return {
      x: 96,
      y: 382,
      maxWidth: 320,
      maxHeight: 68,
      align: 'left',
      surfaceIsDark: true,
      pillRadius: 10,
      padX: 12,
      padY: 8,
    };
  }

  // 4. Dual Framed Gold + Teal Halftone Bottom (Ref #3: maxresdefault__3__f3b53add.jpg)
  if (template.styleType === 'yt-dual-framed-gold') {
    const splitX = 824;
    const panelH = 476;
    if (!skipPhoto) {
      drawCoverPhoto(
        ctx,
        photoImg,
        { x: 0, y: 0, width: splitX, height: panelH },
        zoom,
        panX,
        panY,
        isExport,
        deleted
      );
      drawCoverPhoto(
        ctx,
        secImg,
        { x: splitX + 10, y: 0, width: W - splitX - 10, height: panelH },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        usingFallbackSecondary ? -0.14 : 0,
        usingFallbackSecondary ? 1.18 : 1
      );
    }

    // Gold border framing around photo zone
    ctx.strokeStyle = pal.borderColor || '#eab308';
    ctx.lineWidth = 8;
    ctx.strokeRect(330, 4, splitX - 330, panelH);
    ctx.fillStyle = pal.borderColor || '#eab308';
    ctx.fillRect(0, panelH, W, 10);
    ctx.fillRect(splitX, 0, 10, panelH);

    // Lower halftone dark teal panel
    if (showFooterBar) {
      const botGrad = ctx.createLinearGradient(0, panelH + 10, 0, H);
      botGrad.addColorStop(0, '#020617');
      botGrad.addColorStop(0.55, pal.bgPrimary);
      botGrad.addColorStop(1, pal.bgSecondary);
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, panelH + 10, W, H - panelH - 10);

      drawHalftoneCornerDots(ctx, 22, panelH + 34, 20, 12, 16, 4.5, pal.accent || '#14b8a6', 'left');
      drawHalftoneCornerDots(ctx, W - 340, panelH + 34, 20, 12, 16, 4.5, pal.accent || '#14b8a6', 'right');
    }

    if (kicker) {
      drawKickerBadge(ctx, kicker, 28, 24, pal.badgeBg, pal.badgeText, 'left');
    }

    return {
      x: W - 126,
      y: 16,
      maxWidth: 102,
      maxHeight: 96,
      align: 'right',
      surfaceIsDark: false,
      pillRadius: 48,
      padX: 10,
      padY: 10,
    };
  }

  // 5. Three-panel Triptych + Deep Navy Halftone (Ref #4: maxresdefault__4__f1be7724.jpg)
  if (template.styleType === 'yt-three-panel-halftone') {
    const panelH = 486;
    const x1 = 424;
    const x2 = 886;
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, { x: 0, y: 0, width: x1, height: panelH }, zoom, panX, panY, isExport, deleted);
      drawCoverPhoto(
        ctx,
        secImg,
        { x: x1, y: 0, width: x2 - x1, height: panelH },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        usingFallbackSecondary ? 0.12 : 0,
        usingFallbackSecondary ? 1.15 : 1
      );
      drawCoverPhoto(
        ctx,
        photoImg,
        { x: x2 + 8, y: 0, width: W - x2 - 8, height: panelH },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        -0.14,
        1.22
      );
    }

    // Yellow vertical separator between panel 2 & 3 + horizontal accent beam
    ctx.fillStyle = pal.borderColor || '#facc15';
    ctx.fillRect(x2, 0, 8, panelH);

    // Optional red focus ring on right panel
    drawFocusRing(ctx, 1054, 194, 124, pal.accent || '#ef4444');

    const botGrad = ctx.createLinearGradient(0, panelH, 0, H);
    botGrad.addColorStop(0, pal.bgPrimary);
    botGrad.addColorStop(1, pal.bgSecondary);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, panelH, W, H - panelH);

    // Glowing yellow horizontal seam accent
    const beam = ctx.createLinearGradient(280, panelH, W - 280, panelH);
    beam.addColorStop(0, 'rgba(250, 204, 21, 0)');
    beam.addColorStop(0.5, pal.borderColor || '#facc15');
    beam.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(280, panelH - 3, W - 560, 6);

    drawHalftoneCornerDots(ctx, 20, panelH + 22, 16, 12, 16, 4.2, 'rgba(96, 165, 250, 0.36)', 'left');
    drawHalftoneCornerDots(ctx, W - 280, panelH + 22, 16, 12, 16, 4.2, 'rgba(96, 165, 250, 0.36)', 'right');

    if (kicker) {
      drawKickerBadge(ctx, kicker, 26, panelH - 58, pal.badgeBg, pal.badgeText, 'left');
    }

    return {
      x: 24,
      y: 22,
      maxWidth: 108,
      maxHeight: 110,
      align: 'left',
      surfaceIsDark: true,
      pillRadius: 10,
      padX: 8,
      padY: 8,
    };
  }

  // 6. Crimson Broadcast + Diagonal Sides + Dual Focus Circles (Ref #5: maxresdefault__5__8d027f0a.jpg)
  if (template.styleType === 'yt-crimson-broadcast') {
    const panelH = 462;
    const splitX = 462;
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, { x: 0, y: 0, width: splitX, height: panelH }, zoom, panX, panY, isExport, deleted);
      drawCoverPhoto(
        ctx,
        secImg,
        { x: splitX + 5, y: 0, width: W - splitX - 5, height: panelH },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        usingFallbackSecondary ? -0.1 : 0,
        usingFallbackSecondary ? 1.12 : 1
      );
    }

    // Crisp white divider between photos
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(splitX - 2, 0, 5, panelH);

    // Dual focus rings
    drawFocusRing(ctx, 280, 232, 92, '#dc2626');
    drawFocusRing(ctx, 880, 198, 96, '#dc2626');

    // Bright white-mist top-right corner fade so logo/wordmark pops cleanly
    const cornerMist = ctx.createRadialGradient(W - 140, 62, 40, W - 140, 62, 340);
    cornerMist.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    cornerMist.addColorStop(0.55, 'rgba(255, 255, 255, 0.65)');
    cornerMist.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cornerMist;
    ctx.fillRect(W - 480, 0, 480, 210);

    // Lower deep crimson angled band
    const botGrad = ctx.createLinearGradient(0, panelH, 0, H);
    botGrad.addColorStop(0, pal.bgPrimary);
    botGrad.addColorStop(1, pal.bgSecondary);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, panelH, W, H - panelH);

    // Left & right bright crimson diagonal edge strips with dot matrix
    ctx.fillStyle = pal.accent || '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, panelH);
    ctx.lineTo(74, panelH);
    ctx.lineTo(132, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W - 74, panelH);
    ctx.lineTo(W, panelH);
    ctx.lineTo(W, H);
    ctx.lineTo(W - 132, H);
    ctx.closePath();
    ctx.fill();

    // Dotted pixel strip on top edges
    drawHalftoneCornerDots(ctx, 8, 28, 3, 22, 16, 3.8, 'rgba(255,255,255,0.45)', 'left');
    drawHalftoneCornerDots(ctx, W - 48, 28, 3, 22, 16, 3.8, 'rgba(255,255,255,0.45)', 'right');

    if (kicker) {
      drawKickerBadge(ctx, kicker, 48, 26, pal.badgeBg, pal.badgeText, 'left');
    }

    return {
      x: W - 360,
      y: 20,
      maxWidth: 320,
      maxHeight: 82,
      align: 'right',
      surfaceIsDark: false,
      pillRadius: 12,
      padX: 12,
      padY: 8,
    };
  }

  // 7. Maroon & Gold 2-panel split + center dot + grid background (Ref #6: maxresdefault__6__5630a15b.jpg)
  if (template.styleType === 'yt-maroon-gold-split') {
    const panelH = 468;
    const splitX = 634;
    // Left/right red outer rails
    ctx.fillStyle = pal.accent || '#991b1b';
    ctx.fillRect(0, 0, 48, panelH);
    ctx.fillRect(W - 48, 0, 48, panelH);

    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, { x: 48, y: 0, width: splitX - 48, height: panelH }, zoom, panX, panY, isExport, deleted);
      drawCoverPhoto(
        ctx,
        secImg,
        { x: splitX + 5, y: 0, width: W - 48 - splitX - 5, height: panelH },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        usingFallbackSecondary ? -0.14 : 0,
        usingFallbackSecondary ? 1.15 : 1
      );
    }

    // Gold vertical & horizontal divider + center pivot dot
    ctx.fillStyle = pal.borderColor || '#f59e0b';
    ctx.fillRect(splitX - 2, 0, 5, panelH);
    ctx.fillRect(0, panelH, W, 6);

    const botGrad = ctx.createLinearGradient(0, panelH + 6, 0, H);
    botGrad.addColorStop(0, pal.bgPrimary);
    botGrad.addColorStop(1, pal.bgSecondary);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, panelH + 6, W, H - panelH - 6);

    drawBroadcastGrid(ctx, 0, panelH + 6, W, H - panelH - 6, 42, 'rgba(255,255,255,0.04)');
    drawRadarRingAccent(ctx, 320, H - 10, 125, 'rgba(255, 255, 255, 0.05)');
    drawRadarRingAccent(ctx, W - 260, H - 20, 110, 'rgba(255, 255, 255, 0.04)');

    // Centered gold dot on seam
    ctx.fillStyle = pal.borderColor || '#f59e0b';
    ctx.beginPath();
    ctx.arc(splitX, panelH + 3, 12, 0, Math.PI * 2);
    ctx.fill();

    if (kicker) {
      drawKickerBadge(ctx, kicker, 64, 24, pal.badgeBg, pal.badgeText, 'left');
    }

    return {
      x: W - 154,
      y: 26,
      maxWidth: 108,
      maxHeight: 108,
      align: 'right',
      surfaceIsDark: true,
      pillRadius: 54,
      padX: 10,
      padY: 10,
    };
  }

  // 8. Top-Left TV Frame + Deep Crimson Subheader Split (Ref #8: maxresdefault__8__2d881609.jpg & Ref #7)
  if (template.styleType === 'yt-top-left-tv-band') {
    const framePad = 14;
    const panelH = 466;
    const splitX = 648;
    ctx.fillStyle = pal.borderColor || '#991b1b';
    ctx.fillRect(0, 0, W, H);

    if (!skipPhoto) {
      drawCoverPhoto(
        ctx,
        photoImg,
        { x: framePad, y: framePad, width: splitX - framePad, height: panelH - framePad },
        zoom,
        panX,
        panY,
        isExport,
        deleted
      );
      drawCoverPhoto(
        ctx,
        secImg,
        { x: splitX + 4, y: framePad, width: W - framePad - splitX - 4, height: panelH - framePad },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        usingFallbackSecondary ? -0.14 : 0,
        usingFallbackSecondary ? 1.14 : 1
      );
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(splitX, framePad, 4, panelH - framePad);

    const botGrad = ctx.createLinearGradient(framePad, panelH, framePad, H - framePad);
    botGrad.addColorStop(0, pal.bgPrimary);
    botGrad.addColorStop(1, pal.bgSecondary);
    ctx.fillStyle = botGrad;
    ctx.fillRect(framePad, panelH, W - framePad * 2, H - panelH - framePad);

    // Subtle radar globe line pattern in footer
    drawRadarRingAccent(ctx, 180, H - 80, 140, 'rgba(255,255,255,0.05)');
    drawRadarRingAccent(ctx, W - 180, H - 60, 140, 'rgba(255,255,255,0.05)');

    // Thin white glowing horizontal beam above main headline line
    const lineGrad = ctx.createLinearGradient(120, 560, W - 120, 560);
    lineGrad.addColorStop(0, 'rgba(255,255,255,0)');
    lineGrad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
    lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lineGrad;
    ctx.fillRect(120, 558, W - 240, 2);

    if (kicker) {
      drawKickerBadge(ctx, kicker, W - 36, 28, pal.badgeBg, pal.badgeText, 'right');
    }

    return {
      x: 28,
      y: 24,
      maxWidth: 118,
      maxHeight: 82,
      align: 'left',
      surfaceIsDark: false,
      pillRadius: 8,
      padX: 10,
      padY: 8,
    };
  }

  // 9. Floating Seam Logo + Bright Red Divider + Navy-to-Crimson Footer (Ref #9: maxresdefault__9__a5e0432e.jpg)
  if (template.styleType === 'yt-two-tone-split-bar') {
    const seamY = 556;
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, { x: 0, y: 0, width: W, height: seamY }, zoom, panX, panY, isExport, deleted);
    }

    // Bright red crisp horizontal seam bar
    ctx.fillStyle = pal.accent || '#ef4444';
    ctx.fillRect(0, seamY - 5, W, 8);

    // Navy -> Crimson gradient bottom band
    const barGrad = ctx.createLinearGradient(0, seamY, W, seamY);
    barGrad.addColorStop(0, pal.bgPrimary);
    barGrad.addColorStop(0.52, pal.bgSecondary);
    barGrad.addColorStop(1, pal.footerBg || '#6b0000');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, seamY + 3, W, H - seamY - 3);

    if (kicker) {
      drawKickerBadge(ctx, kicker, W - 40, 32, pal.badgeBg, pal.badgeText, 'right');
    }

    return {
      x: 160,
      y: seamY - 52,
      maxWidth: 266,
      maxHeight: 54,
      align: 'left',
      surfaceIsDark: true,
      pillRadius: 6,
      padX: 8,
      padY: 6,
    };
  }

  // 10. Quote Portrait Split + Teal Gradient + Corner Badge (Ref #10: maxresdefault_7e890a07.jpg)
  if (template.styleType === 'yt-quote-portrait-split') {
    const bgSplitX = 430;
    if (!skipPhoto) {
      drawCoverPhoto(
        ctx,
        photoImg,
        { x: 0, y: 0, width: W, height: H },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        0.16
      );
    }

    // Left dark slate-teal -> ember radial/linear wash
    const leftGrad = ctx.createLinearGradient(0, 0, W * 0.72, 0);
    leftGrad.addColorStop(0, pal.bgPrimary);
    leftGrad.addColorStop(0.42, pal.bgSecondary);
    leftGrad.addColorStop(0.68, 'rgba(30, 41, 43, 0.76)');
    leftGrad.addColorStop(1, 'rgba(30, 41, 43, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, W * 0.76, H);

    // Top teal trim bar
    ctx.fillStyle = pal.accent || '#22454a';
    ctx.fillRect(0, 0, bgSplitX + 12, 26);

    // Bottom dark teal rail
    ctx.fillStyle = pal.bgPrimary;
    ctx.fillRect(0, H - 20, W, 20);

    // Large crisp white opening quote mark above headline
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 132px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('“', 258, 128);

    // Top-right curved dark quarter-circle logo mount
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W, 0);
    ctx.lineTo(W - 210, 0);
    ctx.arc(W, 0, 210, Math.PI, Math.PI / 2, true);
    ctx.closePath();
    ctx.fillStyle = pal.accent || '#22454a';
    ctx.fill();
    ctx.restore();

    if (website) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = `700 32px 'Hind Siliguri', 'Outfit', sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(website, W - 40, H - 40);
      ctx.restore();
    }

    if (kicker) {
      drawKickerBadge(ctx, kicker, 54, 48, pal.badgeBg, pal.badgeText, 'left');
    }

    return {
      x: W - 134,
      y: 36,
      maxWidth: 88,
      maxHeight: 88,
      align: 'right',
      surfaceIsDark: true,
      pillRadius: 44,
      padX: 10,
      padY: 10,
    };
  }

  // 11. Breaking Ribbon Live Thumbnail
  if (template.styleType === 'yt-breaking-ribbon') {
    const panelH = 472;
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, { x: 0, y: 0, width: W, height: panelH }, zoom, panX, panY, isExport, deleted);
    }
    // Top subtle vignette
    const topV = ctx.createLinearGradient(0, 0, 0, 140);
    topV.addColorStop(0, 'rgba(0,0,0,0.68)');
    topV.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topV;
    ctx.fillRect(0, 0, W, 140);

    // Live breaking corner badge
    ctx.save();
    ctx.fillStyle = pal.badgeBg || '#ef4444';
    drawRounded(ctx, 38, 32, 236, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(68, 58, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `800 26px 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(kicker || 'ব্রেকিং নিউজ', 92, 59);
    ctx.restore();

    // Accent strip separating photo & dark news ticker bar
    ctx.fillStyle = pal.borderColor || '#facc15';
    ctx.fillRect(0, panelH, W, 10);

    const botGrad = ctx.createLinearGradient(0, panelH + 10, W, H);
    botGrad.addColorStop(0, pal.bgPrimary);
    botGrad.addColorStop(1, pal.bgSecondary);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, panelH + 10, W, H - panelH - 10);

    drawHalftoneCornerDots(ctx, W - 260, panelH + 24, 14, 12, 16, 4, 'rgba(250, 204, 21, 0.28)', 'right');

    return {
      x: W - 250,
      y: 26,
      maxWidth: 214,
      maxHeight: 68,
      align: 'right',
      surfaceIsDark: true,
      pillRadius: 12,
      padX: 12,
      padY: 8,
    };
  }

  // 12. Podcast / Interview Spotlight (2-person or host studio)
  if (template.styleType === 'yt-podcast-spotlight') {
    drawBroadcastGrid(ctx, 0, 0, W, H, 56, 'rgba(255,255,255,0.035)');
    const glow = ctx.createRadialGradient(W * 0.72, H * 0.48, 30, W * 0.72, H * 0.48, 460);
    glow.addColorStop(0, pal.accent || 'rgba(56, 189, 248, 0.34)');
    glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Right rounded portrait card
    const portBox: RectBox = opts?.secondaryPhotoImg
      ? { x: 640, y: 66, width: 290, height: 540 }
      : { x: 680, y: 56, width: 540, height: 608 };
    ctx.save();
    drawRounded(ctx, portBox.x, portBox.y, portBox.width, portBox.height, 26);
    ctx.clip();
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, portBox, zoom, panX, panY, isExport, deleted);
    }
    ctx.restore();
    ctx.strokeStyle = pal.borderColor || '#38bdf8';
    ctx.lineWidth = 4;
    drawRounded(ctx, portBox.x, portBox.y, portBox.width, portBox.height, 26);
    ctx.stroke();

    if (opts?.secondaryPhotoImg) {
      const guestBox: RectBox = { x: 950, y: 112, width: 280, height: 494 };
      ctx.save();
      drawRounded(ctx, guestBox.x, guestBox.y, guestBox.width, guestBox.height, 24);
      ctx.clip();
      if (!skipPhoto) {
        drawCoverPhoto(ctx, secImg, guestBox, zoom, panX, panY, isExport, deleted);
      }
      ctx.restore();
      ctx.strokeStyle = pal.accent || '#f59e0b';
      ctx.lineWidth = 4;
      drawRounded(ctx, guestBox.x, guestBox.y, guestBox.width, guestBox.height, 24);
      ctx.stroke();
    }

    if (kicker) {
      drawKickerBadge(ctx, kicker, 68, 128, pal.badgeBg, pal.badgeText, 'left');
    }
    if (website && showFooterBar) {
      ctx.fillStyle = pal.footerText || '#cbd5e1';
      ctx.font = `600 24px 'Hind Siliguri', sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(website, 68, H - 56);
    }

    return {
      x: 68,
      y: 44,
      maxWidth: 236,
      maxHeight: 62,
      align: 'left',
      surfaceIsDark: true,
      pillRadius: 12,
      padX: 12,
      padY: 8,
    };
  }

  // 13. Editorial Minimal Documentary
  if (template.styleType === 'yt-editorial-minimal') {
    if (!skipPhoto) {
      drawCoverPhoto(ctx, photoImg, { x: 0, y: 0, width: W, height: H }, zoom, panX, panY, isExport, deleted);
    }
    const scrim = ctx.createLinearGradient(0, H * 0.22, 0, H);
    scrim.addColorStop(0, 'rgba(9, 9, 11, 0.14)');
    scrim.addColorStop(0.55, 'rgba(9, 9, 11, 0.72)');
    scrim.addColorStop(1, 'rgba(9, 9, 11, 0.96)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    // Subtle inset documentary frame border
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    // Accent bar under logo / above headline
    ctx.fillStyle = pal.accent || '#eab308';
    ctx.fillRect(W / 2 - 70, H - 252, 140, 5);

    if (kicker) {
      drawKickerBadge(ctx, kicker, 52, 48, pal.badgeBg, pal.badgeText, 'left');
    }

    return {
      x: W - 268,
      y: 44,
      maxWidth: 214,
      maxHeight: 64,
      align: 'right',
      surfaceIsDark: true,
      pillRadius: 12,
      padX: 12,
      padY: 8,
    };
  }

  // 14. Sports Clash Split (Cricket/Football VS)
  if (template.styleType === 'yt-sport-clash') {
    const panelH = 490;
    const midX = W / 2;
    if (!skipPhoto) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(midX + 34, 0);
      ctx.lineTo(midX - 34, panelH);
      ctx.lineTo(0, panelH);
      ctx.closePath();
      ctx.clip();
      drawCoverPhoto(ctx, photoImg, { x: 0, y: 0, width: midX + 36, height: panelH }, zoom, panX, panY, isExport, deleted);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(midX + 34, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, panelH);
      ctx.lineTo(midX - 34, panelH);
      ctx.closePath();
      ctx.clip();
      drawCoverPhoto(
        ctx,
        secImg,
        { x: midX - 36, y: 0, width: midX + 36, height: panelH },
        zoom,
        panX,
        panY,
        isExport,
        deleted,
        usingFallbackSecondary ? -0.15 : 0,
        usingFallbackSecondary ? 1.18 : 1
      );
      ctx.restore();
    }

    // Diagonal slash accent
    ctx.strokeStyle = pal.borderColor || '#facc15';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(midX + 34, 0);
    ctx.lineTo(midX - 34, panelH);
    ctx.stroke();

    // Dark athletic footer band
    const botGrad = ctx.createLinearGradient(0, panelH, W, H);
    botGrad.addColorStop(0, pal.bgPrimary);
    botGrad.addColorStop(1, pal.bgSecondary);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, panelH, W, H - panelH);

    ctx.fillStyle = pal.accent || '#10b981';
    ctx.fillRect(0, panelH, W, 8);

    if (kicker) {
      drawKickerBadge(ctx, kicker, 34, 26, pal.badgeBg, pal.badgeText, 'left');
    }

    return {
      x: W - 246,
      y: 22,
      maxWidth: 214,
      maxHeight: 68,
      align: 'right',
      surfaceIsDark: true,
      pillRadius: 12,
      padX: 12,
      padY: 8,
    };
  }

  // 15. Tech & AI Neon Grid Thumbnail
  drawBroadcastGrid(ctx, 0, 0, W, H, 48, 'rgba(34, 211, 238, 0.08)', 'rgba(34, 211, 238, 0.16)');
  const neonGlow = ctx.createRadialGradient(960, 260, 30, 960, 260, 420);
  neonGlow.addColorStop(0, 'rgba(14, 165, 233, 0.36)');
  neonGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = neonGlow;
  ctx.fillRect(0, 0, W, H);

  const techBox: RectBox = { x: 706, y: 66, width: 516, height: 588 };
  ctx.save();
  drawRounded(ctx, techBox.x, techBox.y, techBox.width, techBox.height, 22);
  ctx.clip();
  if (!skipPhoto) {
    drawCoverPhoto(ctx, photoImg, techBox, zoom, panX, panY, isExport, deleted);
  }
  ctx.restore();
  ctx.strokeStyle = pal.accent || '#22d3ee';
  ctx.lineWidth = 4;
  drawRounded(ctx, techBox.x, techBox.y, techBox.width, techBox.height, 22);
  ctx.stroke();

  if (kicker) {
    drawKickerBadge(ctx, kicker, 64, 140, pal.badgeBg, pal.badgeText, 'left');
  }
  if (website && showFooterBar) {
    ctx.fillStyle = pal.footerText || '#94a3b8';
    ctx.font = `600 24px 'Space Grotesk', 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(website, 64, H - 56);
  }

  return {
    x: 64,
    y: 44,
    maxWidth: 230,
    maxHeight: 62,
    align: 'left',
    surfaceIsDark: true,
    pillRadius: 12,
    padX: 12,
    padY: 8,
  };
}

/**
 * Renders an authentic built-in channel logo emblem inside `slot` for YouTube thumbnails
 * when the user hasn't uploaded a custom logo yet (and hideDefaultBrand is false).
 */
export function drawThumbnailDefaultLogo(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  slot: BrandLogoSlot,
  styleType: ProceduralStyleType,
  logoSettings: LogoSettings,
  accentColor?: string
): RectBox {
  const rawLogoScale = logoSettings.scale || 100;
  const normalizedLogoScale = rawLogoScale > 0 && rawLogoScale <= 3 ? rawLogoScale * 100 : rawLogoScale;
  const userScale = Math.max(0.25, Math.min(2.5, normalizedLogoScale / 100));
  const shape: LogoShape = logoSettings.shape ?? 'original';

  let drawW = slot.maxWidth * userScale;
  let drawH = slot.maxHeight * userScale;
  if (shape === 'circle') {
    const circleSize = Math.min(slot.maxWidth, slot.maxHeight * 1.35) * userScale;
    drawW = circleSize;
    drawH = circleSize;
  }

  let anchorCenterX = slot.x + slot.maxWidth / 2;
  if (slot.align === 'left') anchorCenterX = slot.x + drawW / 2;
  else if (slot.align === 'right') anchorCenterX = slot.x + slot.maxWidth - drawW / 2;
  const anchorCenterY = slot.y + slot.maxHeight / 2;

  const logoCenterX = anchorCenterX + (logoSettings.x / 100) * (W * 0.45);
  const logoCenterY = anchorCenterY + (logoSettings.y / 100) * (H * 0.45);
  const lx = logoCenterX - drawW / 2;
  const ly = logoCenterY - drawH / 2;

  const badgeMode: LogoBadgeStyle = logoSettings.badgeStyle ?? 'none';
  const showBadge =
    badgeMode === 'white' ||
    badgeMode === 'frosted' ||
    (badgeMode === 'auto' && slot.surfaceIsDark);

  ctx.save();
  if (showBadge || shape !== 'original') {
    const radius =
      shape === 'circle'
        ? Math.max(drawW, drawH) / 2
        : shape === 'square'
          ? 0
          : shape === 'rounded'
            ? Math.round(Math.min(drawW, drawH) * 0.22)
            : Math.round(Math.min(drawW, drawH) / 2);

    if (showBadge) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.24)';
      ctx.shadowBlur = 10;
      ctx.fillStyle =
        badgeMode === 'frosted'
          ? 'rgba(255,255,255,0.34)'
          : 'rgba(255,255,255,0.96)';
      if (shape === 'circle') {
        ctx.beginPath();
        ctx.arc(logoCenterX, logoCenterY, drawW / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawRounded(ctx, lx, ly, drawW, drawH, radius);
        ctx.fill();
      }
      ctx.restore();
    }
    if (shape !== 'original') {
      if (shape === 'circle') {
        ctx.beginPath();
        ctx.arc(logoCenterX, logoCenterY, drawW / 2, 0, Math.PI * 2);
        ctx.clip();
      } else {
        drawRounded(ctx, lx, ly, drawW, drawH, radius);
        ctx.clip();
      }
    }
  }

  const u = Math.min(drawW / Math.max(1, slot.maxWidth), drawH / Math.max(1, slot.maxHeight));

  if (styleType === 'yt-scrim-center-logo') {
    const r = Math.min(drawW, drawH) * 0.46;
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(36 * u)}px 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('শ্য', logoCenterX, logoCenterY + 2 * u);
  } else if (styleType === 'yt-brush-bars') {
    const r = Math.min(drawW, drawH) * 0.32;
    ctx.fillStyle = accentColor || '#ea391e';
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY + 6 * u, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accentColor || '#ea391e';
    ctx.lineWidth = Math.max(2, 4 * u);
    for (let a = -150; a <= -30; a += 30) {
      const rad = (a * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(logoCenterX + Math.cos(rad) * (r + 5 * u), logoCenterY + 6 * u + Math.sin(rad) * (r + 5 * u));
      ctx.lineTo(logoCenterX + Math.cos(rad) * (r + 17 * u), logoCenterY + 6 * u + Math.sin(rad) * (r + 17 * u));
      ctx.stroke();
    }
  } else if (styleType === 'yt-gradient-left-wordmark') {
    ctx.font = `900 ${Math.round(42 * u)}px 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('শ্যামল', lx, logoCenterY);
    const wFirst = ctx.measureText('শ্যামল ').width;
    ctx.fillStyle = accentColor || '#f97316';
    ctx.fillText('টিভি', lx + wFirst, logoCenterY);
  } else if (styleType === 'yt-dual-framed-gold') {
    // Corner gold bookmark shield + white circle badge
    ctx.fillStyle = '#eab308';
    drawRounded(ctx, lx + 8 * u, ly - 10 * u, drawW - 16 * u, drawH + 4 * u, 8 * u);
    ctx.fill();
    const r = Math.min(drawW, drawH) * 0.38;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f766e';
    ctx.font = `900 ${Math.round(36 * u)}px 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('আ', logoCenterX, logoCenterY + 2 * u);
  } else if (styleType === 'yt-three-panel-halftone') {
    ctx.fillStyle = '#1d4ed8';
    drawRounded(ctx, lx, ly, drawW, drawH, 8 * u);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(52 * u)}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TV 1', logoCenterX, logoCenterY + 2 * u);
  } else if (styleType === 'yt-crimson-broadcast') {
    ctx.fillStyle = '#111827';
    ctx.font = `900 ${Math.round(44 * u)}px 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('নিউজ টিভি', logoCenterX, logoCenterY);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = Math.max(2, 4 * u);
    ctx.beginPath();
    ctx.arc(logoCenterX + 18 * u, logoCenterY, 20 * u, 0, Math.PI * 2);
    ctx.stroke();
  } else if (styleType === 'yt-maroon-gold-split') {
    const r = Math.min(drawW, drawH) * 0.44;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentColor || '#ea580c';
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, r * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(32 * u)}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('24 TV', logoCenterX, logoCenterY + 2 * u);
  } else if (styleType === 'yt-top-left-tv-band') {
    ctx.fillStyle = '#991b1b';
    drawRounded(ctx, lx, ly, drawW, drawH, 8 * u);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(28 * u)}px 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('সংবাদ', logoCenterX, logoCenterY - 12 * u);
    ctx.fillStyle = '#111827';
    ctx.fillRect(lx + 4 * u, logoCenterY + 4 * u, drawW - 8 * u, drawH * 0.34);
    ctx.fillStyle = '#facc15';
    ctx.font = `800 ${Math.round(16 * u)}px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText('NEWS 24', logoCenterX, logoCenterY + 18 * u);
  } else if (styleType === 'yt-two-tone-split-bar') {
    ctx.fillStyle = '#dc2626';
    drawRounded(ctx, lx, ly, drawW, drawH, 6 * u);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(26 * u)}px 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE | টিভি', logoCenterX, logoCenterY + 1 * u);
  } else if (styleType === 'yt-quote-portrait-split') {
    const r = Math.min(drawW, drawH) * 0.48;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = `900 ${Math.round(44 * u)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', logoCenterX, logoCenterY + 2 * u);
  } else {
    // Clean high-contrast pill channel badge for bonus broadcast styles
    ctx.fillStyle = accentColor || '#dc2626';
    drawRounded(ctx, lx, ly, drawW, drawH, 10 * u);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(24 * u)}px 'Hind Siliguri', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('শ্যামল নিউজ', logoCenterX, logoCenterY + 1 * u);
  }

  ctx.restore();
  return { x: lx, y: ly, width: drawW, height: drawH };
}
