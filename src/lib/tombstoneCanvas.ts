import type { CauseCategory, Grave } from '../types/grave';
import { formatPossessive } from './deathDate';
import { mixSeed } from './hash';

const PALETTE = {
  night: '#1B1842',
  nightDeep: '#120F2E',
  nightMid: '#18153B',
  stone: '#C9C5BA',
  stoneHi: '#E2DED3',
  stoneMid: '#B9B4A8',
  stoneLo: '#948F83',
  stoneEdge: '#706B62',
  ink: '#24212B',
  inkSoft: 'rgba(36, 33, 43, 0.72)',
  inkFaint: 'rgba(36, 33, 43, 0.34)',
  marigold: '#FFB000',
  marigoldHi: '#FFD76E',
  marigoldMid: '#F59300',
  marigoldDeep: '#B85A00',
  rani: '#E8317A',
  raniHi: '#FF7FB2',
  moss: '#3F6B4E',
  mossHi: '#5A8D6B',
  mossDeep: '#24412E',
  twine: '#EDE4D0',
} as const;

export interface AnimationFrameState {
  /** 0 = hidden underground, 1 = fully risen onto the mound */
  rise: number;
  /** 0 = date uncarved, 1 = all date characters carved */
  chisel: number;
  /** 0 = not started, (0, 1) = bursting behind stone, 1 = faded out */
  firework: number;
  /** Static radiant firework opacity for the exported PNG poster */
  staticFirework?: boolean;
}

/** Deterministic PRNG seeded from grave hash. */
function makeRng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ensure Grenze Gotisch & Atkinson Hyperlegible are loaded before Canvas paints. */
export async function ensureCanvasFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.allSettled([
      document.fonts.load('700 64px "Grenze Gotisch"'),
      document.fonts.load('800 84px "Grenze Gotisch"'),
      document.fonts.load('400 32px "Atkinson Hyperlegible"'),
      document.fonts.load('700 36px "Atkinson Hyperlegible"'),
      document.fonts.load('italic 400 30px "Atkinson Hyperlegible"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed with fallback fonts if font loading fails offline
  }
}

interface StoneMetrics {
  cx: number;
  topY: number;
  bottomY: number;
  width: number;
  height: number;
  archRadius: number;
  shoulderY: number;
  plinthH: number;
  plinthW: number;
}

function traceHeadstonePath(ctx: CanvasRenderingContext2D, m: StoneMetrics): void {
  const halfW = m.width / 2;
  const left = m.cx - halfW;
  const right = m.cx + halfW;
  const shoulderDrop = m.height * 0.032;
  const inset = m.width * 0.055;
  const archLeft = left + inset;
  const archRight = right - inset;
  const archMid = m.cx;
  const bodyBottom = m.bottomY - m.plinthH;

  ctx.beginPath();
  ctx.moveTo(left, bodyBottom);
  ctx.lineTo(left, m.shoulderY + shoulderDrop);
  ctx.quadraticCurveTo(left, m.shoulderY, left + inset * 0.55, m.shoulderY);
  ctx.lineTo(archLeft, m.shoulderY);
  // Sweeping gothic-touched arch over the top
  ctx.bezierCurveTo(
    archLeft,
    m.topY + (m.shoulderY - m.topY) * 0.24,
    archMid - m.width * 0.22,
    m.topY,
    archMid,
    m.topY,
  );
  ctx.bezierCurveTo(
    archMid + m.width * 0.22,
    m.topY,
    archRight,
    m.topY + (m.shoulderY - m.topY) * 0.24,
    archRight,
    m.shoulderY,
  );
  ctx.lineTo(right - inset * 0.55, m.shoulderY);
  ctx.quadraticCurveTo(right, m.shoulderY, right, m.shoulderY + shoulderDrop);
  ctx.lineTo(right, bodyBottom);
  ctx.closePath();
}

function traceInnerCarvedArch(
  ctx: CanvasRenderingContext2D,
  m: StoneMetrics,
  pad: number,
): void {
  const halfW = m.width / 2 - pad;
  const left = m.cx - halfW;
  const right = m.cx + halfW;
  const inset = m.width * 0.055;
  const archLeft = left + inset * 0.72;
  const archRight = right - inset * 0.72;
  const shoulderY = m.shoulderY + pad * 0.85;
  const topY = m.topY + pad;
  const bottomY = m.bottomY - m.plinthH - pad * 0.9;

  ctx.beginPath();
  ctx.moveTo(left + 4, bottomY);
  ctx.lineTo(left + 4, shoulderY + 4);
  ctx.lineTo(archLeft, shoulderY + 4);
  ctx.bezierCurveTo(
    archLeft,
    topY + (shoulderY - topY) * 0.26,
    m.cx - (halfW * 2) * 0.22,
    topY,
    m.cx,
    topY,
  );
  ctx.bezierCurveTo(
    m.cx + (halfW * 2) * 0.22,
    topY,
    archRight,
    topY + (shoulderY - topY) * 0.26,
    archRight,
    shoulderY + 4,
  );
  ctx.lineTo(right - 4, shoulderY + 4);
  ctx.lineTo(right - 4, bottomY);
  ctx.closePath();
}

/** Generate a cached procedural granite texture canvas for smooth 60fps rises. */
const textureCache = new Map<number, HTMLCanvasElement>();

function getStoneTexture(seed: number, w: number, h: number): HTMLCanvasElement {
  const key = mixSeed(seed, 7) % 100000;
  const cached = textureCache.get(key);
  if (cached && cached.width === Math.round(w) && cached.height === Math.round(h)) {
    return cached;
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(128, Math.round(w));
  canvas.height = Math.max(128, Math.round(h));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rng = makeRng(mixSeed(seed, 19));

  // Base granite gradient (warm moonlight from upper left)
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, PALETTE.stoneHi);
  grad.addColorStop(0.28, PALETTE.stone);
  grad.addColorStop(0.75, PALETTE.stoneMid);
  grad.addColorStop(1, '#A7A296');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft weathered mineral patches
  for (let i = 0; i < 24; i += 1) {
    const px = rng() * canvas.width;
    const py = rng() * canvas.height;
    const r = (0.08 + rng() * 0.16) * canvas.width;
    const blotch = ctx.createRadialGradient(px, py, 0, px, py, r);
    const dark = rng() > 0.45;
    blotch.addColorStop(
      0,
      dark ? 'rgba(84, 79, 72, 0.085)' : 'rgba(255, 250, 238, 0.09)',
    );
    blotch.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = blotch;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral speckle
  const count = Math.min(2600, Math.round((canvas.width * canvas.height) / 110));
  for (let i = 0; i < count; i += 1) {
    const x = rng() * canvas.width;
    const y = rng() * canvas.height;
    const size = 0.7 + rng() * 1.9;
    const tone = rng();
    if (tone < 0.45) {
      ctx.fillStyle = `rgba(36, 33, 43, ${0.04 + rng() * 0.085})`;
    } else if (tone < 0.85) {
      ctx.fillStyle = `rgba(250, 246, 236, ${0.05 + rng() * 0.1})`;
    } else {
      ctx.fillStyle = `rgba(63, 107, 78, ${0.03 + rng() * 0.05})`;
    }
    ctx.fillRect(x, y, size, size);
  }

  // Subtle horizontal chisel striations
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i += 1) {
    const y = rng() * canvas.height;
    ctx.strokeStyle =
      rng() > 0.5 ? 'rgba(36, 33, 43, 0.035)' : 'rgba(255, 255, 245, 0.045)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y + (rng() - 0.5) * 4);
    ctx.stroke();
  }

  if (textureCache.size > 6) {
    const firstKey = textureCache.keys().next().value;
    if (firstKey !== undefined) textureCache.delete(firstKey);
  }
  textureCache.set(key, canvas);
  return canvas;
}

function drawStoneCrack(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  angle: number,
  length: number,
  rng: () => number,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const points: Array<[number, number]> = [[startX, startY]];
  let cx = startX;
  let cy = startY;
  let curAngle = angle;
  const steps = 6;
  const segLen = length / steps;

  for (let i = 0; i < steps; i += 1) {
    curAngle += (rng() - 0.5) * 0.7;
    cx += Math.cos(curAngle) * segLen;
    cy += Math.sin(curAngle) * segLen;
    points.push([cx, cy]);
  }

  // Slight highlight edge for depth
  ctx.strokeStyle = 'rgba(240, 236, 224, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  points.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x + 1, y + 1) : ctx.lineTo(x + 1, y + 1)));
  ctx.stroke();

  // Dark fissure
  ctx.strokeStyle = 'rgba(36, 33, 43, 0.38)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  points.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

function drawMarigoldFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  variant: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  // Soft contact shadow onto the stone
  ctx.fillStyle = 'rgba(28, 22, 34, 0.34)';
  ctx.beginPath();
  ctx.arc(1.5, radius * 0.24, radius * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Outer ruffled petal ring
  const outerPetals = 11;
  ctx.fillStyle = variant > 0.5 ? PALETTE.marigoldMid : '#F89D00';
  for (let i = 0; i < outerPetals; i += 1) {
    const a = (Math.PI * 2 * i) / outerPetals;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * radius * 0.54,
      Math.sin(a) * radius * 0.54,
      radius * 0.44,
      radius * 0.31,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Middle vibrant marigold ring
  const midPetals = 9;
  ctx.fillStyle = PALETTE.marigold;
  for (let i = 0; i < midPetals; i += 1) {
    const a = (Math.PI * 2 * i) / midPetals + 0.2;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * radius * 0.34,
      Math.sin(a) * radius * 0.34,
      radius * 0.32,
      radius * 0.24,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Bright crown petal ring
  const innerPetals = 6;
  ctx.fillStyle = PALETTE.marigoldHi;
  for (let i = 0; i < innerPetals; i += 1) {
    const a = (Math.PI * 2 * i) / innerPetals;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * radius * 0.16,
      Math.sin(a) * radius * 0.16,
      radius * 0.2,
      radius * 0.14,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Deep saffron center tuft
  ctx.fillStyle = PALETTE.marigoldDeep;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.moss;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.45, -length * 0.32, length, 0);
  ctx.quadraticCurveTo(length * 0.45, length * 0.32, 0, 0);
  ctx.fill();

  ctx.strokeStyle = PALETTE.mossHi;
  ctx.lineWidth = Math.max(0.8, length * 0.06);
  ctx.beginPath();
  ctx.moveTo(length * 0.1, 0);
  ctx.lineTo(length * 0.85, 0);
  ctx.stroke();
  ctx.restore();
}

function drawMarigoldGarland(
  ctx: CanvasRenderingContext2D,
  m: StoneMetrics,
  seed: number,
): void {
  const rng = makeRng(mixSeed(seed, 91));
  const halfW = m.width / 2;
  const flowerR = m.width * 0.056;

  // Main catenary drape hugging the upper arch crown so the stone face stays clear
  const startX = m.cx - halfW * 0.89;
  const startY = m.shoulderY - m.height * 0.012;
  const endX = m.cx + halfW * 0.89;
  const endY = m.shoulderY - m.height * 0.012;
  const ctrlY = m.topY + (m.shoulderY - m.topY) * 0.62;

  const sampleDrape = (t: number): [number, number] => {
    // Quadratic bezier dipping gently across the upper crown
    const inv = 1 - t;
    const x = inv * inv * startX + 2 * inv * t * m.cx + t * t * endX;
    const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
    return [x, y];
  };

  // Cotton twine behind flowers
  ctx.save();
  ctx.strokeStyle = PALETTE.twine;
  ctx.lineWidth = Math.max(2, m.width * 0.008);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX - m.width * 0.02, startY + m.height * 0.008);
  ctx.quadraticCurveTo(m.cx, ctrlY, endX + m.width * 0.02, endY + m.height * 0.008);
  ctx.stroke();

  // Side hanging tassels
  const tasselPairs = [
    { x: startX - m.width * 0.015, y: startY + m.height * 0.005, dir: -1 },
    { x: endX + m.width * 0.015, y: endY + m.height * 0.005, dir: 1 },
  ];

  for (const side of tasselPairs) {
    const dropLen = m.height * 0.145;
    ctx.strokeStyle = PALETTE.twine;
    ctx.lineWidth = Math.max(1.8, m.width * 0.007);
    ctx.beginPath();
    ctx.moveTo(side.x, side.y);
    ctx.quadraticCurveTo(
      side.x + side.dir * m.width * 0.04,
      side.y + dropLen * 0.55,
      side.x + side.dir * m.width * 0.02,
      side.y + dropLen,
    );
    ctx.stroke();

    // Little leaf accent near tassel tip
    drawLeaf(ctx, side.x + side.dir * m.width * 0.018, side.y + dropLen * 0.78, flowerR * 1.35, Math.PI * 0.52 + side.dir * 0.35);
    drawLeaf(ctx, side.x + side.dir * m.width * 0.024, side.y + dropLen * 0.78, flowerR * 1.25, Math.PI * 0.48 - side.dir * 0.45);

    const dropCount = 3;
    for (let i = 1; i <= dropCount; i += 1) {
      const tt = i / dropCount;
      const fx = side.x + side.dir * m.width * (0.022 * Math.sin(tt * Math.PI * 0.8));
      const fy = side.y + dropLen * tt * 0.94;
      drawMarigoldFlower(ctx, fx, fy, flowerR * (0.94 - tt * 0.14), rng() * Math.PI, rng());
    }
    // Rani thread tip bud for festive pop
    ctx.fillStyle = PALETTE.rani;
    ctx.beginPath();
    ctx.arc(side.x + side.dir * m.width * 0.016, side.y + dropLen * 1.07, flowerR * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mango leaves tucked beneath the main drape
  const leafCount = 10;
  for (let i = 0; i < leafCount; i += 1) {
    const t = 0.06 + (i / (leafCount - 1)) * 0.88;
    const [lx, ly] = sampleDrape(t);
    const angle = Math.PI * 0.5 + (t - 0.5) * 0.9 + (rng() - 0.5) * 0.35;
    drawLeaf(ctx, lx, ly + flowerR * 0.18, flowerR * 1.55, angle);
  }

  // Main garland blossoms
  const mainCount = 11;
  for (let i = 0; i < mainCount; i += 1) {
    const t = i / (mainCount - 1);
    const [fx, fy] = sampleDrape(t);
    const sizeMod = i === 0 || i === mainCount - 1 ? 0.92 : 0.95 + Math.sin(t * Math.PI) * 0.16;
    drawMarigoldFlower(ctx, fx, fy, flowerR * sizeMod, rng() * Math.PI, rng());
  }

  ctx.restore();
}

function drawStoneMoss(
  ctx: CanvasRenderingContext2D,
  m: StoneMetrics,
  seed: number,
): void {
  const rng = makeRng(mixSeed(seed, 31));
  const halfW = m.width / 2;
  const baseY = m.bottomY - m.plinthH;

  const patches = [
    { x: m.cx - halfW + m.width * 0.07, y: baseY - m.height * 0.01, count: 6 },
    { x: m.cx + halfW - m.width * 0.08, y: baseY - m.height * 0.012, count: 5 },
  ];

  ctx.save();
  for (const patch of patches) {
    for (let i = 0; i < patch.count; i += 1) {
      const ox = (rng() - 0.5) * m.width * 0.15;
      const oy = -rng() * m.height * 0.045;
      const r = m.width * (0.02 + rng() * 0.025);
      ctx.fillStyle =
        rng() > 0.45 ? 'rgba(63, 107, 78, 0.72)' : 'rgba(90, 141, 107, 0.55)';
      ctx.beginPath();
      ctx.arc(patch.x + ox, patch.y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Word-wrap helper keeping words intact and fitting within maxWidth. */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        // Put the remaining text on the last line
        const rest = words.slice(i + 1).join(' ');
        if (rest) current = `${current} ${rest}`;
        break;
      }
    }
  }
  lines.push(current);
  return lines;
}

/** Draws carved text with subtle recessed bevel highlight. */
function fillCarvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string = PALETTE.ink,
  bevelOffset = 1.4,
): void {
  ctx.fillStyle = 'rgba(242, 238, 228, 0.52)';
  ctx.fillText(text, x, y + bevelOffset);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawCarvedOrnament(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
): void {
  ctx.save();
  // Engraved hairline rules flanking a carved diamond
  ctx.strokeStyle = 'rgba(242, 238, 228, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfSpan, y + 1.2);
  ctx.lineTo(cx - 12, y + 1.2);
  ctx.moveTo(cx + 12, y + 1.2);
  ctx.lineTo(cx + halfSpan, y + 1.2);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.inkFaint;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfSpan, y);
  ctx.lineTo(cx - 12, y);
  ctx.moveTo(cx + 12, y);
  ctx.lineTo(cx + halfSpan, y);
  ctx.stroke();

  // Center diamond
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.beginPath();
  ctx.moveTo(cx, y - 5);
  ctx.lineTo(cx + 5, y);
  ctx.lineTo(cx, y + 5);
  ctx.lineTo(cx - 5, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCategoryEmblem(
  ctx: CanvasRenderingContext2D,
  category: CauseCategory,
  cx: number,
  cy: number,
  size: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = PALETTE.inkSoft;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.lineWidth = Math.max(1.6, size * 0.12);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const r = size * 0.5;
  switch (category) {
    case 'gym': {
      // Minimal chiselled barbell
      ctx.beginPath();
      ctx.moveTo(-r * 1.15, 0);
      ctx.lineTo(r * 1.15, 0);
      ctx.stroke();
      ctx.fillRect(-r * 1.05, -r * 0.52, r * 0.28, r * 1.04);
      ctx.fillRect(-r * 0.72, -r * 0.36, r * 0.2, r * 0.72);
      ctx.fillRect(r * 0.77, -r * 0.52, r * 0.28, r * 1.04);
      ctx.fillRect(r * 0.52, -r * 0.36, r * 0.2, r * 0.72);
      break;
    }
    case 'code': {
      // Crisp < / > engraved glyph
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.42);
      ctx.lineTo(-r * 1.05, 0);
      ctx.lineTo(-r * 0.55, r * 0.42);
      ctx.moveTo(r * 0.55, -r * 0.42);
      ctx.lineTo(r * 1.05, 0);
      ctx.lineTo(r * 0.55, r * 0.42);
      ctx.moveTo(r * 0.16, -r * 0.55);
      ctx.lineTo(-r * 0.16, r * 0.55);
      ctx.stroke();
      break;
    }
    case 'study': {
      // Tiny open book
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.32);
      ctx.quadraticCurveTo(-r * 0.55, -r * 0.52, -r * 1.0, -r * 0.28);
      ctx.lineTo(-r * 1.0, r * 0.45);
      ctx.quadraticCurveTo(-r * 0.55, r * 0.25, 0, r * 0.48);
      ctx.quadraticCurveTo(r * 0.55, r * 0.25, r * 1.0, r * 0.45);
      ctx.lineTo(r * 1.0, -r * 0.28);
      ctx.quadraticCurveTo(r * 0.55, -r * 0.52, 0, -r * 0.32);
      ctx.moveTo(0, -r * 0.32);
      ctx.lineTo(0, r * 0.48);
      ctx.stroke();
      break;
    }
    case 'sleep': {
      // Engraved crescent moon
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0.35 * Math.PI, 1.72 * Math.PI, false);
      ctx.quadraticCurveTo(-r * 0.18, -r * 0.05, Math.cos(0.35 * Math.PI) * r * 0.62, Math.sin(0.35 * Math.PI) * r * 0.62);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r * 0.42, -r * 0.34, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'money': {
      // Engraved coin with diamond center
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.32);
      ctx.lineTo(r * 0.28, 0);
      ctx.lineTo(0, r * 0.32);
      ctx.lineTo(-r * 0.28, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'phone': {
      // Tiny phone outline with diagonal crack
      ctx.strokeRect(-r * 0.44, -r * 0.68, r * 0.88, r * 1.36);
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.48);
      ctx.lineTo(r * 0.12, -r * 0.12);
      ctx.lineTo(-r * 0.06, r * 0.04);
      ctx.lineTo(r * 0.16, r * 0.32);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.5, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      // Folk four-point carved star
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7);
      ctx.quadraticCurveTo(0, 0, r * 0.7, 0);
      ctx.quadraticCurveTo(0, 0, 0, r * 0.7);
      ctx.quadraticCurveTo(0, 0, -r * 0.7, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r * 0.7);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function drawDiya(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(x, y);

  // Soft warm ambient halo
  const haloR = 36 * scale;
  const glow = ctx.createRadialGradient(0, -8 * scale, 1, 0, -8 * scale, haloR);
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.58)');
  glow.addColorStop(0.45, 'rgba(255, 176, 0, 0.2)');
  glow.addColorStop(1, 'rgba(255, 176, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -8 * scale, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Terracotta saucer bowl
  ctx.fillStyle = '#7F471C';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 12 * scale, 5.5 * scale, 0, 0, Math.PI);
  ctx.lineTo(-12 * scale, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#A8612A';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flame teardrop
  ctx.fillStyle = PALETTE.marigold;
  ctx.beginPath();
  ctx.moveTo(0, -16 * scale);
  ctx.quadraticCurveTo(7 * scale, -6 * scale, 0, 0);
  ctx.quadraticCurveTo(-7 * scale, -6 * scale, 0, -16 * scale);
  ctx.fill();

  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.moveTo(0, -10.5 * scale);
  ctx.quadraticCurveTo(3.4 * scale, -5 * scale, 0, -1.5 * scale);
  ctx.quadraticCurveTo(-3.4 * scale, -5 * scale, 0, -10.5 * scale);
  ctx.fill();

  ctx.restore();
}

function drawCarvedTextContent(
  ctx: CanvasRenderingContext2D,
  grave: Grave,
  m: StoneMetrics,
  chiselProgress: number,
): void {
  const maxTextW = m.width * 0.72;
  const cx = m.cx;
  const bodyTop = m.shoulderY + m.height * 0.045;
  const bodyBottom = m.bottomY - m.plinthH - m.height * 0.055;
  const bodyH = bodyBottom - bodyTop;
  const bevel = Math.max(0.9, m.width * 0.0032);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 1. Tiny category micro-emblem + carved "R · I · P" emblem
  const emblemSize = Math.round(m.width * 0.07);
  drawCategoryEmblem(ctx, grave.category, cx, bodyTop + emblemSize * 0.25, emblemSize);

  const ripSize = Math.round(m.width * 0.058);
  let cursorY = bodyTop + emblemSize * 0.92 + ripSize * 0.45;
  ctx.font = `700 ${ripSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  fillCarvedText(ctx, 'R · I · P', cx, cursorY, PALETTE.inkSoft, bevel * 0.75);

  // Subtle decorative divider below RIP
  cursorY += ripSize * 0.8;
  drawCarvedOrnament(ctx, cx, cursorY, m.width * 0.16);

  // 2. Headline Name in Grenze Gotisch
  const possessive = formatPossessive(grave.input.nickname);
  let nameSize = Math.round(m.width * 0.148);
  ctx.font = `700 ${nameSize}px "Grenze Gotisch", Georgia, serif`;
  while (ctx.measureText(possessive).width > maxTextW && nameSize > m.width * 0.076) {
    nameSize -= 2;
    ctx.font = `700 ${nameSize}px "Grenze Gotisch", Georgia, serif`;
  }
  cursorY += bodyH * 0.042 + nameSize * 0.44;
  fillCarvedText(ctx, possessive, cx, cursorY, PALETTE.ink, bevel);

  // 3. Resolution title in Atkinson Hyperlegible Bold (clean wrap, up to 3 lines)
  let resSize = Math.round(m.width * 0.066);
  ctx.font = `700 ${resSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  let resLines = wrapText(ctx, grave.input.resolution, maxTextW, 3);
  while (
    (resLines.length > 3 || resLines.some((l) => ctx.measureText(l).width > maxTextW)) &&
    resSize > m.width * 0.04
  ) {
    resSize -= 1.5;
    ctx.font = `700 ${resSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    resLines = wrapText(ctx, grave.input.resolution, maxTextW, 3);
  }
  const resLineH = resSize * 1.24;
  cursorY += nameSize * 0.54 + resSize * 0.48;
  resLines.forEach((line, idx) => {
    fillCarvedText(ctx, line, cx, cursorY + idx * resLineH, PALETTE.ink, bevel * 0.8);
  });
  cursorY += (resLines.length - 1) * resLineH + resSize * 0.65;

  // Engraved rule separating the resolution from the death date
  const ruleY = Math.max(cursorY + bodyH * 0.038, bodyTop + bodyH * 0.515);
  drawCarvedOrnament(ctx, cx, ruleY, m.width * 0.27);

  // 4. Date Range — CHISELLED LETTER BY LETTER
  const fullDate = grave.dateRangeLabel;
  let dateSize = Math.round(m.width * 0.064);
  ctx.font = `700 ${dateSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  while (ctx.measureText(fullDate).width > maxTextW && dateSize > m.width * 0.042) {
    dateSize -= 1;
    ctx.font = `700 ${dateSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  }

  const dateY = ruleY + bodyH * 0.065 + dateSize * 0.45;
  const clampedChisel = Math.max(0, Math.min(1, chiselProgress));
  const totalChars = Array.from(fullDate).length;
  const visibleCount = Math.floor(clampedChisel * totalChars + (clampedChisel >= 1 ? 0.001 : 0));

  if (visibleCount > 0) {
    const chars = Array.from(fullDate);
    const totalWidth = ctx.measureText(fullDate).width;
    const startX = cx - totalWidth / 2;
    const revealed = chars.slice(0, visibleCount).join('');

    ctx.textAlign = 'left';
    fillCarvedText(ctx, revealed, startX, dateY, PALETTE.ink, bevel * 0.85);

    // Subtle stone dust puff right at the active chisel tip
    if (clampedChisel > 0 && clampedChisel < 0.995) {
      const tipX = startX + ctx.measureText(revealed).width;
      const frac = (clampedChisel * totalChars) % 1;
      const sparkAlpha = (1 - frac) * 0.72;
      ctx.fillStyle = `rgba(255, 176, 0, ${sparkAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tipX + 2, dateY, m.width * 0.011, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(242, 238, 228, ${(sparkAlpha * 0.85).toFixed(3)})`;
      for (let s = 0; s < 3; s += 1) {
        const ang = -Math.PI * 0.25 + s * 0.85 + frac * 1.4;
        const dist = m.width * (0.014 + frac * 0.025);
        ctx.beginPath();
        ctx.arc(
          tipX + Math.cos(ang) * dist,
          dateY + Math.sin(ang) * dist,
          Math.max(1.2, m.width * 0.0045),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    ctx.textAlign = 'center';
  }

  // Survival days stamp right below the carved date
  const badgeSize = Math.round(m.width * 0.038);
  const badgeY = dateY + dateSize * 0.78 + badgeSize * 0.55;
  if (clampedChisel > 0.72) {
    const badgeAlpha = Math.min(1, (clampedChisel - 0.72) / 0.28);
    ctx.save();
    ctx.globalAlpha = badgeAlpha;
    ctx.font = `700 ${badgeSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    fillCarvedText(
      ctx,
      `SURVIVED ${grave.survivalDays} DAYS`,
      cx,
      badgeY,
      PALETTE.inkSoft,
      bevel * 0.55,
    );
    ctx.restore();
  }

  // 5. Cause of Death Epigraph (positioned cleanly between badgeY and bodyBottom)
  const quoteText = `“${grave.causeOfDeath}”`;
  let causeSize = Math.round(m.width * 0.054);
  ctx.font = `italic 400 ${causeSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  let causeLines = wrapText(ctx, quoteText, maxTextW * 0.96, 3);
  while (
    (causeLines.length > 3 || causeLines.some((l) => ctx.measureText(l).width > maxTextW)) &&
    causeSize > m.width * 0.036
  ) {
    causeSize -= 1;
    ctx.font = `italic 400 ${causeSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    causeLines = wrapText(ctx, quoteText, maxTextW * 0.96, 3);
  }

  const causeAlpha = clampedChisel >= 1 ? 1 : Math.min(1, Math.max(0, (clampedChisel - 0.15) / 0.85));
  if (causeAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = causeAlpha;
    const causeLineH = causeSize * 1.24;
    const availTop = badgeY + badgeSize * 0.95;
    const availMid = (availTop + bodyBottom) / 2;
    const minCenterY = availTop + ((causeLines.length - 1) * causeLineH) / 2 + causeSize * 0.45;
    const maxCenterY = bodyBottom - ((causeLines.length - 1) * causeLineH) / 2 - causeSize * 0.4;
    const causeCenterY = Math.max(minCenterY, Math.min(maxCenterY, availMid));

    causeLines.forEach((line, idx) => {
      fillCarvedText(
        ctx,
        line,
        cx,
        causeCenterY + (idx - (causeLines.length - 1) / 2) * causeLineH,
        PALETTE.ink,
        bevel * 0.65,
      );
    });
    ctx.restore();
  }

  ctx.restore();
}

/** Draws the single signature celebratory rani + marigold firework behind the stone. */
function drawFirework(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  progress: number,
  seed: number,
): void {
  if (progress <= 0 || progress >= 1) return;

  const ease = 1 - Math.pow(1 - progress, 3);
  const fade =
    progress < 0.15
      ? progress / 0.15
      : progress > 0.55
        ? Math.max(0, 1 - (progress - 0.55) / 0.45)
        : 1;

  const rng = makeRng(mixSeed(seed, 137));

  ctx.save();
  ctx.translate(cx, cy);

  // Soft warm bloom behind the burst
  const glowR = radius * (0.65 + ease * 0.65);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
  glow.addColorStop(0, `rgba(255, 176, 0, ${(fade * 0.34).toFixed(3)})`);
  glow.addColorStop(0.45, `rgba(232, 49, 122, ${(fade * 0.24).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(232, 49, 122, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  const gravity = radius * 0.18 * progress * progress;

  // Outer rani chrysanthemum spokes
  const outerCount = 22;
  ctx.lineCap = 'round';
  for (let i = 0; i < outerCount; i += 1) {
    const angle = (Math.PI * 2 * i) / outerCount + (rng() - 0.5) * 0.08;
    const lenFactor = 0.84 + rng() * 0.28;
    const tipDist = radius * lenFactor * ease;
    const tailDist = tipDist * Math.max(0.28, progress * 0.62);

    const tx = Math.cos(angle) * tipDist;
    const ty = Math.sin(angle) * tipDist + gravity;
    const bx = Math.cos(angle) * tailDist;
    const by = Math.sin(angle) * tailDist + gravity * 0.35;

    ctx.strokeStyle =
      i % 4 === 0
        ? `rgba(255, 176, 0, ${(fade * 0.92).toFixed(3)})`
        : `rgba(232, 49, 122, ${(fade * 0.95).toFixed(3)})`;
    ctx.lineWidth = Math.max(2, radius * 0.017 * (1 - progress * 0.35));
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Glowing tip bead
    ctx.fillStyle =
      i % 4 === 0
        ? `rgba(255, 224, 130, ${fade.toFixed(3)})`
        : `rgba(255, 155, 198, ${fade.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(tx, ty, Math.max(2, radius * 0.019), 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner marigold sparkle ring
  const innerCount = 12;
  for (let i = 0; i < innerCount; i += 1) {
    const angle = (Math.PI * 2 * i) / innerCount + 0.14;
    const dist = radius * 0.52 * ease;
    const sx = Math.cos(angle) * dist;
    const sy = Math.sin(angle) * dist + gravity * 0.45;
    ctx.fillStyle = `rgba(255, 196, 56, ${(fade * 0.95).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.8, radius * 0.018), 0, Math.PI * 2);
    ctx.fill();
  }

  // Small crisp central flash early in the burst
  if (progress < 0.35) {
    const flash = 1 - progress / 0.35;
    ctx.fillStyle = `rgba(255, 240, 190, ${(flash * 0.9).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.08 * (1 + progress), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawGroundMound(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  seed: number,
  includeFence: boolean,
): void {
  const rng = makeRng(mixSeed(seed, 211));

  if (includeFence) {
    // Distant wrought-iron fence behind the mound
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 15, 46, 0.72)';
    ctx.fillStyle = 'rgba(18, 15, 46, 0.72)';
    const railY1 = horizonY - h * 0.04;
    const railY2 = horizonY - h * 0.015;
    ctx.lineWidth = Math.max(2, w * 0.004);
    ctx.beginPath();
    ctx.moveTo(0, railY1);
    ctx.lineTo(w, railY1);
    ctx.moveTo(0, railY2);
    ctx.lineTo(w, railY2);
    ctx.stroke();

    const spacing = w * 0.042;
    for (let x = spacing * 0.5; x < w; x += spacing) {
      const top = horizonY - h * 0.068;
      ctx.beginPath();
      ctx.moveTo(x - 2, horizonY + 12);
      ctx.lineTo(x - 2, top + 6);
      ctx.lineTo(x, top);
      ctx.lineTo(x + 2, top + 6);
      ctx.lineTo(x + 2, horizonY + 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Main mossy earth mound
  ctx.save();
  const moundGrad = ctx.createLinearGradient(0, horizonY - h * 0.025, 0, h);
  moundGrad.addColorStop(0, PALETTE.mossHi);
  moundGrad.addColorStop(0.2, PALETTE.moss);
  moundGrad.addColorStop(1, PALETTE.mossDeep);

  ctx.fillStyle = moundGrad;
  ctx.beginPath();
  ctx.moveTo(-10, h + 10);
  ctx.lineTo(-10, horizonY + h * 0.018);
  ctx.quadraticCurveTo(w * 0.25, horizonY - h * 0.016, w * 0.5, horizonY - h * 0.01);
  ctx.quadraticCurveTo(w * 0.78, horizonY - h * 0.004, w + 10, horizonY + h * 0.02);
  ctx.lineTo(w + 10, h + 10);
  ctx.closePath();
  ctx.fill();

  // Subtle turf ridge highlight
  ctx.strokeStyle = 'rgba(130, 185, 142, 0.25)';
  ctx.lineWidth = Math.max(1.5, w * 0.003);
  ctx.beginPath();
  ctx.moveTo(0, horizonY + h * 0.017);
  ctx.quadraticCurveTo(w * 0.25, horizonY - h * 0.016, w * 0.5, horizonY - h * 0.01);
  ctx.quadraticCurveTo(w * 0.78, horizonY - h * 0.004, w, horizonY + h * 0.019);
  ctx.stroke();

  // Hand-drawn grass tufts framing the stone base
  const tuftCount = Math.round(w * 0.042);
  ctx.lineCap = 'round';
  for (let i = 0; i < tuftCount; i += 1) {
    const gx = (i + rng() * 0.8) * (w / tuftCount);
    const t = gx / w;
    // Approximate mound crest Y
    const moundY =
      t < 0.5
        ? horizonY + h * 0.018 * (1 - t * 2) - h * 0.012 * Math.sin(t * Math.PI)
        : horizonY + h * 0.02 * ((t - 0.5) * 2) - h * 0.009 * Math.sin(t * Math.PI);
    const blades = 2 + Math.floor(rng() * 3);
    ctx.strokeStyle = rng() > 0.35 ? PALETTE.mossHi : '#2E563B';
    ctx.lineWidth = Math.max(1.4, w * 0.0038);
    for (let b = 0; b < blades; b += 1) {
      const len = h * (0.016 + rng() * 0.02);
      const tilt = (rng() - 0.5) * w * 0.022;
      ctx.beginPath();
      ctx.moveTo(gx + (b - 1) * 3, moundY + 4);
      ctx.quadraticCurveTo(gx + tilt * 0.4, moundY - len * 0.5, gx + tilt, moundY - len);
      ctx.stroke();
    }
  }

  // Scattered fallen marigold petals on the moss
  const petalCount = 12;
  for (let i = 0; i < petalCount; i += 1) {
    const px = w * (0.08 + rng() * 0.84);
    const py = horizonY + h * (0.008 + rng() * 0.05);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rng() * Math.PI);
    ctx.fillStyle = rng() > 0.35 ? PALETTE.marigold : PALETTE.marigoldMid;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(3, w * 0.0095), Math.max(1.8, w * 0.0048), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawStoneAssembly(
  ctx: CanvasRenderingContext2D,
  grave: Grave,
  m: StoneMetrics,
  chiselProgress: number,
): void {
  const halfW = m.width / 2;
  const plinthY = m.bottomY - m.plinthH;
  const depthOffset = Math.max(5, m.width * 0.026);

  // 1. Extruded 3D right/top shadow thickness for stone mass
  ctx.save();
  ctx.translate(depthOffset, depthOffset * 0.45);
  traceHeadstonePath(ctx, m);
  ctx.fillStyle = PALETTE.stoneEdge;
  ctx.fill();
  ctx.restore();

  // 2. Main headstone silhouette filled with cached granite texture
  ctx.save();
  traceHeadstonePath(ctx, m);
  ctx.clip();

  const texture = getStoneTexture(grave.seed, m.width, m.height);
  ctx.drawImage(texture, m.cx - halfW, m.topY, m.width, m.height);

  // Subtle rim highlight along left/top edge
  ctx.strokeStyle = 'rgba(255, 250, 236, 0.52)';
  ctx.lineWidth = Math.max(3, m.width * 0.014);
  traceHeadstonePath(ctx, m);
  ctx.stroke();

  // Soft weathered vignette along lower edges
  const innerShade = ctx.createLinearGradient(0, m.topY, 0, m.bottomY);
  innerShade.addColorStop(0, 'rgba(255, 250, 236, 0.05)');
  innerShade.addColorStop(0.75, 'rgba(36, 33, 43, 0)');
  innerShade.addColorStop(1, 'rgba(36, 33, 43, 0.14)');
  ctx.fillStyle = innerShade;
  ctx.fillRect(m.cx - halfW, m.topY, m.width, m.height);

  // Seeded hairline cracks tucked away from center text
  const crackRng = makeRng(mixSeed(grave.seed, 59));
  drawStoneCrack(
    ctx,
    m.cx - halfW + m.width * 0.01,
    m.bottomY - m.height * (0.28 + crackRng() * 0.18),
    -0.25 + crackRng() * 0.4,
    m.width * 0.12,
    crackRng,
  );
  drawStoneCrack(
    ctx,
    m.cx + halfW - m.width * 0.01,
    m.shoulderY + m.height * (0.18 + crackRng() * 0.12),
    Math.PI - (0.2 + crackRng() * 0.4),
    m.width * 0.09,
    crackRng,
  );

  // Carved inner arch frame (double-line chisel groove)
  const framePad = m.width * 0.062;
  ctx.strokeStyle = 'rgba(242, 238, 228, 0.42)';
  ctx.lineWidth = Math.max(1.4, m.width * 0.0055);
  ctx.save();
  ctx.translate(1, 1.5);
  traceInnerCarvedArch(ctx, m, framePad);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = PALETTE.inkFaint;
  ctx.lineWidth = Math.max(1.4, m.width * 0.0055);
  traceInnerCarvedArch(ctx, m, framePad);
  ctx.stroke();

  // Moss patches near the plinth corners
  drawStoneMoss(ctx, m, grave.seed);

  // Carved typography
  drawCarvedTextContent(ctx, grave, m, chiselProgress);

  ctx.restore();

  // Outer ink outline defining crisp poster silhouette
  ctx.save();
  traceHeadstonePath(ctx, m);
  ctx.strokeStyle = 'rgba(36, 33, 43, 0.62)';
  ctx.lineWidth = Math.max(1.6, m.width * 0.0055);
  ctx.stroke();
  ctx.restore();

  // 3. Stepped Plinth Base
  const plinthLeft = m.cx - m.plinthW / 2;
  ctx.save();
  // Right shadow side of plinth
  ctx.fillStyle = PALETTE.stoneEdge;
  ctx.fillRect(plinthLeft + depthOffset, plinthY + depthOffset * 0.35, m.plinthW, m.plinthH);

  // Plinth face
  const pGrad = ctx.createLinearGradient(plinthLeft, plinthY, plinthLeft, plinthY + m.plinthH);
  pGrad.addColorStop(0, PALETTE.stoneHi);
  pGrad.addColorStop(0.26, PALETTE.stoneMid);
  pGrad.addColorStop(1, PALETTE.stoneLo);
  ctx.fillStyle = pGrad;
  ctx.fillRect(plinthLeft, plinthY, m.plinthW, m.plinthH);

  // Crisp top highlight shelf
  ctx.fillStyle = 'rgba(255, 252, 244, 0.45)';
  ctx.fillRect(plinthLeft, plinthY, m.plinthW, Math.max(2, m.plinthH * 0.16));

  ctx.strokeStyle = 'rgba(36, 33, 43, 0.62)';
  ctx.lineWidth = Math.max(1.5, m.width * 0.005);
  ctx.strokeRect(plinthLeft, plinthY, m.plinthW, m.plinthH);

  // Engraved plot catalog code centered on the plinth face
  const plotSize = Math.max(9, Math.round(m.plinthH * 0.4));
  ctx.font = `700 ${plotSize}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fillCarvedText(
    ctx,
    `PLOT ${grave.autopsy.plotCode}  ·  ${grave.autopsy.timeOfDeath}`,
    m.cx,
    plinthY + m.plinthH * 0.53,
    'rgba(36, 33, 43, 0.62)',
    0.8,
  );
  ctx.restore();

  // 4. Festive Marigold Garland draped over the crown
  drawMarigoldGarland(ctx, m, grave.seed);
}

/**
 * Interactive preview canvas renderer (transparent night backdrop so it sits seamlessly
 * on top of the page's static graveyard atmosphere).
 */
export function renderTombstonePreview(
  canvas: HTMLCanvasElement,
  grave: Grave,
  frame: AnimationFrameState,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const horizonY = h * 0.89;
  const stoneW = Math.min(w * 0.72, h * 0.56);
  const stoneH = stoneW * 1.24;
  const finalBottomY = horizonY + h * 0.012;
  const finalTopY = finalBottomY - stoneH;

  // Firework strictly behind the upper stone arch (positioned inside canvas bounds)
  const fwProgress = frame.staticFirework ? 0.44 : frame.firework;
  const fwRadius = stoneW * 0.38;
  drawFirework(
    ctx,
    w * 0.66,
    Math.max(fwRadius * 1.08, finalTopY + stoneH * 0.06),
    fwRadius,
    fwProgress,
    grave.seed,
  );

  // Clip stone rise cleanly behind the foreground earth mound
  const riseOffset = (1 - Math.max(0, Math.min(1, frame.rise))) * (stoneH * 0.96);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, horizonY + h * 0.025);
  ctx.clip();

  const metrics: StoneMetrics = {
    cx: w / 2,
    topY: finalTopY + riseOffset,
    bottomY: finalBottomY + riseOffset,
    width: stoneW,
    height: stoneH,
    archRadius: stoneW * 0.46,
    shoulderY: finalTopY + riseOffset + stoneH * 0.255,
    plinthH: stoneH * 0.072,
    plinthW: stoneW * 1.11,
  };

  drawStoneAssembly(ctx, grave, metrics, frame.chisel);
  ctx.restore();

  // Foreground mossy soil covering the rising seam
  drawGroundMound(ctx, w, h, horizonY, grave.seed, false);

  // Warm clay diyas flanking the base once risen
  if (frame.rise > 0.72) {
    const diyaScale = Math.min(1.15, w / 390);
    const diyaAlpha = Math.min(1, (frame.rise - 0.72) / 0.28);
    ctx.save();
    ctx.globalAlpha = diyaAlpha;
    drawDiya(ctx, w / 2 - stoneW * 0.54, horizonY + h * 0.025, diyaScale);
    drawDiya(ctx, w / 2 + stoneW * 0.54, horizonY + h * 0.025, diyaScale);
    ctx.restore();
  }
}

/**
 * Exports a crisp 1080 × 1920 vertical story poster PNG suitable for Instagram Stories,
 * WhatsApp Status, and Web Share API.
 */
export async function renderStoryPosterBlob(grave: Grave): Promise<Blob> {
  await ensureCanvasFonts();

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const rng = makeRng(mixSeed(grave.seed, 307));

  // 1. Deep New Year's night sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.nightDeep);
  sky.addColorStop(0.55, PALETTE.night);
  sky.addColorStop(0.76, '#231D4E');
  sky.addColorStop(1, '#1A163D');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizon rani/marigold dusk glow behind the hill
  const dusk = ctx.createRadialGradient(W * 0.5, H * 0.72, 40, W * 0.5, H * 0.72, W * 0.9);
  dusk.addColorStop(0, 'rgba(232, 49, 122, 0.22)');
  dusk.addColorStop(0.45, 'rgba(255, 176, 0, 0.09)');
  dusk.addColorStop(1, 'rgba(27, 24, 66, 0)');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, W, H);

  // 2. Stars
  for (let i = 0; i < 64; i += 1) {
    const sx = rng() * W;
    const sy = rng() * H * 0.68;
    const r = 1.2 + rng() * 2.8;
    const alpha = 0.28 + rng() * 0.6;
    ctx.fillStyle = rng() > 0.8 ? `rgba(255, 209, 102, ${alpha})` : `rgba(226, 222, 211, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp four-point sparkles
  for (let i = 0; i < 7; i += 1) {
    const sx = W * (0.1 + rng() * 0.8);
    const sy = H * (0.08 + rng() * 0.38);
    const arm = 10 + rng() * 12;
    ctx.strokeStyle = 'rgba(255, 222, 140, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - arm, sy);
    ctx.lineTo(sx + arm, sy);
    ctx.moveTo(sx, sy - arm);
    ctx.lineTo(sx, sy + arm);
    ctx.stroke();
  }

  // 3. Crescent moon in upper left sky
  ctx.save();
  const moonX = W * 0.19;
  const moonY = H * 0.205;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 160);
  moonGlow.addColorStop(0, 'rgba(255, 215, 110, 0.16)');
  moonGlow.addColorStop(1, 'rgba(255, 215, 110, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 160, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.stoneHi;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#151236';
  ctx.beginPath();
  ctx.arc(moonX + 18, moonY - 11, 41, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Distant dark hill silhouette behind fence
  ctx.fillStyle = '#161438';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.69);
  ctx.quadraticCurveTo(W * 0.28, H * 0.625, W * 0.56, H * 0.68);
  ctx.quadraticCurveTo(W * 0.82, H * 0.635, W, H * 0.69);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // 5. Distant cypress tree silhouettes flanking the hill
  const drawCypress = (cx: number, baseY: number, height: number, width: number) => {
    ctx.fillStyle = '#131130';
    ctx.beginPath();
    ctx.moveTo(cx, baseY - height);
    ctx.quadraticCurveTo(cx + width, baseY - height * 0.36, cx + width * 0.45, baseY);
    ctx.lineTo(cx - width * 0.45, baseY);
    ctx.quadraticCurveTo(cx - width, baseY - height * 0.36, cx, baseY - height);
    ctx.closePath();
    ctx.fill();
  };
  drawCypress(W * 0.08, H * 0.72, 230, 38);
  drawCypress(W * 0.145, H * 0.73, 165, 28);
  drawCypress(W * 0.91, H * 0.725, 240, 40);
  drawCypress(W * 0.845, H * 0.73, 155, 27);

  // 6. Radiant firework behind the upper stone arch
  const horizonY = H * 0.765;
  const stoneW = 735;
  const stoneH = 925;
  const stoneBottomY = horizonY + 34;
  const stoneTopY = stoneBottomY - stoneH;

  drawFirework(ctx, W * 0.74, stoneTopY + 56, 290, 0.44, grave.seed);

  // 7. Headline Poster Header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 94px "Grenze Gotisch", Georgia, serif';
  ctx.fillStyle = PALETTE.stoneHi;
  ctx.fillText('RIP Resolution', W / 2, 178);

  ctx.font = '400 38px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.marigold;
  ctx.fillText('Know when you’ll quit.', W / 2, 256);
  ctx.restore();

  // 8. Monumental Tombstone
  const metrics: StoneMetrics = {
    cx: W / 2,
    topY: stoneTopY,
    bottomY: stoneBottomY,
    width: stoneW,
    height: stoneH,
    archRadius: stoneW * 0.46,
    shoulderY: stoneTopY + stoneH * 0.255,
    plinthH: stoneH * 0.072,
    plinthW: stoneW * 1.11,
  };
  drawStoneAssembly(ctx, grave, metrics, 1);

  // 9. Foreground moss ground mound with fence & marigold petals
  drawGroundMound(ctx, W, H, horizonY, grave.seed, true);

  // Flanking clay diyas glowing on the story poster mound
  drawDiya(ctx, W / 2 - stoneW * 0.55, horizonY + 38, 2.35);
  drawDiya(ctx, W / 2 + stoneW * 0.55, horizonY + 38, 2.35);

  // 10. Crisp Footer CTA band embedded in the moss
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.strokeStyle = 'rgba(201, 197, 186, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, H - 270);
  ctx.lineTo(W * 0.8, H - 270);
  ctx.stroke();

  ctx.font = '700 32px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.stoneHi;
  ctx.fillText(
    `OUTLASTS ${grave.autopsy.survivalPercentile}% OF 2027 RESOLUTIONS`,
    W / 2,
    H - 216,
  );

  ctx.font = '700 38px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.marigoldHi;
  ctx.fillText('Open my link & bet if I’ll make it', W / 2, H - 156);

  ctx.font = '400 26px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(226, 222, 211, 0.74)';
  ctx.fillText(
    `${grave.autopsy.plotCode}  ·  ${grave.autopsy.timeOfDeath}  ·  GRAVE #${grave.id.slice(0, 8).toUpperCase()}`,
    W / 2,
    H - 96,
  );
  ctx.restore();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode PNG'));
      },
      'image/png',
    );
  });
}
