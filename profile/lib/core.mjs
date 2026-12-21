// Shared helpers: themes, colour maths, animation CSS, font embedding and the card wrapper.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

// ---------- themes ----------
export const THEMES = {
  // Monochrome "graphite": ink on paper in light mode, chalk on black in dark mode.
  // mono: logos and language dots are drawn in greyscale too.
  light: {
    name: 'light', mono: true,
    bg: '#FAFAFA', border: '#E4E4E7', text: '#0A0A0A', muted: '#6B6B70', tile: '#F3F3F4', other: '#D4D4D8',
    levels: ['#EBEBEC', '#C9C9CC', '#9A9A9F', '#55555A', '#141414'],
    accent: '#0A0A0A',
    // 7 shades for the portrait, highlights -> shadows
    avatar: ['#D9D9DC', '#B8B8BC', '#96969B', '#75757A', '#525257', '#2E2E32', '#0A0A0A'],
    glow: '#FAFAFA',
    shine: 0.6,
  },
  dark: {
    name: 'dark', mono: true,
    bg: '#0A0A0A', border: '#262628', text: '#FAFAFA', muted: '#A1A1A6', tile: '#121213', other: '#3F3F44',
    levels: ['#1A1A1C', '#3A3A3E', '#6B6B70', '#ABABB0', '#F5F5F5'],
    accent: '#EDEDED',
    avatar: ['#2A2A2D', '#444448', '#66666B', '#8A8A8F', '#B0B0B5', '#D6D6D9', '#FFFFFF'],
    glow: '#0A0A0A',
    shine: 0.55,
  },
};
export const accent = (t) => t.accent ?? t.levels[3];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// ---------- small utils ----------
export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
export const sha = (s) => createHash('sha1').update(String(s)).digest('hex');
export const r1 = (n) => Math.round(n * 10) / 10;
export const r2 = (n) => Math.round(n * 100) / 100;

export function rng(seed) {
  let a = parseInt(sha(seed).slice(0, 8), 16);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wrap(text, max) {
  const lines = [];
  let cur = '';
  for (const w of String(text).split(/\s+/)) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export const fmt = (n) => Number(n).toLocaleString('en-US');

// JetBrains Mono advance width is 0.6em.
export const textWidth = (s, size) => String(s).length * size * 0.6;

// ---------- animation ----------
// Each card loops: build (elements pop in with small delays), hold, clear, build again.
// Delays are shared classes so 1000+ squares don't each carry inline styles.
export function delays(q = 0.02) {
  const used = new Set();
  const d = (s) => {
    const n = Math.max(0, Math.round(s / q));
    used.add(n);
    return 'd' + n;
  };
  d.css = () =>
    [...used].sort((a, b) => a - b).map((n) => `.d${n}{animation-delay:${r2(n * q)}s}`).join('');
  return d;
}

// One looping keyframe set. Element with delay `d` is hidden until d, built by d+inDur,
// stays until d+outAt, then clears over outDur. T is the same for every element in a card,
// so the whole card stays in step.
export function loop(name, { T, outAt, inDur = 0.5, outDur = 0.45, hidden, shown, ease = 'cubic-bezier(.2,.8,.2,1)' }) {
  const p = (x) => r2((x / T) * 100) + '%';
  return (
    `@keyframes ${name}{0%{${hidden}}${p(inDur)},${p(outAt)}{${shown}}${p(outAt + outDur)},100%{${hidden}}}` +
    `.${name}{animation:${name} ${T}s ${ease} infinite both}`
  );
}

// When must everything start clearing, given the largest build delay in the card?
export const clearAt = (T, maxDelay, outDur = 0.45, gap = 0.35) => r2(T - outDur - maxDelay - gap);

// ---------- font ----------
const FONT_FILES = {
  400: new URL('../../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', import.meta.url),
  700: new URL('../../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2', import.meta.url),
};
const fontCache = {};
async function fontCss(chars) {
  const set = [...new Set(chars + ' ')].sort().join('');
  let css = '';
  for (const w of [400, 700]) {
    fontCache[w] ??= await readFile(FONT_FILES[w]);
    const sub = await subsetFont(fontCache[w], set, { targetFormat: 'woff2' });
    css += `@font-face{font-family:JBM;font-weight:${w};src:url(data:font/woff2;base64,${Buffer.from(sub).toString('base64')}) format('woff2')}`;
  }
  return css;
}

// ---------- card wrapper ----------
export function cardTitle(t, x, y, label, cmd = '', extra = '') {
  const lw = textWidth(label, 14);
  return (
    `<rect x="${x}" y="${y - 10}" width="10" height="10" rx="2" fill="${accent(t)}"/>` +
    `<text x="${x + 18}" y="${y}" font-size="14" class="b">${esc(label)}</text>` +
    (cmd ? `<text x="${r1(x + 18 + lw + 12)}" y="${y}" font-size="12" class="m">${esc(cmd)}${extra}</text>` : '')
  );
}

export async function finalize(card, t) {
  const { w, h, title, body, css = '', defs = '', sample = false } = card;
  const label = sample
    ? `<g><rect x="${w - 128}" y="16" width="108" height="22" rx="11" fill="none" stroke="${t.border}"/>` +
      `<text x="${w - 74}" y="31" font-size="11" text-anchor="middle" class="m">Sample data</text></g>`
    : '';
  const all = body + label;
  const chars = [...all.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
    .map((m) => unesc(m[1].replace(/<[^>]+>/g, '')))
    .join('');
  const font = await fontCss(chars);
  const base =
    `text{font-family:JBM,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;fill:${t.text}}` +
    `.m{fill:${t.muted}}.a{fill:${accent(t)}}.b{font-weight:700}` +
    `.tb{transform-box:fill-box;transform-origin:50% 50%}` +
    `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title">` +
    `<title id="title">${esc(title)}</title>` +
    `<style>${font}${base}${css}</style>` +
    (defs ? `<defs>${defs}</defs>` : '') +
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.bg}" stroke="${t.border}"/>` +
    all +
    `</svg>`
  );
}
