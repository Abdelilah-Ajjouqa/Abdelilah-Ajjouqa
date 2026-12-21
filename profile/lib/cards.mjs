// Every card: a function (ctx, theme) -> { w, h, title, body, css, defs, sample }.
import {
  accent, contrast, esc, sha, r1, r2, rng, wrap, fmt, textWidth,
  delays, loop, clearAt, cardTitle,
} from './core.mjs';
import { pixelText, icon, LANG_COLORS } from './glyphs.mjs';

const POP = { hidden: 'opacity:0;transform:scale(.25)', shown: 'opacity:1;transform:none' };
const FADE = { hidden: 'opacity:0;transform:translateY(8px)', shown: 'opacity:1;transform:none' };
const FULL = 1280, HALF = 630;

// ---------------------------------------------------------------- 1. header
export function header({ config, avatar }, t) {
  const W = FULL, H = 420, T = 13;
  const D = delays();
  let body = '';

  // portrait: 40x40 squares, background squares stay, subject squares ripple in diagonally
  const { N, cells } = avatar;
  const pitch = 9, sz = 7.6, ox = 40, oy = 30;
  let base = '', face = '';
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const x = ox + c * pitch, y = oy + r * pitch;
      base += `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" rx="1.6"/>`;
      const v = cells[r * N + c];
      if (v == null) continue;
      const k = Math.round((t.name === 'dark' ? v : 1 - v) * 6);
      face += `<rect class="av tb ${D(0.1 + ((r + c) / (2 * N)) * 1.5)}" x="${x}" y="${y}" width="${sz}" height="${sz}" rx="1.6" fill="${t.avatar[k]}"/>`;
    }
  }
  body += `<g fill="${t.levels[0]}">${base}</g>${face}`;

  // name: a random contribution graph that resolves into the name, left to right
  const name = config.header.name;
  const { lit, cols: ncols } = pixelText(name);
  const padX = 1, padY = 2, cols = ncols + padX * 2, rows = 7 + padY * 2;
  const gx = 440, gw = W - gx - 40;
  const p = Math.min(gw / cols, 20), cs = p * 0.84;
  const gy = 40;
  const rand = rng(config.username + name);
  let cellsBase = '', noise = '', nameCells = '', clip = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = r1(gx + c * p), y = r1(gy + r * p);
      const on = lit.has(`${r - padY},${c - padX}`);
      const q = rand();
      const lvl = q < 0.42 ? 0 : q < 0.72 ? 1 : q < 0.9 ? 2 : 3;
      const d = 0.5 + (c / cols) * 1.6;
      cellsBase += `<rect x="${x}" y="${y}" width="${r1(cs)}" height="${r1(cs)}" rx="2.4"/>`;
      noise += `<rect class="nz ${D(d)}" opacity="0" x="${x}" y="${y}" width="${r1(cs)}" height="${r1(cs)}" rx="2.4" fill="${t.levels[lvl]}"/>`;
      if (on) {
        nameCells += `<rect class="nm tb ${D(d + 0.05)}" x="${x}" y="${y}" width="${r1(cs)}" height="${r1(cs)}" rx="2.4"/>`;
        clip += `<rect x="${x}" y="${y}" width="${r1(cs)}" height="${r1(cs)}" rx="2.4"/>`;
      }
    }
  }
  const gridW = cols * p, gridH = rows * p;
  body += `<g fill="${t.levels[0]}">${cellsBase}</g>${noise}<g fill="${accent(t)}">${nameCells}</g>`;
  body += `<g clip-path="url(#nameclip)"><rect class="sw" x="${gx - 220}" y="${gy}" width="200" height="${r1(gridH)}" fill="url(#shine)"/></g>`;

  // role, tagline, location
  const ty = gy + gridH + 52;
  body +=
    `<g class="fd tb ${D(2.0)}"><text x="${gx + 2}" y="${r1(ty)}" font-size="24" class="b">${esc(config.header.role)}</text></g>` +
    `<g class="fd tb ${D(2.15)}"><text x="${gx + 2}" y="${r1(ty + 32)}" font-size="14" class="m">${esc(config.header.tagline ?? '')}</text></g>` +
    `<g class="fd tb ${D(2.3)}"><rect x="${gx + 2}" y="${r1(ty + 56)}" width="9" height="9" rx="2" fill="${accent(t)}"/>` +
    `<text x="${gx + 20}" y="${r1(ty + 65)}" font-size="14">${esc(config.header.location)}</text></g>`;

  const out = clearAt(T, 2.3);
  const css =
    loop('av', { T, outAt: out, ...POP }) +
    loop('nz', { T, outAt: out, hidden: 'opacity:1', shown: 'opacity:0', ease: 'ease' }) +
    loop('nm', { T, outAt: out, hidden: 'opacity:0;transform:scale(.4)', shown: 'opacity:1;transform:none' }) +
    loop('fd', { T, outAt: out, ...FADE }) +
    `@keyframes sw{0%,25%{transform:translateX(0)}42%,100%{transform:translateX(${r1(gridW + 240)}px)}}` +
    `.sw{animation:sw ${T}s cubic-bezier(.4,0,.2,1) infinite}` +
    D.css();
  const defs =
    `<linearGradient id="shine" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset=".5" stop-color="#fff" stop-opacity="${t.shine}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="nameclip">${clip}</clipPath>`;
  return {
    w: W, h: H, body, css, defs,
    title: `${config.header.name}: ${config.header.role}, ${config.header.location}. Avatar drawn in squares.`,
  };
}

// ---------------------------------------------------------------- 2. about
export function about({ config }, t) {
  const W = FULL, T = 12, D = delays();
  const lines = config.about;
  const top = 92, gap = 34, gx = 52;
  const H = top + (lines.length - 1) * gap + 44;
  let body = cardTitle(t, 40, 48, 'about', 'git log --graph');
  const step = 0.32, first = 0.3;
  const L = r1((lines.length - 1) * gap);
  body += `<path class="br" d="M${gx} ${top} V${top + L}" stroke="${accent(t)}" stroke-width="2.5" stroke-dasharray="${L}" stroke-dashoffset="0" fill="none"/>`;
  lines.forEach((ln, i) => {
    const y = top + i * gap;
    const node =
      i === 0
        ? `<rect x="${gx - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${t.bg}" stroke="${accent(t)}" stroke-width="2.2"/>`
        : `<rect x="${gx - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${accent(t)}"/>`;
    body += `<g class="pp tb ${D(first + i * step)}">${node}</g>`;
    const hash = sha(ln.msg).slice(0, 7);
    const head = i === 0 ? `<tspan class="a b">(HEAD -&gt; main)</tspan> ` : '';
    body +=
      `<g class="sl ${D(first + i * step + 0.05)}">` +
      `<text x="${gx + 26}" y="${y + 5}" font-size="14"><tspan class="m">${hash}</tspan> ${head}${esc(ln.msg)}</text>` +
      `<text x="${W - 40}" y="${y + 5}" font-size="12" text-anchor="end" class="m">${esc(ln.when)}</text></g>`;
  });
  const maxD = first + (lines.length - 1) * step + 0.05;
  const out = clearAt(T, maxD);
  const css =
    loop('pp', { T, outAt: out, ...POP }) +
    loop('sl', { T, outAt: out, hidden: 'opacity:0;transform:translateX(-10px)', shown: 'opacity:1;transform:none' }) +
    `@keyframes br{0%,${r2((first / T) * 100)}%{stroke-dashoffset:${L}}${r2(((maxD + 0.3) / T) * 100)}%,${r2((out / T) * 100)}%{stroke-dashoffset:0}${r2(((out + 0.45) / T) * 100)}%,100%{stroke-dashoffset:${L}}}` +
    `.br{animation:br ${T}s linear infinite}` +
    D.css();
  return {
    w: W, h: H, body, css,
    title: 'About, as a git log: ' + lines.map((l) => `${l.msg} (${l.when})`).join('; '),
  };
}

// ---------------------------------------------------------------- 3. stack
export function stack({ config }, t) {
  const W = FULL, T = 12, D = delays();
  const items = config.stack.slice(0, 16);
  const per = 8, gap = 14, ox = 40, oy = 76;
  const tw = (W - ox * 2 - gap * (per - 1)) / per, th = 112;
  const rows = Math.ceil(items.length / per);
  const H = oy + rows * th + (rows - 1) * gap + 36;
  let body = cardTitle(t, 40, 48, 'stack', `ls ~/stack | wc -l`, `  ${items.length}`);
  items.forEach((it, i) => {
    const x = r1(ox + (i % per) * (tw + gap)), y = oy + Math.floor(i / per) * (th + gap);
    body +=
      `<g transform="translate(${x} ${y})"><g class="fl tb ${D(0.2 + i * 0.1)}">` +
      `<rect x="0" y="0" width="${r1(tw)}" height="${th}" rx="10" fill="${t.tile}" stroke="${t.border}"/>` +
      icon(it.icon, r1(tw / 2 - 19), 20, 38, t, t.tile, contrast) +
      `<text x="${r1(tw / 2)}" y="${th - 20}" font-size="12" text-anchor="middle" class="b">${esc(it.name)}</text>` +
      `</g></g>`;
  });
  const out = clearAt(T, 0.2 + (items.length - 1) * 0.1);
  const css = loop('fl', { T, outAt: out, hidden: 'opacity:0;transform:scaleX(0)', shown: 'opacity:1;transform:none' }) + D.css();
  return { w: W, h: H, body, css, title: 'Stack: ' + items.map((i) => i.name).join(', ') };
}

// ---------------------------------------------------------------- 4. stats
export function stats({ data }, t) {
  const W = HALF, H = 360, T = 12, D = delays();
  const s = data.totals;
  const vals = [
    ['commits', s.commits], ['PRs', s.prs], ['issues', s.issues], ['stars', s.stars], ['repos', s.repos],
  ];
  const maxB = 11, bh = 13, bp = 17, base = 292;
  const top = Math.log10(Math.max(...vals.map((v) => v[1])) + 1) || 1;
  const colW = (W - 80) / vals.length, tw = 46;
  let body = cardTitle(t, 40, 48, 'stats', 'gh api user');
  body += `<rect x="40" y="${base + 6}" width="${W - 80}" height="1" fill="${t.border}"/>`;
  let maxD = 0;
  vals.forEach(([label, v], j) => {
    const nb = v > 0 ? Math.max(1, Math.round((maxB * Math.log10(v + 1)) / top)) : 0;
    const x = r1(40 + j * colW + (colW - tw) / 2), cx = r1(40 + j * colW + colW / 2);
    for (let k = 0; k < nb; k++) {
      const f = (k + 1) / nb;
      const fill = f > 0.8 ? t.levels[4] : f > 0.4 ? t.levels[3] : t.levels[2];
      const d = 0.2 + j * 0.2 + k * 0.06;
      maxD = Math.max(maxD, d);
      body += `<rect class="dr ${D(d)}" x="${x}" y="${base - (k + 1) * bp + 4}" width="${tw}" height="${bh}" rx="3" fill="${fill}"/>`;
    }
    const nd = 0.2 + j * 0.2 + nb * 0.06 + 0.1;
    maxD = Math.max(maxD, nd);
    body +=
      `<g class="fd tb ${D(nd)}"><text x="${cx}" y="${base - nb * bp - 8}" font-size="18" text-anchor="middle" class="b">${fmt(v)}</text></g>` +
      `<text x="${cx}" y="${base + 30}" font-size="12" text-anchor="middle" class="m">${label}</text>`;
  });
  const out = clearAt(T, maxD);
  const css =
    loop('dr', { T, outAt: out, hidden: 'opacity:0;transform:translateY(-46px)', shown: 'opacity:1;transform:none', ease: 'cubic-bezier(.3,1.4,.5,1)' }) +
    loop('fd', { T, outAt: out, ...FADE }) +
    D.css();
  return {
    w: W, h: H, body, css, sample: data.sample,
    title: 'GitHub stats: ' + vals.map(([l, v]) => `${fmt(v)} ${l}`).join(', '),
  };
}

// ---------------------------------------------------------------- 5. languages
export function languages({ data }, t) {
  const W = HALF, H = 360, T = 12, D = delays();
  const langs = data.languages;
  const total = langs.reduce((a, l) => a + l.size, 0) || 1;
  let parts = langs.slice(0, 4).map((l) => ({ name: l.name, v: (l.size / total) * 100 }));
  const rest = 100 - parts.reduce((a, p) => a + p.v, 0);
  if (rest > 0.5) parts.push({ name: 'Other', v: rest });
  // largest remainder so the squares add up to exactly 100
  parts.forEach((p) => (p.n = Math.floor(p.v)));
  let left = 100 - parts.reduce((a, p) => a + p.n, 0);
  [...parts].sort((a, b) => (b.v - b.n) - (a.v - a.n)).forEach((p) => left-- > 0 && p.n++);
  parts = parts.filter((p) => p.n > 0);
  const colors = t.mono
    ? [t.levels[4], t.levels[3], t.levels[2], t.levels[1]] // biggest language = strongest shade
    : [t.levels[3], t.levels[t.name === 'dark' ? 4 : 2], t.levels[t.name === 'dark' ? 2 : 4], t.levels[1], t.border];
  parts.forEach((p, i) => (p.color = p.name === "Other" ? t.other : colors[i]));

  let body = cardTitle(t, 40, 48, 'languages', 'linguist --breakdown');
  const gx = 40, gy = 78, pitch = 25, cs = 21;
  let i = 0;
  for (const p of parts) {
    for (let k = 0; k < p.n; k++, i++) {
      const r = Math.floor(i / 10), c = i % 10;
      body += `<rect class="pp tb ${D(0.2 + i * 0.022)}" x="${gx + c * pitch}" y="${gy + r * pitch}" width="${cs}" height="${cs}" rx="4" fill="${p.color}"/>`;
    }
  }
  parts.forEach((p, j) => {
    const y = 104 + j * 36;
    body +=
      `<g class="fd tb ${D(0.4 + j * 0.15)}"><rect x="320" y="${y - 12}" width="14" height="14" rx="3" fill="${p.color}"/>` +
      `<text x="344" y="${y}" font-size="14" class="b">${esc(p.name)}</text>` +
      `<text x="${W - 40}" y="${y}" font-size="13" text-anchor="end" class="m">${p.n}%</text></g>`;
  });
  body += `<text x="320" y="${gy + 250}" font-size="11" class="m">1 square = 1% of code</text>`;
  const out = clearAt(T, 0.2 + 99 * 0.022);
  const css = loop('pp', { T, outAt: out, ...POP }) + loop('fd', { T, outAt: out, ...FADE }) + D.css();
  return {
    w: W, h: H, body, css, sample: data.sample,
    title: 'Languages: ' + parts.map((p) => `${p.name} ${p.n}%`).join(', '),
  };
}

// ---------------------------------------------------------------- 6. streak
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (iso) => {
  const d = new Date(iso + 'T00:00:00Z');
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

export function streaks(days) {
  // longest: max run of count>0; current: run ending today (or yesterday if today is still empty)
  let best = { len: 0, start: null, end: null }, run = 0, runStart = null;
  days.forEach((d) => {
    if (d.count > 0) {
      if (run === 0) runStart = d.date;
      run++;
      if (run > best.len) best = { len: run, start: runStart, end: d.date };
    } else run = 0;
  });
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let cur = { len: 0, start: null, end: null };
  if (i >= 0 && days[i].count > 0) {
    cur.end = days[i].date;
    while (i >= 0 && days[i].count > 0) { cur.len++; cur.start = days[i].date; i--; }
  }
  return { longest: best, current: cur };
}

export function streak({ data }, t) {
  const W = FULL, H = 282, T = 14, D = delays();
  const days = data.calendar.days;
  const { longest, current } = streaks(days);
  const x0 = 80, y0 = 100, p = 15, cs = 12;
  const first = new Date(days[0].date + 'T00:00:00Z');
  const startOffset = first.getUTCDay(); // Sunday = 0, like GitHub
  let body = cardTitle(t, 40, 48, 'streak', "git log --since='1 year ago'");
  ['Mon', 'Wed', 'Fri'].forEach((l, k) =>
    (body += `<text x="40" y="${y0 + (k * 2 + 1) * p + 10}" font-size="11" class="m">${l}</text>`));
  let lastMonth = -1, lastLabelW = -9, cellsSvg = '', hi = '';
  // mono: dim the year so the streak reads as the only solid squares
  const hiStyle = t.mono ? `fill="${accent(t)}"` : `fill="${t.levels[3]}" stroke="${t.glow}" stroke-width="1.3"`;
  const inLongest = (iso) => longest.len && iso >= longest.start && iso <= longest.end;
  const stepS = longest.len ? Math.min(0.09, 3.2 / longest.len) : 0;
  let hiIdx = 0, maxW = 0;
  days.forEach((d, idx) => {
    const k = idx + startOffset, w = Math.floor(k / 7), dow = k % 7;
    maxW = Math.max(maxW, w);
    const x = x0 + w * p, y = y0 + dow * p;
    const m = new Date(d.date + 'T00:00:00Z').getUTCMonth();
    if (m !== lastMonth && dow === 0 || (idx === 0 && m !== lastMonth)) {
      if (w - lastLabelW >= 3) {
        body += `<text x="${x}" y="${y0 - 10}" font-size="11" class="m">${MONTHS[m]}</text>`;
        lastLabelW = w;
      }
      lastMonth = m;
    }
    cellsSvg += `<rect class="cf ${D(0.1 + w * 0.014)}" x="${x}" y="${y}" width="${cs}" height="${cs}" rx="2.5" fill="${t.levels[d.level]}"/>`;
    if (inLongest(d.date)) {
      hi += `<rect class="sk tb ${D(1.0 + hiIdx * stepS)}" x="${x}" y="${y}" width="${cs}" height="${cs}" rx="2.5" ${hiStyle}/>`;
      hiIdx++;
    }
  });
  body += (t.mono ? `<g opacity=".42">${cellsSvg}</g>` : cellsSvg) + hi;
  // legend under the graph
  const ly = y0 + 7 * p + 22, lx = x0 + (maxW + 1) * p - 5 * p - 70;
  body += `<rect x="${x0}" y="${ly}" width="${cs}" height="${cs}" rx="2.5" ${hiStyle}/>` +
    `<text x="${x0 + 20}" y="${ly + 10}" font-size="11" class="m">longest streak</text>` +
    `<text x="${lx}" y="${ly + 10}" font-size="11" class="m">Less</text>` +
    `<g opacity="${t.mono ? 0.42 : 1}">` +
    t.levels.map((c, k) => `<rect x="${lx + 36 + k * p}" y="${ly}" width="${cs}" height="${cs}" rx="2.5" fill="${c}"/>`).join('') +
    `</g>` +
    `<text x="${lx + 36 + 5 * p + 6}" y="${ly + 10}" font-size="11" class="m">More</text>`;

  // numbers on the right
  const rx = 940;
  const range = (s) => (s.len ? `${short(s.start)} – ${short(s.end)}` : 'no streak yet');
  const plural = (n) => `${fmt(n)} day${n === 1 ? '' : 's'}`;
  body +=
    `<g class="fd tb ${D(0.3)}"><text x="${rx}" y="96" font-size="12" class="m">total contributions, past year</text>` +
    `<text x="${rx}" y="132" font-size="32" class="b a">${fmt(data.calendar.total)}</text></g>` +
    `<g class="fd tb ${D(0.5)}"><text x="${rx}" y="170" font-size="12" class="m">current streak</text>` +
    `<text x="${rx}" y="194" font-size="18"><tspan class="b">${plural(current.len)}</tspan><tspan class="m" font-size="12" dx="12">${range(current)}</tspan></text></g>` +
    `<g class="fd tb ${D(0.7)}"><text x="${rx}" y="228" font-size="12" class="m">longest streak</text>` +
    `<text x="${rx}" y="252" font-size="18"><tspan class="b">${plural(longest.len)}</tspan><tspan class="m" font-size="12" dx="12">${range(longest)}</tspan></text></g>`;

  const maxD = Math.max(1.0 + Math.max(0, hiIdx - 1) * stepS, 0.1 + maxW * 0.014);
  const out = clearAt(T, maxD);
  const css =
    loop('cf', { T, outAt: out, hidden: 'opacity:0', shown: 'opacity:1', ease: 'ease' }) +
    loop('sk', { T, outAt: out, hidden: 'opacity:0;transform:scale(.3)', shown: 'opacity:1;transform:none' }) +
    loop('fd', { T, outAt: out, ...FADE }) +
    D.css();
  return {
    w: W, h: H, body, css, sample: data.sample,
    title: `Contributions: ${fmt(data.calendar.total)} in the past year. Current streak ${plural(current.len)}, longest streak ${plural(longest.len)} (${range(longest)}).`,
  };
}

// ---------------------------------------------------------------- 7. projects
export function projectsHead({ config }, t) {
  const W = FULL, H = 84, T = 12, D = delays();
  let body = cardTitle(t, 40, 50, 'projects', 'ls ~/repos', `  ${config.projects.length}`);
  const rand = rng('projects' + config.username);
  for (let i = 0; i < 24; i++) {
    const lvl = 1 + Math.floor(rand() * 4);
    body += `<rect class="pp tb ${D(0.2 + i * 0.05)}" x="${W - 40 - (24 - i) * 15 + 3}" y="34" width="12" height="12" rx="2.5" fill="${t.levels[lvl]}"/>`;
  }
  const css = loop('pp', { T, outAt: clearAt(T, 0.2 + 23 * 0.05), ...POP }) + D.css();
  return { w: W, h: H, body, css, title: 'Projects' };
}

export function project(p, idx, config, t) {
  const W = HALF, H = 200, T = 12, D = delays();
  const rand = rng(p.name);
  let body = '';
  // little 3x3 "repo" mark made of squares
  for (let i = 0; i < 9; i++) {
    const lvl = 1 + Math.floor(rand() * 4);
    body += `<rect class="pp tb ${D(0.1 + i * 0.05)}" x="${40 + (i % 3) * 8}" y="${34 + Math.floor(i / 3) * 8}" width="6.5" height="6.5" rx="1.5" fill="${t.levels[lvl]}"/>`;
  }
  body += `<g class="fd tb ${D(0.4)}"><text x="78" y="56" font-size="19" class="b">${esc(p.name)}</text></g>`;
  // arrow, top right
  body += `<g class="fd tb ${D(0.4)}" fill="none" stroke="${t.muted}" stroke-width="1.8" stroke-linecap="round"><path d="M${W - 52} 52 l12 -12 M${W - 50} 40 h10 v10"/></g>`;
  wrap(p.description, 68).slice(0, 3).forEach((ln, i) => {
    body += `<g class="fd tb ${D(0.55 + i * 0.1)}"><text x="40" y="${92 + i * 21}" font-size="13" class="m">${esc(ln)}</text></g>`;
  });
  const by = 168;
  const lc = t.mono ? t.muted : p.color ?? LANG_COLORS[p.language] ?? t.muted;
  let x = 40;
  body += `<g class="fd tb ${D(0.9)}"><circle cx="${x + 6}" cy="${by - 4}" r="6" fill="${lc}"/><text x="${x + 18}" y="${by}" font-size="12">${esc(p.language)}</text></g>`;
  x += 18 + textWidth(p.language, 12) + 18;
  (p.tags ?? []).slice(0, 3).forEach((tag, i) => {
    const tw = textWidth(tag, 11) + 20;
    body +=
      `<g class="fd tb ${D(1.0 + i * 0.1)}"><rect x="${r1(x)}" y="${by - 16}" width="${r1(tw)}" height="22" rx="11" fill="none" stroke="${t.border}"/>` +
      `<text x="${r1(x + tw / 2)}" y="${by - 1}" font-size="11" text-anchor="middle" class="a">${esc(tag)}</text></g>`;
    x += tw + 8;
  });
  const out = clearAt(T, 1.2);
  const css = loop('pp', { T, outAt: out, ...POP }) + loop('fd', { T, outAt: out, ...FADE }) + D.css();
  return {
    w: W, h: H, body, css,
    title: `${p.name}: ${p.description} (${p.language})`,
  };
}

// ---------------------------------------------------------------- 8. links
export function linkButton(l, t) {
  const W = 300, H = 84, T = 12, D = delays();
  let body =
    `<g class="pp tb ${D(0.2)}">${icon(l.icon, 26, 28, 28, t, t.bg, contrast)}</g>` +
    `<g class="fd tb ${D(0.35)}"><text x="70" y="${l.sub ? 41 : 48}" font-size="16" class="b">${esc(l.name)}</text>` +
    (l.sub ? `<text x="70" y="60" font-size="11" class="m">${esc(l.sub)}</text>` : '') + `</g>`;
  body += `<g class="fd tb ${D(0.45)}" fill="none" stroke="${accent(t)}" stroke-width="1.8" stroke-linecap="round"><path d="M${W - 36} 48 l10 -10 M${W - 34} 38 h8 v8"/></g>`;
  const out = clearAt(T, 0.45);
  const css = loop('pp', { T, outAt: out, ...POP }) + loop('fd', { T, outAt: out, ...FADE }) + D.css();
  return { w: W, h: H, body, css, title: `${l.name}${l.sub ? ': ' + l.sub : ''}` };
}

// ---------------------------------------------------------------- 9. footer
export function footer({ config }, t) {
  const W = FULL, H = 172, T = 12, D = delays();
  const cmd = 'git push origin main';
  const cw = textWidth('$ ' + cmd, 15);
  let body =
    `<defs><clipPath id="type"><rect class="ty" x="40" y="30" width="${r1(cw + 4)}" height="26"/></clipPath></defs>` +
    `<g clip-path="url(#type)"><text x="40" y="50" font-size="15"><tspan class="a b">$</tspan> ${cmd}</text></g>`;
  const label = 'Writing objects: ';
  const bx = 40 + textWidth(label, 13), by = 74, n = 40, bp = 14;
  body += `<g class="fd tb ${D(1.2)}"><text x="40" y="${by + 11}" font-size="13" class="m">${label}</text></g>`;
  for (let i = 0; i < n; i++) {
    body += `<rect x="${r1(bx + i * bp)}" y="${by}" width="11" height="11" rx="2" fill="${t.levels[0]}"/>`;
    body += `<rect class="pp tb ${D(1.3 + i * 0.05)}" x="${r1(bx + i * bp)}" y="${by}" width="11" height="11" rx="2" fill="${t.levels[i === n - 1 ? 4 : 3]}"/>`;
  }
  body += `<g class="fd tb ${D(3.35)}"><text x="${r1(bx + n * bp + 10)}" y="${by + 11}" font-size="13">100%, done.</text></g>`;
  body +=
    `<g class="fd tb ${D(3.6)}"><text x="40" y="122" font-size="13" class="m">To github.com/${esc(config.username)}/${esc(config.username)}.git</text></g>` +
    `<g class="fd tb ${D(3.8)}"><text x="40" y="146" font-size="14" class="b a">Everything up-to-date</text></g>`;
  const out = clearAt(T, 3.8);
  const css =
    loop('ty', { T, outAt: out, inDur: 1.0, hidden: 'transform:scaleX(0)', shown: 'transform:none', ease: `steps(${cmd.length + 2},end)` }) +
    `.ty{transform-box:fill-box;transform-origin:0 0}` +
    loop('pp', { T, outAt: out, ...POP }) + loop('fd', { T, outAt: out, ...FADE }) + D.css();
  return { w: W, h: H, body, css, title: 'git push origin main: Everything up-to-date' };
}
