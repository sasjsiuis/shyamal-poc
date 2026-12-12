import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, X } from 'lucide-react';

interface NormRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type AspectPreset = 'free' | '16:9' | '1:1' | '4:3' | '4:5';

const ASPECT_OPTIONS: Array<{ id: AspectPreset; label: string; ratio: number | null }> = [
  { id: 'free', label: 'ফ্রি', ratio: null },
  { id: '16:9', label: '১৬:৯', ratio: 16 / 9 },
  { id: '1:1', label: '১:১', ratio: 1 },
  { id: '4:3', label: '৪:৩', ratio: 4 / 3 },
  { id: '4:5', label: '৪:৫', ratio: 4 / 5 },
];

interface InlinePhotoCropperProps {
  photoImg: HTMLImageElement | null;
  defaultAspect?: AspectPreset;
  buttonLabel?: string;
  onApplyCrop: (croppedDataUrl: string) => void;
  compact?: boolean;
}

function buildAspectRect(imgW: number, imgH: number, ratio: number | null): NormRect {
  if (!ratio || imgW <= 0 || imgH <= 0) {
    return { x: 0.04, y: 0.04, w: 0.92, h: 0.92 };
  }
  const imgAspect = imgW / imgH;
  let w = 0.94;
  let h = 0.94;
  if (imgAspect > ratio) {
    h = 0.94;
    w = Math.min(0.94, (h * ratio) / imgAspect);
  } else {
    w = 0.94;
    h = Math.min(0.94, (w * imgAspect) / ratio);
  }
  return {
    x: (1 - w) / 2,
    y: (1 - h) / 2,
    w,
    h,
  };
}

export const InlinePhotoCropper: React.FC<InlinePhotoCropperProps> = ({
  photoImg,
  defaultAspect = 'free',
  buttonLabel = 'ছবি ক্রপ করুন',
  onApplyCrop,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [aspect, setAspect] = useState<AspectPreset>(defaultAspect);
  const [cropRect, setCropRect] = useState<NormRect>({ x: 0, y: 0, w: 1, h: 1 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dragRef = useRef<{
    type: 'none' | 'move' | 'nw' | 'ne' | 'sw' | 'se';
    startX: number;
    startY: number;
    startCrop: NormRect;
  }>({
    type: 'none',
    startX: 0,
    startY: 0,
    startCrop: { x: 0, y: 0, w: 1, h: 1 },
  });

  const hasValidPhoto = Boolean(photoImg && photoImg.complete && photoImg.naturalWidth > 0);

  // Reset crop rect whenever opened or photo changes
  useEffect(() => {
    if (!isOpen || !hasValidPhoto || !photoImg) return;
    const presetObj = ASPECT_OPTIONS.find((o) => o.id === defaultAspect) || ASPECT_OPTIONS[0];
    setAspect(defaultAspect);
    setCropRect(buildAspectRect(photoImg.naturalWidth, photoImg.naturalHeight, presetObj.ratio));
  }, [isOpen, photoImg, hasValidPhoto, defaultAspect]);

  // Draw interactive crop preview
  useEffect(() => {
    if (!isOpen || !hasValidPhoto || !photoImg) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const natW = photoImg.naturalWidth;
    const natH = photoImg.naturalHeight;
    const maxW = compact ? 300 : 320;
    const maxH = compact ? 200 : 230;
    const fit = Math.min(maxW / natW, maxH / natH);
    const dw = Math.max(120, Math.round(natW * fit));
    const dh = Math.max(84, Math.round(natH * fit));

    if (canvas.width !== dw) canvas.width = dw;
    if (canvas.height !== dh) canvas.height = dh;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, dw, dh);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photoImg, 0, 0, dw, dh);

    const cx = cropRect.x * dw;
    const cy = cropRect.y * dh;
    const cw = cropRect.w * dw;
    const ch = cropRect.h * dh;

    // Dim area outside crop box
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
    ctx.beginPath();
    ctx.rect(0, 0, dw, dh);
    ctx.rect(cx, cy, cw, ch);
    ctx.fill('evenodd');
    ctx.restore();

    // Crop box border + rule-of-thirds grid
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + cw / 3, cy);
    ctx.lineTo(cx + cw / 3, cy + ch);
    ctx.moveTo(cx + (cw * 2) / 3, cy);
    ctx.lineTo(cx + (cw * 2) / 3, cy + ch);
    ctx.moveTo(cx, cy + ch / 3);
    ctx.lineTo(cx + cw, cy + ch / 3);
    ctx.moveTo(cx, cy + (ch * 2) / 3);
    ctx.lineTo(cx + cw, cy + (ch * 2) / 3);
    ctx.stroke();

    // Corner L-handles
    const hLen = Math.min(18, Math.max(10, Math.min(cw, ch) * 0.24));
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'square';
    const corners: Array<[number, number, number, number]> = [
      [cx, cy, 1, 1],
      [cx + cw, cy, -1, 1],
      [cx, cy + ch, 1, -1],
      [cx + cw, cy + ch, -1, -1],
    ];
    for (const [hx, hy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(hx + sx * hLen, hy);
      ctx.lineTo(hx, hy);
      ctx.lineTo(hx, hy + sy * hLen);
      ctx.stroke();
    }
    ctx.restore();
  }, [isOpen, hasValidPhoto, photoImg, cropRect, compact]);

  const getNormPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { nx: 0, ny: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
      ny: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const { nx, ny } = getNormPoint(e.clientX, e.clientY);
    const tol = 0.11;
    const { x, y, w, h } = cropRect;

    let type: typeof dragRef.current.type = 'move';
    if (Math.abs(nx - x) < tol && Math.abs(ny - y) < tol) type = 'nw';
    else if (Math.abs(nx - (x + w)) < tol && Math.abs(ny - y) < tol) type = 'ne';
    else if (Math.abs(nx - x) < tol && Math.abs(ny - (y + h)) < tol) type = 'sw';
    else if (Math.abs(nx - (x + w)) < tol && Math.abs(ny - (y + h)) < tol) type = 'se';
    else if (nx >= x && nx <= x + w && ny >= y && ny <= y + h) type = 'move';
    else type = 'move';

    dragRef.current = {
      type,
      startX: nx,
      startY: ny,
      startCrop: { ...cropRect },
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragRef.current;
    if (st.type === 'none' || !photoImg) return;
    e.preventDefault();
    e.stopPropagation();

    const { nx, ny } = getNormPoint(e.clientX, e.clientY);
    const dx = nx - st.startX;
    const dy = ny - st.startY;
    const sc = st.startCrop;
    const minSize = 0.14;

    if (st.type === 'move') {
      const nextX = Math.max(0, Math.min(1 - sc.w, sc.x + dx));
      const nextY = Math.max(0, Math.min(1 - sc.h, sc.y + dy));
      setCropRect({ ...sc, x: nextX, y: nextY });
      return;
    }

    let left = sc.x;
    let top = sc.y;
    let right = sc.x + sc.w;
    let bottom = sc.y + sc.h;

    if (st.type === 'nw') {
      left = Math.max(0, Math.min(right - minSize, sc.x + dx));
      top = Math.max(0, Math.min(bottom - minSize, sc.y + dy));
    } else if (st.type === 'ne') {
      right = Math.min(1, Math.max(left + minSize, sc.x + sc.w + dx));
      top = Math.max(0, Math.min(bottom - minSize, sc.y + dy));
    } else if (st.type === 'sw') {
      left = Math.max(0, Math.min(right - minSize, sc.x + dx));
      bottom = Math.min(1, Math.max(top + minSize, sc.y + sc.h + dy));
    } else if (st.type === 'se') {
      right = Math.min(1, Math.max(left + minSize, sc.x + sc.w + dx));
      bottom = Math.min(1, Math.max(top + minSize, sc.y + sc.h + dy));
    }

    const activeRatio = ASPECT_OPTIONS.find((o) => o.id === aspect)?.ratio ?? null;
    if (activeRatio && photoImg.naturalWidth > 0 && photoImg.naturalHeight > 0) {
      const imgAspect = photoImg.naturalWidth / photoImg.naturalHeight;
      let nextW = right - left;
      let nextH = (nextW * imgAspect) / activeRatio;

      if (st.type === 'nw' || st.type === 'ne') {
        if (bottom - nextH < 0) {
          nextH = bottom;
          nextW = (nextH * activeRatio) / imgAspect;
        }
        top = bottom - nextH;
        if (st.type === 'nw') left = Math.max(0, right - nextW);
        else right = Math.min(1, left + nextW);
      } else {
        if (top + nextH > 1) {
          nextH = 1 - top;
          nextW = (nextH * activeRatio) / imgAspect;
        }
        bottom = top + nextH;
        if (st.type === 'sw') left = Math.max(0, right - nextW);
        else right = Math.min(1, left + nextW);
      }
    }

    const finalW = Math.max(minSize, Math.min(1, right - left));
    const finalH = Math.max(minSize, Math.min(1, bottom - top));
    const finalX = Math.max(0, Math.min(1 - finalW, left));
    const finalY = Math.max(0, Math.min(1 - finalH, top));
    setCropRect({ x: finalX, y: finalY, w: finalW, h: finalH });
  };

  const handlePointerUp = () => {
    dragRef.current.type = 'none';
  };

  const handleSelectAspect = (nextPreset: AspectPreset) => {
    setAspect(nextPreset);
    if (!photoImg) return;
    const ratio = ASPECT_OPTIONS.find((o) => o.id === nextPreset)?.ratio ?? null;
    if (ratio === null) return;
    setCropRect(buildAspectRect(photoImg.naturalWidth, photoImg.naturalHeight, ratio));
  };

  const handleApply = () => {
    if (!photoImg || !photoImg.naturalWidth || !photoImg.naturalHeight) return;
    const natW = photoImg.naturalWidth;
    const natH = photoImg.naturalHeight;

    const sx = Math.max(0, Math.round(cropRect.x * natW));
    const sy = Math.max(0, Math.round(cropRect.y * natH));
    const sw = Math.max(16, Math.min(natW - sx, Math.round(cropRect.w * natW)));
    const sh = Math.max(16, Math.min(natH - sy, Math.round(cropRect.h * natH)));

    // Cap output dimensions at 1920px max side to keep IndexedDB autosave fast & crisp
    const scaleDown = Math.min(1, 1920 / Math.max(sw, sh));
    const outW = Math.max(16, Math.round(sw * scaleDown));
    const outH = Math.max(16, Math.round(sh * scaleDown));

    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d');
    if (!octx) return;

    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(photoImg, sx, sy, sw, sh, 0, 0, outW, outH);

    try {
      const dataUrl = out.toDataURL('image/png');
      onApplyCrop(dataUrl);
      setIsOpen(false);
    } catch {
      // Cross-origin tainted canvas fallback: ignore silently
    }
  };

  if (!hasValidPhoto) return null;

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 font-semibold text-[#4F46E5] transition-colors hover:bg-indigo-100 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/70 ${
          compact ? 'min-h-[44px] rounded-xl text-xs' : 'h-10 text-[13px]'
        }`}
      >
        <Crop className="h-4 w-4" />
        <span>{buttonLabel}</span>
      </button>
    );
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-[#F7F8FA] p-3 dark:border-indigo-800/70 dark:bg-[#0B0F19]">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#0F172A] dark:text-slate-100">
          <Crop className="h-3.5 w-3.5 text-[#4F46E5]" />
          <span>ছবি ক্রপ করুন</span>
        </span>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="ক্রপ বন্ধ করুন"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#64748B] hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-gray-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Aspect ratio presets */}
      <div className="grid grid-cols-5 gap-1">
        {ASPECT_OPTIONS.map((opt) => {
          const active = aspect === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectAspect(opt.id)}
              className={`cursor-pointer rounded-md py-1.5 text-[11px] font-semibold transition-colors ${
                active
                  ? 'bg-[#4F46E5] text-white'
                  : 'border border-[#E5E7EB] bg-white text-[#475569] hover:bg-slate-50 dark:border-[#1F2937] dark:bg-[#111827] dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Inline Interactive Crop Canvas */}
      <div className="flex items-center justify-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-slate-900/95 p-1.5 dark:border-[#1F2937]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block max-h-[230px] max-w-full cursor-move select-none touch-none rounded"
        />
      </div>

      <p className="text-center text-[11px] text-[#64748B] dark:text-slate-400">
        কোণা ধরে ছোট-বড় করুন বা মাঝখান ধরে সরান
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setAspect('free');
            setCropRect({ x: 0, y: 0, w: 1, h: 1 });
          }}
          className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-[#1F2937] dark:bg-[#111827] dark:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>রিসেট</span>
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 text-xs font-semibold text-white hover:bg-[#4338CA]"
        >
          <Check className="h-3.5 w-3.5" />
          <span>ক্রপ সেভ করুন</span>
        </button>
      </div>
    </div>
  );
};
