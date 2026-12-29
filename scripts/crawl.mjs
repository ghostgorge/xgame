// Collect leads → refresh live X numbers → merge hand-written copy → data/catalog.json
import { get, handleOf, parsers, parseZh, playKey, pool, readJson, safeUrl, slugify, statusId, writeJson } from './lib.mjs';

const cfg = await readJson('data/sources.json');
const curated = await readJson('data/curated.json', { games: {}, manual: [] });
const prev = await readJson('data/catalog.json', { games: [] });
const history = await readJson('site/data/history.json', { days: [] });
const report = { feeds: {}, x: { ok: 0, failed: 0 }, search: 'skipped (no X_BEARER_TOKEN)' };

/* 1 ── leads */
const leads = [], zh = {};
for (const f of cfg.feeds) {
  try {
    const rows = parsers[f.format](await (await get(f.url)).text(), f.model);
    if (!rows.length) throw new Error('no rows; did the list change its format?');
    rows.forEach(r => leads.push({ ...r, feed: f.id }));
    report.feeds[f.id] = rows.length;
    for (const z of f.zh || []) {
      const u = f.zhBase ? `${f.zhBase}${z}.zh-CN.md` : z;
      try { Object.assign(zh, parseZh(await (await get(u)).text())); } catch (e) { console.warn('zh', e.message); }
    }
  } catch (e) { report.feeds[f.id] = 'error: ' + e.message; console.warn('feed', f.id, e.message); }
}

// A list that is offline today must not empty the page: fall back to what the last crawl knew.
if (Object.values(report.feeds).some(v => typeof v === 'string')) {
  for (const g of prev.games) if (statusId(g.post)) {
    leads.push({ title: g.title || g.name, postId: statusId(g.post), post: g.post, play: g.play, model: g.model, likes: g.likes, summary: g.en, summaryZh: g.zh, type: g.genre, author: g.author, authorUrl: g.handle && 'https://x.com/' + g.handle, stack: g.stack, posted: g.posted, feed: 'previous' });
  }
}

/* Optional: official X API recent search. Hits land in data/candidates.json for a human to approve —
   a link nobody has opened is never published automatically. */
if (process.env.X_BEARER_TOKEN) {
  const found = [];
  for (const query of cfg.xSearch.queries) {
    const q = new URLSearchParams({ query, max_results: '100', 'tweet.fields': 'public_metrics,created_at,entities,author_id', expansions: 'author_id', 'user.fields': 'username,name' });
    try {
      const j = await (await get('https://api.x.com/2/tweets/search/recent?' + q, { headers: { authorization: `Bearer ${process.env.X_BEARER_TOKEN}` } })).json();
      const users = Object.fromEntries((j.includes?.users || []).map(u => [u.id, u]));
      for (const t of j.data || []) {
        const likes = t.public_metrics?.like_count || 0; if (likes < cfg.xSearch.minLikes) continue;
        const links = (t.entities?.urls || []).map(u => safeUrl(u.unwound_url || u.expanded_url)).filter(u => u && !/(^|\.)(x|twitter|t)\.co?m?\//.test(new URL(u).hostname + '/'));
        if (!links.length) continue;
        const u = users[t.author_id];
        found.push({ postId: t.id, post: `https://x.com/${u?.username || 'i'}/status/${t.id}`, author: u?.name, likes, links, text: t.text, posted: t.created_at });
      }
    } catch (e) { console.warn('x-search', e.message); }
  }
  const known = new Set(leads.map(l => l.postId));
  const fresh = found.filter(f => !known.has(f.postId)).sort((a, b) => b.likes - a.likes);
  await writeJson('data/candidates.json', { note: 'Review, then copy a good one into data/curated.json → manual', items: fresh });
  report.search = `${fresh.length} new candidates`;
}

/* 2 ── dedupe by X post, then by play URL */
const byPost = new Map();
for (const l of [...(curated.manual || []).map(m => ({ ...m, postId: statusId(m.post), feed: 'manual' })), ...leads]) {
  const k = l.postId || (l.feed === 'manual' ? l.slug : l.post || l.play); if (!k) continue;
  const o = byPost.get(k);
  if (!o) { byPost.set(k, { ...l, feeds: [l.feed] }); continue; }
  o.feeds.push(l.feed); o.likes = Math.max(o.likes || 0, l.likes || 0);
  for (const f of ['play', 'summary', 'summaryZh', 'type', 'posted', 'author', 'authorUrl']) if (!o[f] && l[f]) o[f] = l[f];
  if (!o.stack?.length && l.stack?.length) o.stack = l.stack;
}
const byPlay = new Map();
for (const g of byPost.values()) {
  g.play = safeUrl(g.play); if (!g.play) continue;
  if (g.feed !== 'manual' && (cfg.blockHosts.includes(new URL(g.play).hostname) || cfg.blockTypes.includes(g.type))) continue;
  const k = g.feed === 'manual' ? 'manual:' + g.slug : playKey(g.play), o = byPlay.get(k);
  if (!o || (g.feed === 'manual') || (o.feed !== 'manual' && g.likes > o.likes)) byPlay.set(k, g);
}
// The catalog is about X: outside the hand-picked entries, a game needs a post there.
let games = [...byPlay.values()].filter(g => g.feed === 'manual' || g.postId && (g.likes >= (cfg.minLikes[g.model] ?? 100) || curated.games[g.postId]));

/* 3 ── live numbers from the X post */
async function xStats(id) {
  try {
    const res = await get(`https://api.fxtwitter.com/status/${id}`, { tries: 2, headers: { origin: 'https://ghostgorge.github.io' } });
    report.xCors = res.headers.get('access-control-allow-origin');
    const { tweet: t } = await res.json();
    if (!t) throw new Error('empty');
    const m = t.media || {}, vid = m.videos?.[0], pho = m.photos?.[0];
    return { likes: t.likes, reposts: t.retweets, replies: t.replies, views: t.views ?? null, posted: new Date(t.created_timestamp * 1000).toISOString(),
      author: t.author?.name, handle: t.author?.screen_name, media: vid?.thumbnail_url || pho?.url || null, video: vid?.url || null, text: t.text };
  } catch (e) {
    if (e.status === 404) return { gone: true };
    const t = await (await get(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=a`, { tries: 2 })).json();
    if (!t.favorite_count && !t.user) throw e;
    return { likes: t.favorite_count, replies: t.conversation_count, posted: t.created_at, author: t.user?.name, handle: t.user?.screen_name,
      media: t.mediaDetails?.[0]?.media_url_https || null, text: t.text };
  }
}
const old = new Map(prev.games.map(g => [g.id, g]));
let misses = 0; // eight failures in a row means X data is down: keep the last numbers instead of retrying every game
games = await pool(games, 6, async g => {
  const id = g.postId || g.slug || slugify(g.title), c = curated.games[id] || {}, was = old.get(id);
  let s = null;
  if (g.postId && misses >= 8) report.x.failed++;
  else if (g.postId) { try { s = await xStats(g.postId); misses = 0; report.x[s.gone ? 'gone' : 'ok'] = (report.x[s.gone ? 'gone' : 'ok'] || 0) + 1; } catch (e) { misses++; report.x.failed++; console.warn('x', g.postId, e.message); } }
  const live = s && !s.gone;
  const name = c.name || g.name || g.title.split(/[:,，：|]| — | – /)[0].trim();
  return {
    id, slug: c.slug || g.slug || was?.slug || slugify(name) || 'g-' + g.postId, model: c.model || g.model, name, nameZh: c.nameZh || g.nameZh || '',
    title: g.title, titleZh: zh[g.postId]?.title || '', en: c.en || g.en || g.summary || '', zh: c.zh || g.zh || zh[g.postId]?.summary || g.summaryZh || '',
    genre: c.genre || g.genre || g.type || 'other', stack: c.stack || g.stack || [], keysEn: c.keysEn || g.keysEn || '', keysZh: c.keysZh || g.keysZh || '',
    kind: c.kind || g.kind || 'browser', play: c.play || g.play, post: g.post, downloads: g.downloads || null, reqEn: c.reqEn || g.reqEn || '', reqZh: c.reqZh || g.reqZh || '',
    author: (live && s.author) || g.author || '', handle: (live && s.handle) || handleOf(g.authorUrl) || handleOf(g.post) || '',
    posted: (live && s.posted) || g.posted || was?.posted || null,
    likes: live ? s.likes : Math.max(g.likes || 0, was?.likes || 0), reposts: live ? s.reposts ?? null : was?.reposts ?? null,
    replies: live ? s.replies ?? null : was?.replies ?? null, views: live ? s.views ?? was?.views ?? null : was?.views ?? null,
    media: (live && s.media) || was?.media || null, video: (live && s.video) || was?.video || null, ok404: !!c.ok404, postText: (live && s.text) || was?.postText || '', postGone: !!s?.gone, statsAt: live ? new Date().toISOString() : was?.statsAt || null,
    shotPick: c.shot || null, frameAt: c.frameAt || null, hide: !!c.hide, added: was?.added || new Date().toISOString().slice(0, 10)
  };
});
games.sort((a, b) => b.likes - a.likes);

const seen = new Set();
for (const g of games) { let s = g.slug, i = 2; while (seen.has(s)) s = `${g.slug}-${i++}`; g.slug = s; seen.add(s); }
const kept = new Set(), limit = cfg.maxGames;
games = games.filter(g => g.model !== 'astra' || kept.size < limit && kept.add(g.id));

/* 4 ── one heat snapshot per day */
const day = new Date().toISOString().slice(0, 10);
history.days = history.days.filter(d => d.day !== day);
history.days.push({ day, likes: Object.fromEntries(games.map(g => [g.slug, g.likes])) });
history.days = history.days.slice(-60);

await writeJson('site/data/history.json', history);
await writeJson('data/catalog.json', { updatedAt: new Date().toISOString(), report, games });
console.log(JSON.stringify(report), games.length, 'games');
if (!games.length) { console.error('No games collected; refusing to continue'); process.exit(1); }
