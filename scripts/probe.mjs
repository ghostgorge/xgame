// Visit games in a real browser once: screenshot, download size, WebGPU use, on-screen control hints.
import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { get, p, readJson, unbar, writeJson } from './lib.mjs';

const { games } = await readJson('data/catalog.json');
const probes = await readJson('data/probes.json', {});
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const [SHARD, SHARDS] = (process.env.SHARD || '0/1').split('/').map(Number);
const mine = games.filter(g => !g.hide && (!only || only.has(g.slug))).filter((g, i) => i % SHARDS === SHARD);
const run = promisify(execFile);
await fs.mkdir(p('site/shots'), { recursive: true });
await fs.mkdir(p('tmp'), { recursive: true });

async function quality(buf) {
  const s = await sharp(buf).stats();
  return +(s.entropy + Math.min(2, s.channels.slice(0, 3).reduce((a, c) => a + c.stdev, 0) / 90)).toFixed(2);
}
const thumb = async (buf, file) => sharp(await unbar(await sharp(buf).flatten({ background: '#141a33' }).png().toBuffer())).resize(960, 540, { fit: 'cover', position: 'attention' }).webp({ quality: 78 }).toFile(p('site/shots', file));
const limit = (promise, ms, what) => { let t; return Promise.race([promise, new Promise((_, no) => { t = setTimeout(() => no(new Error(what + ' timed out')), ms); })]).finally(() => clearTimeout(t)); };

// Trailers often open on black. Then look a few seconds in for a better frame.
async function frame(url, slug, times = [4, 9, 16]) {
  let best = null;
  for (const at of times) {
    const f = p('tmp', `${slug}-${at}.png`);
    try {
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(at), '-i', url, '-frames:v', '1', f], { timeout: 40000 });
      const b = await fs.readFile(f), q = await quality(b); if (!best || q > best.q) best = { b, q };
    } catch {}
  }
  return best;
}

async function media(g, r) {
  let b = Buffer.from(await (await get(g.media)).arrayBuffer()), q = await quality(b);
  if (g.video && (q < 6.2 || g.frameAt)) { const v = await frame(g.video, g.slug, g.frameAt || undefined); if (v && (g.frameAt || v.q > q)) ({ b, q } = v); }
  await thumb(b, g.slug + '.x.webp'); r.xq = q; r.media = g.media; r.frameAt = String(g.frameAt || '');
}

// Downloads have no page to play, so borrow a picture from their own page: one named after the game,
// else the first in a README, else the page's share image (only for the first game listed on that page).
async function cover(g, r) {
  r.coverTried = new Date().toISOString();
  const page = u => u.split('#')[0], html = await (await get(page(g.play), { tries: 2 })).text();
  const url = tag => (tag.match(/\ssrc="((?:https:|\/)[^"]+)"/) || tag.match(/srcset="(https:[^\s"]+)/i))?.[1];
  const tags = html.match(/<(img|source|video)\b[^>]*>/g) || [], poster = tags.map(x => x.match(/poster="(https:[^"]+)"/)?.[1]).filter(Boolean);
  const named = new RegExp(g.slug.split('-').join('[^a-z0-9]{0,3}'), 'i');
  const readme = (html.match(/<article[^>]*markdown-body[\s\S]*?<\/article>/)?.[0].match(/<img\b[^>]*>/g) || []).map(url);
  const og = games.find(o => page(o.play) === page(g.play)) === g && html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/)?.[1];
  const urls = [...poster.filter(u => named.test(u)), ...tags.filter(x => named.test(x)).map(url), ...readme, og].filter(u => u && !/badge|shields\.io|\.svg/i.test(u));
  for (const u of [...new Set(urls)].slice(0, 5)) {
    try {
      const b = Buffer.from(await (await get(new URL(u.replace(/&amp;/g, '&'), g.play).href)).arrayBuffer()), m = await sharp(b).metadata();
      if (m.width >= 600 && m.height >= 300) { await thumb(b, g.slug + '.x.webp'); r.xq = await quality(b); r.cover = u.split('?')[0]; return; }
    } catch {}
  }
  throw new Error(`no usable picture among ${tags.length} tags: ` + [...new Set([...poster, ...tags.map(url)].filter(Boolean))].map(u => u.split('?')[0].slice(-60)).join(' '));
}

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });

async function visit(g, r, ctx) {
  const page = await ctx.newPage(); let bytes = 0;
  page.on('response', x => { bytes += +(x.headers()['content-length'] || 0); });
  page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.addInitScript(() => {
    const G = navigator.gpu; if (!G) return;
    const req = G.requestAdapter.bind(G); G.requestAdapter = (...a) => { window.__wgpu = true; return req(...a); };
  });
  await page.goto(g.play, { waitUntil: 'commit', timeout: 40000 });
  await page.waitForTimeout(16000);
  const info = () => page.evaluate(() => ({ title: document.title, canvas: !!document.querySelector('canvas'), wgpu: !!window.__wgpu, text: (document.body?.innerText || '').replace(/\s+/g, ' ').slice(0, 1800) }));
  const a = await info().catch(() => null), s1 = await page.screenshot({ timeout: 30000 }).catch(() => null);
  // Step past the title screen so the shot shows the game itself.
  const btn = page.getByRole('button', { name: /^(\W*)(start|play|begin|enter|launch|new game|continue|ride|drive|dive|deploy|fly|ok|let.?s go|开始|进入|スタート)/i }).first();
  if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 4000 }).catch(() => {});
  else await page.mouse.click(640, 400).catch(() => {});
  await page.waitForTimeout(7000);
  const b = await info().catch(() => null), s2 = await page.screenshot({ timeout: 30000 }).catch(() => null);
  if (!a && !b) throw new Error('page never answered');
  Object.assign(r, { title: a?.title || b?.title || '', text: a?.text || '', text2: b && b.text !== a?.text ? b.text : '', canvas: !!(a?.canvas || b?.canvas), webgpu: !!(a?.wgpu || b?.wgpu), mb: +(bytes / 1048576).toFixed(1) });
  r.challenge = /just a moment|verify you are human|checking your browser/i.test(r.title + r.text);
  const q1 = s1 ? await quality(s1) : 0, q2 = s2 ? await quality(s2) : 0, best = q2 >= q1 - 0.8 ? s2 : s1;
  if (best) { await thumb(best, g.slug + '.live.webp'); r.lq = Math.max(q1, q2); r.shotAt = new Date().toISOString(); }
}

// CI collects out/. A local run writes straight to data/probes.json.
const part = !!process.env.SHARD;
const save = () => writeJson(part ? `out/probes-${SHARD}.json` : 'data/probes.json', part ? Object.fromEntries(mine.map(g => [g.slug, probes[g.slug] || {}])) : probes);
for (const g of mine) {
  const r = probes[g.slug] ||= {}, t0 = Date.now(); let note = '';
  if (g.media && (r.media !== g.media || (r.frameAt || '') !== String(g.frameAt || ''))) await media(g, r).catch(e => note += ' media: ' + e.message.slice(0, 90));
  if (!g.media && g.kind === 'download' && !r.xq) await cover(g, r).catch(e => note += ' cover: ' + e.message.slice(0, 1500));
  if (g.kind === 'browser' && !r.shotAt) {
    r.tries = (r.tries || 0) + 1;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US', serviceWorkers: 'block' });
    await limit(visit(g, r, ctx), 100000, 'visit').catch(e => note += ' visit: ' + e.message.split('\n')[0].slice(0, 90));
    await limit(ctx.close(), 10000, 'close').catch(() => {});
  }
  console.log(g.slug, 'x', r.xq ?? '-', 'live', r.lq ?? '-', Math.round((Date.now() - t0) / 1000) + 's', note);
  await save();
}
await browser.close();
