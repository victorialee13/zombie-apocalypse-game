// Draws the jumpscare zombie from a handful of settings, so every scare can show a different face.
// Built from the Zombie Face Workshop; the bases below are its "Start from" presets.

export type FaceSettings = {
  skinLight: string;
  skinMid: string;
  skinDark: string;
  rot: number;
  veins: boolean;
  headWidth: number;
  jawWidth: number;
  hair: number;
  hairColor: string;
  eyeGlow: string;
  eyeY: number;
  eyeSpacing: number;
  socketSize: number;
  eyeSize: number;
  pupil: number;
  oneEye: boolean;
  mouthY: number;
  mouthWidth: number;
  gape: number;
  teeth: number;
  toothLength: number;
  teethColor: string;
  wounds: number;
  drips: number;
  bloodColor: string;
  seed: number;
};

type NumberKey = { [K in keyof FaceSettings]: FaceSettings[K] extends number ? K : never }[keyof FaceSettings];

// The workshop's slider limits; variations stay inside them
const RANGES: Record<NumberKey, [number, number]> = {
  rot: [0, 8],
  headWidth: [60, 90],
  jawWidth: [24, 64],
  hair: [0, 12],
  eyeY: [88, 118],
  eyeSpacing: [22, 42],
  socketSize: [18, 38],
  eyeSize: [5, 18],
  pupil: [0, 8],
  mouthY: [150, 180],
  mouthWidth: [26, 62],
  gape: [24, 72],
  teeth: [4, 18],
  toothLength: [6, 30],
  wounds: [0, 3],
  drips: [0, 6],
  seed: [1, 99],
};

export const BASE_FACES: Record<string, FaceSettings> = {
  "Game zombie": {
    skinLight: "#9a8f6a", skinMid: "#5c5236", skinDark: "#1d180e", rot: 8, veins: true,
    headWidth: 81, jawWidth: 59, hair: 12, hairColor: "#2b2a22",
    eyeGlow: "#ff5a3a", eyeY: 95, eyeSpacing: 28, socketSize: 22, eyeSize: 12, pupil: 2, oneEye: false,
    mouthY: 160, mouthWidth: 62, gape: 54, teeth: 18, toothLength: 16, teethColor: "#e0d6b0",
    wounds: 1, drips: 4, bloodColor: "#8b0f0a", seed: 66,
  },
  Original: {
    skinLight: "#8a9a6a", skinMid: "#4d5a38", skinDark: "#1f2616", rot: 0, veins: false,
    headWidth: 78, jawWidth: 48, hair: 0, hairColor: "#2b2a22",
    eyeGlow: "#e8d24a", eyeY: 104, eyeSpacing: 32, socketSize: 30, eyeSize: 11, pupil: 3, oneEye: false,
    mouthY: 166, mouthWidth: 48, gape: 60, teeth: 6, toothLength: 20, teethColor: "#d8cfa8",
    wounds: 3, drips: 2, bloodColor: "#8b0f0a", seed: 7,
  },
  "Fresh turn": {
    skinLight: "#b9b49a", skinMid: "#7a765e", skinDark: "#2c2a20", rot: 1, veins: true,
    headWidth: 72, jawWidth: 44, hair: 9, hairColor: "#3a2a1c",
    eyeGlow: "#e6e0d0", eyeY: 104, eyeSpacing: 30, socketSize: 24, eyeSize: 10, pupil: 2, oneEye: false,
    mouthY: 168, mouthWidth: 38, gape: 40, teeth: 10, toothLength: 10, teethColor: "#e4dcc4",
    wounds: 1, drips: 2, bloodColor: "#a3120c", seed: 21,
  },
  Rotter: {
    skinLight: "#6f6a3c", skinMid: "#3f3a1f", skinDark: "#15130a", rot: 7, veins: false,
    headWidth: 84, jawWidth: 56, hair: 3, hairColor: "#1c1a12",
    eyeGlow: "#d4f04a", eyeY: 100, eyeSpacing: 34, socketSize: 34, eyeSize: 9, pupil: 4, oneEye: true,
    mouthY: 164, mouthWidth: 54, gape: 66, teeth: 7, toothLength: 24, teethColor: "#b8aa78",
    wounds: 3, drips: 5, bloodColor: "#5e0b07", seed: 44,
  },
  Frostbitten: {
    skinLight: "#a9b8bf", skinMid: "#5a6c76", skinDark: "#182026", rot: 3, veins: true,
    headWidth: 74, jawWidth: 40, hair: 6, hairColor: "#cfd8dc",
    eyeGlow: "#7fd4ff", eyeY: 106, eyeSpacing: 30, socketSize: 28, eyeSize: 12, pupil: 2, oneEye: false,
    mouthY: 168, mouthWidth: 42, gape: 48, teeth: 12, toothLength: 12, teethColor: "#e8eef0",
    wounds: 2, drips: 1, bloodColor: "#6a1a2a", seed: 63,
  },
  Grinner: {
    skinLight: "#9a8f6a", skinMid: "#5c5236", skinDark: "#1d180e", rot: 2, veins: false,
    headWidth: 80, jawWidth: 60, hair: 0, hairColor: "#2b2a22",
    eyeGlow: "#ff5a3a", eyeY: 96, eyeSpacing: 28, socketSize: 24, eyeSize: 8, pupil: 1, oneEye: false,
    mouthY: 160, mouthWidth: 62, gape: 54, teeth: 18, toothLength: 16, teethColor: "#e0d6b0",
    wounds: 1, drips: 4, bloodColor: "#8b0f0a", seed: 88,
  },
};

// ---------- Random faces ----------

const VARIATION = 0.15; // how far each slider can drift, as a share of its full range
const COLOR_SHIFT = { hue: 14, saturation: 0.1, lightness: 0.07 };
const TOGGLE_FLIP_CHANCE = 0.15;

// Same look as the base, nudged a little: sliders drift, colors shift, rot and hair land in new places
export function varyFace(base: FaceSettings, random = Math.random): FaceSettings {
  const next = { ...base };
  for (const [key, [min, max]] of Object.entries(RANGES) as [NumberKey, [number, number]][]) {
    const drift = (random() * 2 - 1) * (max - min) * VARIATION;
    next[key] = Math.round(Math.min(max, Math.max(min, base[key] + drift)));
  }
  next.seed = 1 + Math.floor(random() * 99);
  for (const key of ["hairColor", "eyeGlow", "teethColor", "bloodColor"] as const) {
    next[key] = shiftColor(base[key], random);
  }
  // The skin's three shades shift together so the gradient stays believable
  const hue = (random() * 2 - 1) * COLOR_SHIFT.hue;
  for (const key of ["skinLight", "skinMid", "skinDark"] as const) next[key] = shiftColor(base[key], () => 0.5, hue);
  if (random() < TOGGLE_FLIP_CHANCE) next.veins = !base.veins;
  if (random() < TOGGLE_FLIP_CHANCE) next.oneEye = !base.oneEye;
  return next;
}

export function randomFace(random = Math.random): FaceSettings {
  const bases = Object.values(BASE_FACES);
  return varyFace(bases[Math.floor(random() * bases.length)], random);
}

function shiftColor(hex: string, random: () => number, hueShift?: number) {
  const [h, s, l] = toHsl(hex);
  return fromHsl(
    h + (hueShift ?? (random() * 2 - 1) * COLOR_SHIFT.hue),
    s + (random() * 2 - 1) * COLOR_SHIFT.saturation,
    l + (random() * 2 - 1) * COLOR_SHIFT.lightness,
  );
}

function toHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360;
  s = Math.min(1, Math.max(0, s));
  l = Math.min(1, Math.max(0, l));
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");
}

// ---------- Drawing ----------

export type FacePart = { tag: string; attrs: Record<string, string | number>; children: FacePart[] };

// Small seeded random, so a face's rot, hair and jagged teeth come out the same every time it's drawn
function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (v: number) => Math.round(v * 10) / 10;

function mix(hex: string, other: string, amount: number) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
  const ch = (n: number, s: number) => (n >> s) & 255;
  const out = [16, 8, 0].map((s) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * amount));
  return "#" + out.map((n) => n.toString(16).padStart(2, "0")).join("");
}

const el = (tag: string, attrs: FacePart["attrs"], children: FacePart[] = []): FacePart => ({ tag, attrs, children });

// The face as SVG parts in a 200x240 box. ids keeps the gradient ids unique when several faces are on screen.
export function buildFace(p: FaceSettings, ids = { skin: "skin", eye: "eye" }): FacePart[] {
  const rand = seeded(p.seed);
  const cx = 100, hw = p.headWidth, jaw = p.jawWidth;
  const parts: FacePart[] = [];

  parts.push(el("defs", {}, [
    el("radialGradient", { id: ids.skin, cx: "50%", cy: "40%", r: "60%" }, [
      el("stop", { offset: "0%", stopColor: p.skinLight }),
      el("stop", { offset: "70%", stopColor: p.skinMid }),
      el("stop", { offset: "100%", stopColor: p.skinDark }),
    ]),
    el("radialGradient", { id: ids.eye, cx: "50%", cy: "50%", r: "50%" }, [
      el("stop", { offset: "0%", stopColor: mix(p.eyeGlow, "#ffffff", 0.75) }),
      el("stop", { offset: "35%", stopColor: p.eyeGlow }),
      el("stop", { offset: "100%", stopColor: "#3a0a06" }),
    ]),
  ]));

  // Hair goes behind the head so the strands look rooted in the scalp
  if (p.hair > 0) {
    const strands = [];
    for (let i = 0; i < p.hair; i++) {
      const x = cx - hw * 0.7 + (hw * 1.4 * (i + rand() * 0.8)) / p.hair;
      const lean = (x - cx) * 0.5 + (rand() - 0.5) * 20;
      const len = 26 + rand() * 34;
      strands.push(`M${r1(x)} ${r1(14 + Math.abs(x - cx) * 0.35)} Q${r1(x + lean * 0.4)} ${r1(-6)} ${r1(x + lean)} ${r1(len * 0.6)}`);
    }
    parts.push(el("path", { d: strands.join(" "), stroke: p.hairColor, strokeWidth: "3", strokeLinecap: "round", fill: "none" }));
  }

  parts.push(el("path", {
    d: `M100 8 C${r1(cx - hw * 0.77)} 8 ${r1(cx - hw * 1.05)} 60 ${r1(cx - hw)} 112 C${r1(cx - hw * 0.95)} 170 ${r1(cx - jaw)} 228 100 232 C${r1(cx + jaw)} 228 ${r1(cx + hw * 0.95)} 170 ${r1(cx + hw)} 112 C${r1(cx + hw * 1.05)} 60 ${r1(cx + hw * 0.77)} 8 100 8 Z`,
    fill: `url(#${ids.skin})`,
  }));

  for (let i = 0; i < p.rot; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = cx + side * (12 + rand() * hw * 0.55);
    const y = rand() < 0.5 ? 30 + rand() * 40 : 130 + rand() * 22;
    parts.push(el("ellipse", { cx: r1(x), cy: r1(y), rx: r1(4 + rand() * 7), ry: r1(3 + rand() * 5), fill: p.skinDark, opacity: "0.55" }));
  }

  if (p.veins) {
    parts.push(el("path", {
      d: `M${r1(cx - hw * 0.85)} 70 q8 10 4 22 q-2 8 6 14 M${r1(cx + hw * 0.85)} 66 q-8 12 -3 22 q3 8 -5 15`,
      stroke: mix(p.skinDark, "#3a5a6a", 0.5), strokeWidth: "1.6", fill: "none", opacity: "0.8",
    }));
  }

  const wound = mix(p.bloodColor, "#000000", 0.35);
  const wounds = [
    el("path", { d: `M${r1(cx - hw * 0.67)} 52 L${r1(cx - hw * 0.38)} 70 M${r1(cx - hw * 0.51)} 44 L${r1(cx - hw * 0.44)} 74`, stroke: wound, strokeWidth: "3", fill: "none" }),
    el("ellipse", { cx: r1(cx + hw * 0.62), cy: "64", rx: "14", ry: "9", fill: wound, opacity: "0.8" }),
    el("path", { d: `M${r1(cx + hw * 0.64)} 150 Q${r1(cx + hw * 0.77)} 170 ${r1(cx + hw * 0.62)} 188`, stroke: wound, strokeWidth: "3", fill: "none" }),
  ];
  parts.push(...wounds.slice(0, p.wounds));

  // Sunken sockets with glowing eyes, or one eye stitched shut
  const lx = cx - p.eyeSpacing, rx = cx + p.eyeSpacing, ey = p.eyeY;
  const socket = (x: number) => el("ellipse", { cx: r1(x), cy: ey, rx: p.socketSize, ry: r1(p.socketSize * 0.8), fill: "#0d0f08" });
  const glow = (x: number) => el("circle", { cx: r1(x), cy: ey + 2, r: p.eyeSize, fill: `url(#${ids.eye})` });
  const pupil = (x: number) => el("circle", { cx: r1(x), cy: ey + 2, r: p.pupil, fill: "#000" });
  parts.push(socket(lx), socket(rx), glow(lx + 2));
  if (p.pupil > 0) parts.push(pupil(lx + 2));
  if (p.oneEye) {
    const s = p.socketSize * 0.55;
    const stitches = [];
    for (let i = -2; i <= 2; i++) {
      const x = rx - 2 + i * s * 0.4;
      stitches.push(`M${r1(x - 3)} ${r1(ey - 5)} L${r1(x + 3)} ${r1(ey + 7)}`);
    }
    parts.push(el("path", { d: `M${r1(rx - 2 - s)} ${ey + 1} Q${r1(rx - 2)} ${ey + 5} ${r1(rx - 2 + s)} ${ey + 1}`, stroke: "#3a2a20", strokeWidth: "2", fill: "none" }));
    parts.push(el("path", { d: stitches.join(" "), stroke: p.teethColor, strokeWidth: "1.5", strokeLinecap: "round", fill: "none" }));
  } else {
    parts.push(glow(rx - 2));
    if (p.pupil > 0) parts.push(pupil(rx - 2));
  }

  const ny = ey + 20;
  parts.push(el("path", { d: `M100 ${ny} L90 ${ny + 24} L110 ${ny + 24} Z`, fill: "#0d0f08" }));

  // Mouth: the lip is a curve dipping 16 units in the middle, so the teeth follow it
  const mw = p.mouthWidth, top = p.mouthY, bottom = top + p.gape;
  parts.push(el("path", {
    d: `M${cx - mw} ${top} Q100 ${top - 16} ${cx + mw} ${top} Q${cx + mw - 8} ${bottom - 4} 100 ${bottom} Q${cx - mw + 8} ${bottom - 4} ${cx - mw} ${top} Z`,
    fill: "#1a0504",
  }));

  const lipY = (x: number) => {
    const t = (x - (cx - mw)) / (2 * mw);
    return top - 32 * t * (1 - t);
  };
  const L = cx - mw + 6, R = cx + mw - 4, step = (R - L) / p.teeth;
  let upper = `M${r1(L)} ${r1(lipY(L) + 2)}`;
  for (let i = 0; i < p.teeth; i++) {
    const tipX = L + (i + 0.5) * step, nextX = L + (i + 1) * step;
    upper += ` L${r1(tipX)} ${r1(lipY(tipX) + p.toothLength * (0.6 + rand() * 0.8))} L${r1(nextX)} ${r1(lipY(nextX) + rand() * 3)}`;
  }
  upper += ` Q100 ${top - 14} ${r1(L)} ${r1(lipY(L) + 2)} Z`;
  parts.push(el("path", { d: upper, fill: p.teethColor }));

  const lowerCount = Math.max(3, Math.round(p.teeth * 0.75));
  const LL = cx - mw * 0.7, LR = cx + mw * 0.7, lstep = (LR - LL) / lowerCount;
  const baseY = (x: number) => bottom - 6 - ((x - cx) / mw) ** 2 * p.gape * 0.35;
  let lower = `M${r1(LL)} ${r1(baseY(LL))}`;
  for (let i = 0; i < lowerCount; i++) {
    const tipX = LL + (i + 0.5) * lstep, nextX = LL + (i + 1) * lstep;
    const len = Math.min(p.toothLength * 0.8 * (0.6 + rand() * 0.8), p.gape * 0.45);
    lower += ` L${r1(tipX)} ${r1(baseY(tipX) - len)} L${r1(nextX)} ${r1(baseY(nextX) - rand() * 3)}`;
  }
  lower += ` Q100 ${bottom + 6} ${r1(LL)} ${r1(baseY(LL))} Z`;
  parts.push(el("path", { d: lower, fill: mix(p.teethColor, "#000000", 0.1) }));

  // Drips run from the lower lip down the chin, end in a round bead, and stop before the jawline
  if (p.drips > 0) {
    const quad = (a: number, c: number, b: number, t: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b;
    const cubic = (a: number, b: number, c: number, d: number, t: number) =>
      (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    const lowerLip: [number, number][] = [];
    const jawline: [number, number][] = []; // [distance from center, y]
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      lowerLip.push([quad(cx - mw, cx - mw + 8, 100, t), quad(top, bottom - 4, bottom, t)]);
      lowerLip.push([quad(cx + mw, cx + mw - 8, 100, t), quad(top, bottom - 4, bottom, t)]);
      jawline.push([cubic(hw, hw * 0.95, jaw, 0, t), cubic(112, 170, 228, 232, t)]);
    }
    const yAt = (points: [number, number][], x: number) =>
      points.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))[1];

    const left = cx - mw * 0.72, right = cx + mw * 0.72;
    const smear = [];
    for (let x = left; x <= right + 0.01; x += (right - left) / 12) smear.push(`${r1(x)} ${r1(yAt(lowerLip, x) + 1)}`);

    const drops = [], shine = [];
    for (let i = 0; i < p.drips; i++) {
      const x = left + (right - left) * (p.drips === 1 ? 0.45 : (i + 0.15 + rand() * 0.7) / p.drips);
      const w = 1.4 + rand() * 0.6, b = w + 1.2; // stem half-width, bead radius
      const y0 = yAt(lowerLip, x) + 0.5;
      const room = yAt(jawline, Math.abs(x - cx)) - 4 - b - y0;
      const len = Math.max(3, Math.min(8 + rand() * 18, room));
      const y1 = y0 + len;
      drops.push(
        `M${r1(x - w)} ${r1(y0)} C${r1(x - w)} ${r1(y0 + len * 0.5)} ${r1(x - b)} ${r1(y1 - b * 1.5)} ${r1(x - b)} ${r1(y1)}` +
          ` A${r1(b)} ${r1(b)} 0 0 0 ${r1(x + b)} ${r1(y1)}` +
          ` C${r1(x + b)} ${r1(y1 - b * 1.5)} ${r1(x + w)} ${r1(y0 + len * 0.5)} ${r1(x + w)} ${r1(y0)} Z`,
      );
      shine.push(el("ellipse", { cx: r1(x - b * 0.35), cy: r1(y1 - b * 0.1), rx: r1(b * 0.3), ry: r1(b * 0.5), fill: "#ffffff", opacity: "0.35" }));
    }
    parts.push(el("path", { d: `M${smear.join(" L")}`, stroke: p.bloodColor, strokeWidth: "2.5", strokeLinecap: "round", fill: "none", opacity: "0.9" }));
    parts.push(el("path", { d: drops.join(" "), fill: p.bloodColor, stroke: mix(p.bloodColor, "#000000", 0.45), strokeWidth: "0.8" }));
    parts.push(...shine);
  }

  return parts;
}
