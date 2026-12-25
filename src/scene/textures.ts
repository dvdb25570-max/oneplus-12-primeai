import * as THREE from 'three';
import type { ColorId } from '../config/specs';

export interface BackGlassTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function configureTexture(tex: THREE.CanvasTexture, isColor: boolean): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-noise helper for marble/silk veins
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

function drawOnePlusLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size * 0.08;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';

  // Iconic square with open top-right corner for the "+"
  const half = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx + half * 0.25, cy - half);
  ctx.lineTo(cx - half, cy - half);
  ctx.lineTo(cx - half, cy + half);
  ctx.lineTo(cx + half, cy + half);
  ctx.lineTo(cx + half, cy - half * 0.25);
  ctx.stroke();

  // Plus mark top-right
  const px = cx + half;
  const py = cy - half;
  const pr = size * 0.22;
  ctx.beginPath();
  ctx.moveTo(px - pr, py);
  ctx.lineTo(px + pr, py);
  ctx.moveTo(px, py - pr);
  ctx.lineTo(px, py + pr);
  ctx.stroke();

  // Digit "1" inside
  ctx.font = `600 ${Math.round(size * 0.62)}px Manrope, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1', cx, cy + size * 0.04);
  ctx.restore();
}

export function createBackGlassTextures(colorId: ColorId): BackGlassTextureSet {
  const w = 1024;
  const h = 2048;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  if (colorId === 'emerald') {
    // Rich Flowy Emerald silk-marble texture inspired by Dart River glacial flow
    const baseGrad = cCtx.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, '#0f3026');
    baseGrad.addColorStop(0.45, '#194a3b');
    baseGrad.addColorStop(0.75, '#0f3227');
    baseGrad.addColorStop(1, '#092019');
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, w, h);

    rCtx.fillStyle = '#404040';
    rCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    // Compute subtle low-res flowing field and upscale smoothly
    const gw = 160;
    const gh = 320;
    const imgC = cCtx.createImageData(gw, gh);
    const imgR = rCtx.createImageData(gw, gh);
    const imgB = bCtx.createImageData(gw, gh);

    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const u = x / gw;
        const v = y / gh;
        const warp = fbm(u * 3.2 + 1.4, v * 2.4 - 0.6);
        const vein = Math.sin((u * 3.8 + v * 5.2 + warp * 2.8) * Math.PI);
        const silk = Math.pow(Math.abs(vein), 0.72);
        const shimmer = fbm(u * 7.5 + warp * 1.6, v * 5.0 - warp * 1.1);

        // Blend dark emerald -> mid jade -> luminous mineral highlight
        const r = Math.round(12 + silk * 24 + shimmer * 16);
        const g = Math.round(42 + silk * 58 + shimmer * 28);
        const b = Math.round(33 + silk * 44 + shimmer * 22);

        const idx = (y * gw + x) * 4;
        imgC.data[idx] = r;
        imgC.data[idx + 1] = g;
        imgC.data[idx + 2] = b;
        imgC.data[idx + 3] = 255;

        const rv = Math.round(52 + (1 - silk) * 42 + shimmer * 18);
        imgR.data[idx] = rv;
        imgR.data[idx + 1] = rv;
        imgR.data[idx + 2] = rv;
        imgR.data[idx + 3] = 255;

        const bv = Math.round(115 + silk * 26);
        imgB.data[idx] = bv;
        imgB.data[idx + 1] = bv;
        imgB.data[idx + 2] = bv;
        imgB.data[idx + 3] = 255;
      }
    }

    const tmp = document.createElement('canvas');
    tmp.width = gw;
    tmp.height = gh;
    const tCtx = tmp.getContext('2d')!;

    tCtx.putImageData(imgC, 0, 0);
    cCtx.imageSmoothingEnabled = true;
    cCtx.drawImage(tmp, 0, 0, w, h);

    // Subtle soft diagonal sheen streaks
    cCtx.save();
    for (let i = 0; i < 10; i++) {
      const x0 = -200 + i * 160;
      const g = cCtx.createLinearGradient(x0, 0, x0 + 260, h);
      g.addColorStop(0, 'rgba(130, 225, 190, 0)');
      g.addColorStop(0.5, i % 2 === 0 ? 'rgba(130, 225, 190, 0.06)' : 'rgba(10, 28, 22, 0.09)');
      g.addColorStop(1, 'rgba(130, 225, 190, 0)');
      cCtx.fillStyle = g;
      cCtx.fillRect(0, 0, w, h);
    }
    cCtx.restore();

    tCtx.putImageData(imgR, 0, 0);
    rCtx.drawImage(tmp, 0, 0, w, h);
    tCtx.putImageData(imgB, 0, 0);
    bCtx.drawImage(tmp, 0, 0, w, h);

    drawOnePlusLogo(cCtx, w * 0.5, h * 0.58, 72, 'rgba(205, 232, 220, 0.72)');
  } else if (colorId === 'black') {
    // Silky Black — deep obsidian frosted matte silk glass
    const baseGrad = cCtx.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, '#14161a');
    baseGrad.addColorStop(0.5, '#1d2025');
    baseGrad.addColorStop(1, '#101215');
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, w, h);

    rCtx.fillStyle = '#707070';
    rCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    // Subtle frosted micro-grain shimmer (Silk glass feel)
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const alpha = Math.random() * 0.055;
      cCtx.fillStyle = Math.random() > 0.45 ? `rgba(210, 218, 228, ${alpha})` : `rgba(8, 10, 12, ${alpha * 1.4})`;
      cCtx.fillRect(x, y, 2, 2);

      const rv = 100 + Math.floor(Math.random() * 36);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, 3, 3);
    }

    drawOnePlusLogo(cCtx, w * 0.5, h * 0.58, 72, 'rgba(175, 182, 190, 0.46)');
  } else {
    // Glacial White — cool porcelain-pearl ceramic silk
    const baseGrad = cCtx.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, '#eaedf1');
    baseGrad.addColorStop(0.5, '#dde2e8');
    baseGrad.addColorStop(1, '#cfd5dd');
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, w, h);

    rCtx.fillStyle = '#4f4f4f';
    rCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      cCtx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.14})`;
      cCtx.fillRect(x, y, 3, 3);
    }

    drawOnePlusLogo(cCtx, w * 0.5, h * 0.58, 72, 'rgba(92, 102, 112, 0.55)');
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(colorCanvas), true),
    roughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), false),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), false)
  };
}

export function createCameraDialTexture(colorId: ColorId): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Base dial color matches camera island color
  const bg = colorId === 'emerald' ? '#122e25' : colorId === 'white' ? '#cfd5dc' : '#15171a';
  const ringStroke = colorId === 'white' ? 'rgba(65,72,80,0.45)' : 'rgba(220,232,226,0.34)';
  const tickColor = colorId === 'white' ? 'rgba(55,62,70,0.48)' : 'rgba(215,228,222,0.4)';
  const textColor = colorId === 'white' ? 'rgba(42,48,56,0.85)' : 'rgba(232,238,236,0.82)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Watch-dial radial sunburst sheen
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, size * 0.49, a, a + (Math.PI * 2) / 180);
    ctx.closePath();
    const light = i % 2 === 0 ? 0.032 : 0.0;
    ctx.fillStyle = colorId === 'white' ? `rgba(255,255,255,${light * 2})` : `rgba(220,245,235,${light})`;
    ctx.fill();
  }

  // Concentric engraved rings (inspired by luxury watch bezels on OnePlus 12)
  ctx.strokeStyle = ringStroke;
  [0.47, 0.445, 0.415].forEach((r, idx) => {
    ctx.lineWidth = idx === 0 ? 4 : 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, size * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Fine radial ticks around outer bezel
  ctx.strokeStyle = tickColor;
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const isMajor = i % 10 === 0;
    const rIn = size * (isMajor ? 0.422 : 0.432);
    const rOut = size * 0.445;
    ctx.lineWidth = isMajor ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // Subtle Hasselblad "H" emblem centered on the dial
  ctx.save();
  ctx.fillStyle = textColor;
  ctx.font = '600 76px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', cx, cy + 4);
  ctx.restore();

  // Subtle technical focal markings around bottom edge
  ctx.save();
  ctx.fillStyle = colorId === 'white' ? 'rgba(55,62,70,0.65)' : 'rgba(220,228,225,0.58)';
  ctx.font = '500 20px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('14–70mm  ·  f/1.6–2.6', cx, cy + size * 0.36);
  ctx.restore();

  return configureTexture(new THREE.CanvasTexture(canvas), true);
}

export function createFrontDisplayTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep OLED ProXDR gradient wallpaper
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#04080a');
  bg.addColorStop(0.35, '#071c19');
  bg.addColorStop(0.68, '#0c2c24');
  bg.addColorStop(1, '#040709');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Sculpted flowing luminous ribbons (matches OnePlus 12 Flowy aesthetic)
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const grad = ctx.createRadialGradient(
      w * (0.3 + i * 0.08),
      h * (0.48 + Math.sin(i * 1.1) * 0.14),
      40,
      w * (0.45 + i * 0.04),
      h * 0.5,
      w * 0.62
    );
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(72, 196, 152, 0.24)' : 'rgba(130, 212, 232, 0.16)');
    grad.addColorStop(0.45, 'rgba(20, 88, 70, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  // Minimalist lockscreen clock
  ctx.fillStyle = 'rgba(242, 248, 245, 0.94)';
  ctx.font = '200 220px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('12:00', w * 0.5, h * 0.28);

  ctx.fillStyle = 'rgba(210, 232, 224, 0.66)';
  ctx.font = '400 34px Inter, sans-serif';
  ctx.fillText('ProXDR LTPO · 120 Гц', w * 0.5, h * 0.335);

  // Subtle bottom indicator line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.roundRect(w * 0.34, h * 0.955, w * 0.32, 8, 4);
  ctx.fill();

  return configureTexture(new THREE.CanvasTexture(canvas), true);
}

export function createMotherboardTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark matte multi-layer PCB substrate
  ctx.fillStyle = '#0c1d18';
  ctx.fillRect(0, 0, w, h);

  // Fine copper/gold trace lines
  ctx.strokeStyle = 'rgba(130, 180, 152, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const y = 30 + i * 24;
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(280 + (i % 7) * 80, y);
    ctx.lineTo(320 + (i % 7) * 80, y + 18);
    ctx.lineTo(w - 20, y + 18);
    ctx.stroke();
  }

  // EMI shields and schematic chip silhouettes
  const drawShield = (x: number, y: number, bw: number, bh: number, label: string, sub?: string) => {
    ctx.fillStyle = '#252a2f';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = '#5d666f';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, bw, bh);
    ctx.fillStyle = '#cfd6dc';
    ctx.font = '600 26px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + bw / 2, y + bh / 2 - (sub ? 12 : -8));
    if (sub) {
      ctx.fillStyle = '#8d9aa6';
      ctx.font = '400 18px JetBrains Mono, monospace';
      ctx.fillText(sub, x + bw / 2, y + bh / 2 + 22);
    }
  };

  drawShield(120, 150, 320, 290, 'SD 8 GEN 3', 'SM8650-AB');
  drawShield(510, 150, 230, 210, 'LPDDR5X', 'RAM');
  drawShield(510, 410, 230, 260, 'UFS 4.0', 'STORAGE');
  drawShield(140, 500, 300, 190, 'PMIC', 'POWER');

  // Gold test pads
  ctx.fillStyle = '#c8a65c';
  for (let i = 0; i < 60; i++) {
    const px = 40 + (i % 12) * 82;
    const py = 820 + Math.floor(i / 12) * 32;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), true);
}

export function createBatteryTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1f24';
  ctx.fillRect(0, 0, w, h);

  // subtle metallic foil grain
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 18, 2);
  }

  // Two-cell dividing seam indicator
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 40);
  ctx.lineTo(w * 0.5, h - 40);
  ctx.stroke();

  ctx.fillStyle = 'rgba(232, 238, 242, 0.85)';
  ctx.font = '600 44px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2700 mAh', w * 0.25, h * 0.48);
  ctx.fillText('2700 mAh', w * 0.75, h * 0.48);

  ctx.fillStyle = 'rgba(160, 176, 170, 0.72)';
  ctx.font = '500 24px JetBrains Mono, monospace';
  ctx.fillText('DUAL-CELL · 5400 mAh', w * 0.5, h * 0.6);
  ctx.fillText('100W SUPERVOOC', w * 0.5, h * 0.65);

  return configureTexture(new THREE.CanvasTexture(canvas), true);
}

export function createWirelessCoilTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Concentric copper inductive windings
  for (let i = 0; i < 14; i++) {
    const r = 110 + i * 9;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(196, 128, 72, 0.92)' : 'rgba(154, 96, 52, 0.85)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), true);
}
