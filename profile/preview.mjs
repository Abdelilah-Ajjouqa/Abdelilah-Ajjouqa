// Local preview: every card in light and dark, side by side, at GitHub's README width.
// Run: node profile/preview.mjs  then open http://localhost:4173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, normalize } from 'node:path';
import { layout } from './lib/layout.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT ?? 4173);

async function page() {
  const config = JSON.parse(await readFile(join(root, 'profile/config.json'), 'utf8'));
  const col = (th, bg, fg) => {
    const rows = layout(config, {})
      .map((row) => `<p align="center">${row.items
        .map((it) => {
          const img = `<img src="/profile/cards/${it.file}-${th}.svg" width="${row.width}" alt="${it.file}">`;
          return it.href ? `<a href="${it.href}" target="_blank">${img}</a>` : img;
        })
        .join(' ')}</p>`)
      .join('');
    return `<section style="background:${bg};color:${fg}"><h2>${th}</h2><div class="readme">${rows}</div></section>`;
  };
  return `<!doctype html><html><head><meta charset="utf-8"><title>Profile cards preview</title>
<style>
body{margin:0;font:14px system-ui,sans-serif;display:flex;flex-wrap:wrap}
section{flex:1 1 900px;padding:24px 0 48px;min-width:0}
h2{margin:0 auto 12px;width:min(880px,94%);font-weight:600;text-transform:capitalize}
.readme{width:min(880px,94%);margin:0 auto;padding:16px 24px;box-sizing:border-box;border:1px solid #8884;border-radius:6px}
.readme p{margin:0 0 8px}
</style></head><body>${col('dark', '#0d1117', '#e6edf3')}${col('light', '#ffffff', '#1f2328')}</body></html>`;
}

createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(await page());
    }
    const file = normalize(join(root, url));
    if (!file.startsWith(join(root, 'profile', 'cards'))) throw new Error('not allowed');
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(port, () => console.log(`Preview: http://localhost:${port}`));
