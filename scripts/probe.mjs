// Open every game in a real browser: is it up, can it be embedded, what does it look like?
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { get, p, pool, readJson, writeJson } from './lib.mjs';

const { games } = await readJson('data/catalog.json');
const probes = await readJson('data/probes.json', {});
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const [SHARD, SHARDS] = (process.env.SHARD || '0/1').split('/').map(Number);
const RESHOOT_DAYS = +(process.env.RESHOOT_DAYS || 14), SETTLE = +(process.env.SETTLE_MS || 14000);
await fs.mkdir(p('site/shots'), { recursive: true });
await fs.mkdir(p('tmp/shots'), { recursive: true });

const exists = f => fs.access(f).then(() => true, () => false);
const daysOld = iso => (Date.now() - new Date(iso || 0)) / 864e5;

async function quality(buf) {
  const s = await sharp(buf).stats();
  return +(s.entropy + Math.min(2, s.channels.slice(0, 3).reduce((a, c) => a + c.stdev, 0) / 90)).toFixed(2);
}
const thumb = (buf, file) => sharp(buf).resize(960, 540, { fit: 'cover', position: 'attention' }).webp({ quality: 78 }).toFile(file);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });

async function probe(g) {
  const old = probes[g.slug] || {}, r = { ...old, at: new Date().toISOString() };
  const live = p(`tmp/shots/${g.slug}.live.png`), xfile = p(`site/shots/${g.slug}.x.webp`), lfile = p(`site/shots/${g.slug}.live.webp`);
  if (g.media && (!(await exists(xfile)) || old.media !== g.media)) {
    try {
      const b = Buffer.from(await (await get(g.media)).arrayBuffer());
      r.xq = await quality(b); await thumb(b, xfile); r.media = g.media;
    } catch (e) { r.mediaErr = e.message.slice(0, 120); }
  }
  if (g.kind !== 'browser') { probes[g.slug] = r; return; }
  const full = !(await exists(lfile)) || daysOld(old.shotAt) > RESHOOT_DAYS || only;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  let bytes = 0, webgpu = false;
  page.on('response', x => { bytes += +(x.headers()['content-length'] || 0); });
  page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.addInitScript(() => {
    const G = navigator.gpu; if (!G) return;
    const req = G.requestAdapter.bind(G); G.requestAdapter = (...a) => { window.__wgpu = true; return req(...a); };
  });
  try {
    const res = await page.goto(g.play, { waitUntil: 'domcontentloaded', timeout: 45000 });
    r.http = res?.status() ?? null; r.finalUrl = page.url();
    const h = res?.headers() || {}, fa = (h['content-security-policy'] || '').match(/frame-ancestors([^;]*)/i)?.[1];
    r.embed = !h['x-frame-options'] && (!fa || /\*(\s|$)/.test(fa));
    if (full && r.http < 400) {
      await page.waitForTimeout(SETTLE);
      const info = () => page.evaluate(() => ({ title: document.title, desc: document.querySelector('meta[name=description],meta[property="og:description"]')?.content || '',
        og: document.querySelector('meta[property="og:image"]')?.content || '', canvas: !!document.querySelector('canvas'), wgpu: !!window.__wgpu,
        vp: !!document.querySelector('meta[name=viewport]'), text: (document.body?.innerText || '').replace(/\s+/g, ' ').slice(0, 1800) })).catch(() => null);
      const a = await info(); const s1 = await page.screenshot({ timeout: 40000 }).catch(() => null);
      // Step past the title screen so the shot shows the game itself.
      const btn = page.getByRole('button', { name: /^(\W*)(start|play|begin|enter|launch|new game|continue|ride|drive|dive|deploy|fly|ok|let.?s go|tap to|click to|开始|进入|スタート)/i }).first();
      if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 4000 }).catch(() => {});
      else { await page.mouse.click(640, 400).catch(() => {}); await page.keyboard.press('Enter').catch(() => {}); }
      await page.waitForTimeout(5000);
      await page.keyboard.down('w').catch(() => {}); await page.waitForTimeout(3500); await page.keyboard.up('w').catch(() => {});
      const b = await info(); const s2 = await page.screenshot({ timeout: 40000 }).catch(() => null);
      Object.assign(r, { title: a?.title || '', desc: a?.desc || '', og: a?.og || '', canvas: !!(a?.canvas || b?.canvas), text: a?.text || '', text2: b?.text !== a?.text ? b?.text || '' : '' });
      webgpu = !!(a?.wgpu || b?.wgpu); r.webgpu = webgpu; r.viewport = !!a?.vp; r.mb = +(bytes / 1048576).toFixed(1);
      const q1 = s1 ? await quality(s1) : 0, q2 = s2 ? await quality(s2) : 0;
      const best = q2 >= q1 - 0.8 ? s2 : s1;
      if (best) { r.lq = Math.max(q1, q2); await thumb(best, lfile); r.shotAt = r.at; }
      r.challenge = /just a moment|verify you are human|checking your browser/i.test((a?.title || '') + (a?.text || ''));
    }
    r.ok = r.http < 400; r.guarded = [401, 403, 429, 503].includes(r.http); r.err = '';
  } catch (e) { r.ok = false; r.http = null; r.err = e.message.split('\n')[0].slice(0, 160); }
  r.fails = r.ok || r.guarded ? 0 : (old.fails || 0) + 1;
  await ctx.close().catch(() => {});
  probes[g.slug] = r;
  console.log(r.ok ? 'ok ' : r.guarded ? 'grd' : 'BAD', r.http, g.slug, r.lq ?? '-', r.xq ?? '-', r.err || '');
}

const mine = games.filter((g, i) => i % SHARDS === SHARD && (!only || only.has(g.slug)));
await pool(mine, +(process.env.JOBS || 4), async g => {
  try { await Promise.race([probe(g), new Promise((_, no) => setTimeout(() => no(new Error('probe timed out')), 150000))]); }
  catch (e) { console.warn('probe', g.slug, e.message); probes[g.slug] = { ...(probes[g.slug] || {}), at: new Date().toISOString(), err: e.message }; }
});
await browser.close();
if (SHARDS > 1) await writeJson(`out/probes-${SHARD}.json`, Object.fromEntries(mine.map(g => [g.slug, probes[g.slug]])));
else await writeJson('data/probes.json', probes);
