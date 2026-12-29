// Cheap liveness check for every play link, and the list of games that still need a browser visit.
import fs from 'node:fs/promises';
import { p, pool, readJson, sleep, writeJson } from './lib.mjs';

const { games } = await readJson('data/catalog.json');
const probes = await readJson('data/probes.json', {});
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';

async function status(url) {
  let err;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      r.body?.cancel().catch(() => {});
      if (r.status < 500) return { http: r.status };
      err = 'HTTP ' + r.status;
    } catch (e) { err = e.cause?.code || e.message; }
    await sleep(2000 * (i + 1));
  }
  return { http: null, err };
}

await pool(games, 12, async g => {
  const r = probes[g.slug] ||= {};
  if (g.kind !== 'browser') { r.ok = true; r.fails = 0; return; }
  const { http, err } = await status(g.play);
  r.http = http; r.err = err || ''; r.at = new Date().toISOString();
  r.guarded = [401, 403, 429].includes(http);
  r.ok = http != null && (http < 400 || (g.ok404 && http === 404));
  r.fails = r.ok || r.guarded ? 0 : (r.fails || 0) + 1;
  if (r.fails) console.log('DOWN', http ?? err, g.slug, g.play);
});

const live = new Set(games.map(g => g.slug));
await writeJson('data/probes.json', Object.fromEntries(Object.entries(probes).filter(([k]) => live.has(k)).sort(([a], [b]) => a < b ? -1 : 1)));

const has = f => fs.access(p('site/shots', f)).then(() => true, () => false);
const need = [];
for (const g of games) {
  if (g.hide) continue;
  const r = probes[g.slug];
  const media = g.media && (r.media !== g.media || (r.frameAt || '') !== String(g.frameAt || '') || !(await has(g.slug + '.x.webp')));
  // Heavy 3D games time out on a machine without a GPU. One try is enough when the X post already gave a good picture.
  const visit = g.kind === 'browser' && r.ok && !r.shotAt && (r.tries || 0) < (r.xq >= 5 ? 1 : 2);
  const cover = !g.media && g.kind === 'download' && !r.xq && !r.coverTried;
  if (media || visit || cover) need.push(g.slug);
}
const shards = Math.min(8, Math.ceil(need.length / 8));
console.log(`${games.length} links, ${Object.values(probes).filter(r => r.fails).length} down, ${need.length} need a browser visit`);
if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT, `shards=${JSON.stringify(Array.from({ length: shards }, (_, i) => `${i}/${shards}`))}\nonly=${need.join(',')}\n`);
