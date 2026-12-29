import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const p = (...a) => path.join(ROOT, ...a);

export async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(p(file), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT' && fallback !== undefined) return fallback; throw e; }
}
export async function writeJson(file, data) {
  await fs.mkdir(path.dirname(p(file)), { recursive: true });
  await fs.writeFile(p(file), JSON.stringify(data, null, 1) + '\n');
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function get(url, { headers = {}, tries = 3, timeout = 20000 } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'xgame-crawler/1.0', ...headers }, signal: AbortSignal.timeout(timeout) });
      if (r.ok) return r;
      last = new Error(`HTTP ${r.status} ${url}`); last.status = r.status;
      if (r.status !== 429 && r.status < 500) throw last;
    } catch (e) { last = e; if (e.status && e.status !== 429 && e.status < 500) throw e; }
    await sleep(1500 * (i + 1));
  }
  throw last;
}

export async function pool(items, n, fn) {
  const q = items.map((x, i) => [x, i]); const out = new Array(items.length);
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (q.length) { const [x, i] = q.shift(); out[i] = await fn(x, i); }
  }));
  return out;
}

export const statusId = u => (u || '').match(/(?:x|twitter)\.com\/[^/]+\/status\/(\d+)/)?.[1] || null;
export const handleOf = u => (u || '').match(/(?:x|twitter)\.com\/([^/?#]+)/)?.[1] || null;

export function slugify(s) {
  return (s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');
}

// Only plain https links ever reach the page.
export function safeUrl(u) {
  try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch { return null; }
}

// Same game listed twice (http/https, trailing slash, tracking query) → same key.
export function playKey(u) {
  try { const x = new URL(u); return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, ''); } catch { return u; }
}

const strip = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

export const parsers = {
  'cases-jsonl': (text, model) => text.split('\n').filter(l => l.trim()).map(l => JSON.parse(l)).map(c => ({
    postId: statusId(c.post), post: c.post, play: c.play, model, title: c.title, summary: c.summary, type: c.type,
    stack: c.stack || [], author: c.author, authorUrl: c.authorUrl, posted: c.posted, likes: c.likes || 0
  })),
  'usecases-json': (text, model) => JSON.parse(text).map(c => ({
    postId: statusId(c.url), post: c.url, play: c.demo_url, model, title: c.title, summary: c.notes, summaryZh: c.notes_zh || '',
    type: c.category, stack: [], author: (c.author || '').replace(/^@/, ''), authorUrl: c.author ? `https://x.com/${c.author.replace(/^@/, '')}` : null, likes: c.likes || 0
  })),
  'vibegamer-readme': (text, model) => [...text.matchAll(/<td width="50%" valign="top">([\s\S]*?)<\/td>/g)].map(([, td]) => {
    const name = td.match(/<b><a href="[^"]+">([\s\S]*?)<\/a><\/b>/)?.[1];
    const post = td.match(/<a href="([^"]+)">post<\/a>/)?.[1];
    const like = td.match(/❤ ([\d.]+)(K?)/);
    const by = td.match(/by <a href="([^"]+)">([\s\S]*?)<\/a>/);
    if (!name || !post) return null;
    return {
      postId: statusId(post), post, play: td.match(/<a href="([^"]+)">▶ Play/)?.[1], model, title: strip(name),
      summary: strip(td.match(/<sub>([\s\S]*?)<\/sub>/)?.[1] || ''), stack: [], author: by ? strip(by[2]) : '', authorUrl: by?.[1],
      likes: like ? Math.round(parseFloat(like[1]) * (like[2] ? 1000 : 1)) : 0
    };
  }).filter(Boolean)
};

// Chinese titles/summaries live in the lists' localized markdown, keyed by the X post id.
export function parseZh(md) {
  const out = {};
  for (const m of md.matchAll(/\*\*\[([^\]]+)\]\([^)]*\)\*\*([\s\S]*?)(?=\n- \*\*|\n\n|$)/g)) {
    const id = statusId(m[2]); if (!id) continue;
    out[id] = { title: m[1], summary: strip((m[2].split('<br>')[1] || '').trim()) };
  }
  return out;
}

// Cut the black bars that films put above and below the picture. Dark scenes without matching bars stay as they are.
export async function unbar(png) {
  const { default: sharp } = await import('sharp');
  const { width, height } = await sharp(png).metadata(), N = 108;
  const px = await sharp(png).greyscale().resize(64, N, { fit: 'fill', kernel: 'nearest' }).raw().toBuffer();
  const black = y => px.subarray(y * 64, y * 64 + 64).every(v => v < 14);
  let top = 0, low = 0; while (top < N && black(top)) top++; while (low < N - top && black(N - 1 - low)) low++;
  if (Math.min(top, low) < 4 || Math.abs(top - low) > 3 || top + low > N * 0.45) return png;
  const cut = Math.ceil((Math.max(top, low) + 1) * height / N);
  return sharp(png).extract({ left: 0, top: cut, width, height: height - 2 * cut }).png().toBuffer();
}
