// data/catalog.json + data/probes.json → site/data/games.json (only what the page needs)
import fs from 'node:fs/promises';
import { p, readJson, writeJson } from './lib.mjs';

const { games, updatedAt } = await readJson('data/catalog.json');
const probes = await readJson('data/probes.json', {});
const has = f => fs.access(p('site', f)).then(() => true, () => false);
const GENRES = new Set(['action', 'shooter', 'racing', 'rpg', 'simulation', 'sports', 'platformer', 'puzzle', 'strategy', 'fighting', 'horror', 'explore']);

const out = [], dropped = [];
for (const g of games) {
  const r = probes[g.slug] || {};
  if (g.hide) { dropped.push([g.slug, 'hidden']); continue; }
  // Down three crawls in a row → leave the page until it comes back.
  if (g.kind === 'browser' && r.fails >= 3) { dropped.push([g.slug, `down ×${r.fails}`]); continue; }
  const live = `shots/${g.slug}.live.webp`, x = `shots/${g.slug}.x.webp`, [hl, hx] = [await has(live), await has(x)];
  // The maker's own clip usually shows the game better than an automated visit does.
  const shot = g.shotPick === 'live' && hl ? live : g.shotPick === 'x' && hx ? x : hx && (r.xq ?? 0) >= 5 ? x : hl && !r.challenge ? live : hx ? x : null;
  out.push({ id: g.id, slug: g.slug, name: g.name, nameZh: g.nameZh, model: g.model, genre: GENRES.has(g.genre) ? g.genre : 'explore', en: g.en, zh: g.zh, keysEn: g.keysEn, keysZh: g.keysZh,
    reqEn: g.reqEn, reqZh: g.reqZh, kind: g.kind, play: g.play, downloads: g.downloads || undefined, post: g.post, author: g.author, handle: g.handle, posted: g.posted,
    likes: g.likes || 0, reposts: g.reposts, replies: g.replies, views: g.views, shot, gpu: !!r.webgpu, mb: r.mb ?? null,
    status: g.kind !== 'browser' ? 'ok' : r.guarded || r.challenge ? 'guarded' : r.ok === false ? 'down' : 'ok' });
}
if (out.length < 10) { console.error(`Only ${out.length} games; keeping the previous site data`); process.exit(1); }
await writeJson('site/data/games.json', { updatedAt, games: out });
console.log(out.length, 'games on the page;', dropped.length, 'left out', dropped.map(d => d.join(' ')).join(', '));
