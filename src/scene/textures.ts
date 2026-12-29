import * as THREE from 'three';

export interface RingTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const bandTextureCache = new Map<number, RingTextureSet>();
let cachedStarSprite: THREE.CanvasTexture | null = null;
let cachedManuscriptTexture: THREE.CanvasTexture | null = null;
let cachedEldritchRuneTexture: THREE.CanvasTexture | null = null;

const INSCRIPTIONS = [
  'सूर्यसिद्धान्त • कालचक्र • ब्रह्माण्ड • नक्षत्र • ०° • ३०° • ६०° • ९०° • १२०° • १५०° • १८०° • २१०° • २४०° • २७०° • ३००° • ३३०° • ',
  'गोलयन्त्र • खगोल • मेष • वृषभ • मिथुन • कर्क • सिंह • कन्या • तुला • वृश्चिक • धनु • मकर • कुम्भ • मीन • ३६०° • ',
  'अश्विनी • भरणी • कृत्तिका • रोहिणी • मृगशिरा • आर्द्रा • पुनर्वसु • पुष्य • आश्लेषा • मघा • उत्तरा • हस्त • चित्रा • स्वाती • ',
  '०°  •  ४५°  •  ९०°  •  १३५°  •  १८०°  •  २२५°  •  २७०°  •  ३१५°  •  सूर्यसिद्धान्त  •  ब्रह्माण्ड  •  ',
];

export function createGolayantraBandTexture(ringIndex: number): RingTextureSet {
  const existing = bandTextureCache.get(ringIndex);
  if (existing) return existing;

  const width = 2048;
  const height = 256;

  // Color & Emissive Canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Bump Canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx && bCtx) {
    // Base brushed metallic dark slate/brass substrate
    ctx.fillStyle = '#181410';
    ctx.fillRect(0, 0, width, height);

    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, width, height);

    // Subtle brushed horizontal grain
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * height;
      const alpha = 0.03 + (i % 7) * 0.008;
      ctx.fillStyle = `rgba(255, 220, 150, ${alpha})`;
      ctx.fillRect(0, y, width, 1);
      bCtx.fillStyle = `rgba(255, 255, 255, ${alpha * 1.4})`;
      bCtx.fillRect(0, y, width, 1);
    }

    // Outer double border rails
    const drawRail = (target: CanvasRenderingContext2D, color: string) => {
      target.fillStyle = color;
      target.fillRect(0, 10, width, 5);
      target.fillRect(0, 22, width, 2);
      target.fillRect(0, height - 15, width, 5);
      target.fillRect(0, height - 24, width, 2);
    };
    drawRail(ctx, '#ffe2a6');
    drawRail(bCtx, '#ffffff');

    // Fine vernier degree ruler ticks (0°–360°)
    const totalTicks = 360;
    for (let i = 0; i < totalTicks; i++) {
      const x = (i / totalTicks) * width;
      const isMajor = i % 15 === 0;
      const isMedium = i % 5 === 0;
      const tickLen = isMajor ? 34 : isMedium ? 22 : 11;
      const lineW = isMajor ? 3 : isMedium ? 2 : 1;

      ctx.fillStyle = isMajor ? '#fff4d4' : '#d6a452';
      ctx.fillRect(x, 24, lineW, tickLen);
      ctx.fillRect(x, height - 24 - tickLen, lineW, tickLen);

      bCtx.fillStyle = isMajor ? '#ffffff' : '#b8b8b8';
      bCtx.fillRect(x, 24, lineW, tickLen);
      bCtx.fillRect(x, height - 24 - tickLen, lineW, tickLen);

      // Sri Yantra micro-triangles at every 30°
      if (i % 30 === 0) {
        const cx = x + 28;
        const cy = height / 2;
        const r = 18;
        const drawYantra = (t: CanvasRenderingContext2D, stroke: string) => {
          t.strokeStyle = stroke;
          t.lineWidth = 2;
          t.beginPath();
          t.moveTo(cx, cy - r);
          t.lineTo(cx + r * 0.86, cy + r * 0.5);
          t.lineTo(cx - r * 0.86, cy + r * 0.5);
          t.closePath();
          t.stroke();

          t.beginPath();
          t.moveTo(cx, cy + r);
          t.lineTo(cx + r * 0.86, cy - r * 0.5);
          t.lineTo(cx - r * 0.86, cy - r * 0.5);
          t.closePath();
          t.stroke();
        };
        drawYantra(ctx, '#ffca6b');
        drawYantra(bCtx, '#e5e5e5');
      }
    }

    // Crisp Devanagari astronomical inscriptions along center band
    const text = INSCRIPTIONS[ringIndex % INSCRIPTIONS.length];
    const fontStack = 'bold 54px "Nirmala UI", "Noto Sans Devanagari", "Mangal", "Segoe UI", sans-serif';

    ctx.font = fontStack;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3cf';
    ctx.shadowColor = '#ffaa33';
    ctx.shadowBlur = 10;

    bCtx.font = fontStack;
    bCtx.textBaseline = 'middle';
    bCtx.fillStyle = '#ffffff';

    const repeated = `${text}${text}`;
    ctx.fillText(repeated, 20, height / 2 + 2);
    bCtx.fillText(repeated, 20, height / 2 + 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  const result = { map, bumpMap };
  bandTextureCache.set(ringIndex, result);
  return result;
}

export function createStarSpriteTexture(): THREE.CanvasTexture {
  if (cachedStarSprite) return cachedStarSprite;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.25, 'rgba(255, 248, 230, 0.85)');
    grad.addColorStop(0.55, 'rgba(255, 210, 140, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  cachedStarSprite = texture;
  return texture;
}

export function createManuscriptRuneTexture(): THREE.CanvasTexture {
  if (cachedManuscriptTexture) return cachedManuscriptTexture;

  const width = 512;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#120d08';
    ctx.fillRect(0, 0, width, height);

    // Ornate golden frame
    ctx.strokeStyle = '#ffcb6b';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, width - 40, height - 40);
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, width - 68, height - 68);

    // Central astronomical mandala diagram
    const cx = width / 2;
    const cy = 260;
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 2.5;
    for (const r of [140, 110, 74, 38]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38);
      ctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
      ctx.stroke();
    }

    // Sanskrit & telemetry lines
    const lines = [
      'सूर्यसिद्धान्त • कालचक्र',
      'UEMCOS 2026 · BEST PAPER',
      'SMART MOBILITY GRAPH',
      '────────────────────',
      'नक्षत्र • पञ्चाङ्ग • गणित',
      'VEDIC CHRONOMETRICS',
      'ZENODO / KCWORKS',
      '────────────────────',
      'लङ्का • भूगोल • अक्षांश',
      'GEODETIC INVERSION',
      'VALMIKI RAMAYANA',
      '०° · ३०° · ६०° · ९०°',
    ];

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe5ad';
    lines.forEach((line, idx) => {
      ctx.font =
        idx % 4 === 0
          ? 'bold 28px "Nirmala UI", "Noto Sans Devanagari", sans-serif'
          : '600 20px "Consolas", monospace';
      ctx.fillText(line, cx, 475 + idx * 42);
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  cachedManuscriptTexture = texture;
  return texture;
}

// High-resolution radial Doctor Strange Eldritch / Devanagari rune disc (Red = outer band, Green = inner band)
export function createEldritchMandalaRuneTexture(): THREE.CanvasTexture {
  if (cachedEldritchRuneTexture) return cachedEldritchRuneTexture;

  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    // Outer rune ring (drawn in RED channel so shader can rotate it independently)
    const outerGlyphs = Array.from(
      'ॐसूर्यसिद्धान्त•कालचक्र•ब्रह्माण्ड•नक्षत्र•अश्विनी•रोहिणी•मृगशिरा•पुष्य•हस्त•चित्रा•स्वाती•रेवती•०°३०°६०°९०°'
    );
    const outerR = size * 0.405;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgb(255, 0, 0)';
    ctx.strokeStyle = 'rgb(255, 0, 0)';
    ctx.font = 'bold 34px "Nirmala UI", "Noto Sans Devanagari", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < outerGlyphs.length; i++) {
      const angle = (i / outerGlyphs.length) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, -outerR);
      ctx.fillText(outerGlyphs[i], 0, 0);
      ctx.restore();
    }

    // Fine arcane degree calibration ticks on outer band
    ctx.lineWidth = 2;
    for (let i = 0; i < 144; i++) {
      const angle = (i / 144) * Math.PI * 2;
      const major = i % 6 === 0;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * (size * 0.368), Math.sin(angle) * (size * 0.368));
      ctx.lineTo(
        Math.cos(angle) * (size * (major ? 0.382 : 0.375)),
        Math.sin(angle) * (size * (major ? 0.382 : 0.375))
      );
      ctx.stroke();
    }
    ctx.restore();

    // Inner rune ring (drawn in GREEN channel so shader can counter-rotate it)
    const innerGlyphs = Array.from('ॐ•सूर्य•चन्द्र•मङ्गल•बुध•गुरु•शुक्र•शनि•राहु•केतु•गोलयन्त्र•खगोल•');
    const innerR = size * 0.205;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgb(0, 255, 0)';
    ctx.strokeStyle = 'rgb(0, 255, 0)';
    ctx.font = 'bold 26px "Nirmala UI", "Noto Sans Devanagari", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < innerGlyphs.length; i++) {
      const angle = (i / innerGlyphs.length) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, -innerR);
      ctx.fillText(innerGlyphs[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  cachedEldritchRuneTexture = texture;
  return texture;
}
