// 5x7 pixel font for the header name, plus logos (simple-icons, with line-icon fallbacks).
import * as simpleIcons from 'simple-icons';

const F = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110', J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111', 3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  '-': '00000 00000 00000 11111 00000 00000 00000', ' ': '00000 00000 00000 00000 00000 00000 00000',
};

// Returns a set of "row,col" strings that are lit, and the width in columns.
export function pixelText(text) {
  const lit = new Set();
  const chars = [...String(text).toUpperCase()];
  chars.forEach((ch, i) => {
    const rows = (F[ch] ?? F[' ']).split(' ');
    rows.forEach((row, r) => [...row].forEach((bit, c) => bit === '1' && lit.add(`${r},${i * 6 + c}`)));
  });
  return { lit, cols: chars.length * 6 - 1, rows: 7 };
}

const BY_SLUG = new Map(Object.values(simpleIcons).filter((i) => i && i.slug).map((i) => [i.slug, i]));

// Line icons on a 24x24 box for tools/brands simple-icons doesn't carry.
const LINE = {
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 10.5v6M7.5 7.5v.01M11.5 16.5v-6M11.5 13c0-1.7 1-2.6 2.4-2.6s2.1.9 2.1 2.6v3.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
};

// Draws an icon of `size` px at (x, y). Brand colour unless it would vanish on `against`.
export function icon(slug, x, y, size, t, against, contrastFn) {
  const si = BY_SLUG.get(slug);
  const s = size / 24;
  if (si) {
    let fill = t.mono ? t.text : '#' + si.hex;
    if (contrastFn(fill, against) < 1.7) fill = t.text;
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${si.path}" fill="${fill}"/></g>`;
  }
  const body = LINE[slug] ?? LINE.code;
  return (
    `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${t.levels[3]}" ` +
    `stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</g>`
  );
}

export const LANG_COLORS = {
  TypeScript: '#3178C6', JavaScript: '#F1E05A', Dart: '#00B4AB', PHP: '#4F5D95', Blade: '#F7523F',
  Python: '#3572A5', HTML: '#E34C26', CSS: '#663399', C: '#555555', Hack: '#878787', Lua: '#000080',
  Shell: '#89E051', Vue: '#41B883', Java: '#B07219', Kotlin: '#A97BFF', Swift: '#F05138',
};
