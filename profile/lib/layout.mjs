// What goes in the README, in order. Used by render.mjs (README.md) and preview.mjs (local page).
// Each row: { width, items: [{ file, alt, href? }] }
export function layout(config, alts) {
  const a = (file) => alts[file] ?? file;
  const card = (file, href) => ({ file, alt: a(file), href });
  return [
    { width: '100%', items: [card('header')] },
    { width: '100%', items: [card('about')] },
    { width: '100%', items: [card('stack')] },
    { width: '49%', items: [card('stats'), card('languages')] },
    { width: '100%', items: [card('streak')] },
    { width: '100%', items: [card('projects')] },
    { width: '49%', items: config.projects.slice(0, 2).map((p, i) => card(`project-${i + 1}`, p.url)) },
    { width: '49%', items: config.projects.slice(2, 4).map((p, i) => card(`project-${i + 3}`, p.url)) },
    { width: '23%', items: config.links.map((l, i) => card(`link-${i + 1}`, l.url)) },
    { width: '100%', items: [card('footer')] },
  ];
}
