/* XGAME: plain script, no build step. Data comes from data/games.json. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = u => /^https:\/\//.test(u || '') ? esc(u) : '#';
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('xgame.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('xgame.' + k, JSON.stringify(v)); } catch {} } };

const MODELS = { ada: ['GPT-Ada', 'var(--ada)'], astra: ['GPT-6.3 Astra', 'var(--astra)'], opus: ['Claude Opus 5.6', 'var(--opus)'] };
const GENRES = {
  action: ['动作', 'Action'], shooter: ['射击', 'Shooter'], racing: ['竞速', 'Racing'], rpg: ['角色扮演', 'RPG'], simulation: ['模拟', 'Simulation'], sports: ['体育', 'Sports'],
  platformer: ['平台跳跃', 'Platformer'], puzzle: ['解谜', 'Puzzle'], strategy: ['策略', 'Strategy'], fighting: ['格斗', 'Fighting'], horror: ['恐怖', 'Horror'], explore: ['探索', 'Exploration'], other: ['其他', 'Other']
};
const T = {
  zh: {
    skip: '跳到游戏列表', navGames: '游戏', navStats: '统计', navGuide: '怎么玩', sync: '同步热度', share: '分享', h1: 'AI 做的游戏，点开就玩',
    lead: 'GPT-Ada、GPT-6.3 Astra、Claude Opus 5.6 做出来的游戏，从 X 上按热度收进来，每天自动更新。', leadCopy: 'GPT-Ada、GPT-6.3 Astra、Claude Opus 5.6 做出来的游戏，从 X 上按热度收进来。', browse: '逛目录', lucky: '随机来一个',
    webview: '你在应用内置浏览器里，大部分 3D 游戏跑不动。请点右上角菜单，用系统浏览器打开。',
    q: '搜游戏、作者、玩法', all: '全部', allG: '全部类型', fav: '收藏', sHeat: '热度最高', sNew: '最新发布', sViews: '浏览最多', sLight: '加载最快', sName: '按名称',
    count: n => `${n} 款游戏`, adaNote: 'GPT-Ada 目前只对受邀伙伴开放，公开的作品都是电脑下载版，没有网页版。', none: '没有符合条件的游戏。', reset: '清空筛选', more: n => `再看 ${n} 款`, play: '开始玩', get: '去下载', dl: '需下载', gpu: 'WebGPU', guarded: '登录后可玩',
    keys: '操作', need: '要求', how: '玩法', info: '详情', copy: '复制链接', onX: '看 X 原帖', src: '看来源', likes: '点赞', views: '浏览', reposts: '转发', replies: '回复', by: '作者', out: '发布于', copied: '链接已复制，直接粘贴就能分享', copyFail: '复制失败，请从地址栏复制链接',
    keysNone: '进游戏后看画面提示，默认用键盘加鼠标。', needPC: '电脑浏览器，键盘加鼠标。', needGpu: '需要支持 WebGPU 的新版 Chrome 或 Edge。', needMb: m => `首次加载约 ${m} MB。`, needTouch: '手机也能打开，但电脑体验更好。', needLogin: '这个页面拦截了自动检测，个别地区或未登录时可能打不开。', needDown: '这个链接最近一次检测没有打开，可能已下线。',
    statsH: '数据统计', kGames: '收录游戏', kLikes: 'X 总点赞', kViews: 'X 总浏览', kLive: '检测可打开', cTop: '热度前十（X 点赞）', cGenre: '各类型游戏数量', cDay: '每天发布的游戏', tblH: '查看数据表', game: '游戏', model: '模型', genre: '类型',
    guideH: '怎么玩最顺', checkH: '你的设备行不行', cBrowser: '浏览器', cGl: 'WebGL 2（3D 画面）', cGpu: 'WebGPU（部分新游戏）', cMouse: '键盘和鼠标', cScreen: '屏幕宽度', yes: '支持', no: '不支持', inapp: '应用内置', local: '本机浏览器',
    vGood: '可以，目录里的游戏基本都能玩。', vMid: '大部分能玩。标了 WebGPU 的游戏请换新版 Chrome 或 Edge。', vTouch: '能看能试，但多数游戏按键鼠设计，建议换电脑。', vBad: '3D 游戏跑不起来。请用电脑上的新版 Chrome 或 Edge，并打开硬件加速。',
    fresh: d => `目录更新于 ${d}`, synced: n => `已从 X 更新 ${n} 款游戏的热度`, syncNo: '这里连不上 X 的数据接口，显示的是最近一次抓取的数据', syncing: '正在同步', updated: '目录有更新，已刷新',
    f1: '<b>数据从哪来</b>：点赞、浏览、转发来自作者在 X 上的原帖；名单来自公开的游戏清单和人工挑选。', f2: '<b>模型标注</b>：以作者在 X 上的说法为准，本站没有逐一核验。', f3: '游戏、截图和名称归各自作者所有。作者想改信息或下架，请到仓库提 Issue。', rank: n => `热度第 ${n}`, tipDay: '当天发布'
  },
  en: {
    skip: 'Skip to games', navGames: 'Games', navStats: 'Stats', navGuide: 'How to play', sync: 'Sync heat', share: 'Share', h1: 'Games AI built. Click and play.',
    lead: 'Games made by GPT-Ada, GPT-6.3 Astra and Claude Opus 5.6, picked from X by how much people liked them, refreshed every day.', leadCopy: 'Games made by GPT-Ada, GPT-6.3 Astra and Claude Opus 5.6, picked from X by how much people liked them.', browse: 'Browse games', lucky: 'Surprise me',
    webview: 'You are in an in-app browser, where most 3D games will not run. Open this page in your system browser from the menu.',
    q: 'Search games, makers, gameplay', all: 'All', allG: 'All genres', fav: 'Saved', sHeat: 'Most liked', sNew: 'Newest', sViews: 'Most viewed', sLight: 'Fastest to load', sName: 'By name',
    count: n => `${n} game${n === 1 ? '' : 's'}`, adaNote: 'GPT-Ada is open to invited partners only for now. Its public games are computer downloads, not browser games.', none: 'No games match these filters.', reset: 'Clear filters', more: n => `Show ${n} more`, play: 'Play now', get: 'Go to download', dl: 'Download', gpu: 'WebGPU', guarded: 'May need sign-in',
    keys: 'Controls', need: 'What you need', how: 'The game', info: 'Details', copy: 'Copy link', onX: 'See the X post', src: 'See the source', likes: 'Likes', views: 'Views', reposts: 'Reposts', replies: 'Replies', by: 'By', out: 'Posted', copied: 'Link copied. Paste it anywhere to share.', copyFail: 'Could not copy. Use the address bar instead.',
    keysNone: 'Follow the prompts in the game. Keyboard and mouse is the usual setup.', needPC: 'A desktop browser with keyboard and mouse.', needGpu: 'Needs a recent Chrome or Edge with WebGPU.', needMb: m => `First load is about ${m} MB.`, needTouch: 'Opens on phones too, but a computer is better.', needLogin: 'This page blocks automated checks, so it may not open in some regions or without signing in.', needDown: 'This link did not open in the last check and may be offline.',
    statsH: 'By the numbers', kGames: 'Games listed', kLikes: 'Likes on X', kViews: 'Views on X', kLive: 'Opened in last check', cTop: 'Top ten by likes on X', cGenre: 'Games per genre', cDay: 'Games posted per day', tblH: 'Show the data table', game: 'Game', model: 'Model', genre: 'Genre',
    guideH: 'How to play', checkH: 'Is your device ready?', cBrowser: 'Browser', cGl: 'WebGL 2 (3D graphics)', cGpu: 'WebGPU (some newer games)', cMouse: 'Keyboard and mouse', cScreen: 'Screen width', yes: 'Yes', no: 'No', inapp: 'In-app', local: 'Local browser',
    vGood: 'Ready. Nearly every game here should run.', vMid: 'Most games will run. For ones marked WebGPU, use a recent Chrome or Edge.', vTouch: 'You can look around, but most games expect a keyboard and mouse. A computer is better.', vBad: '3D games will not run here. Use a recent Chrome or Edge on a computer with hardware acceleration on.',
    fresh: d => `Catalog updated ${d}`, synced: n => `Updated ${n} games with live numbers from X`, syncNo: 'X data is not reachable from here, so you are seeing the last crawl', syncing: 'Syncing', updated: 'New catalog data loaded',
    f1: '<b>Where the data comes from</b>: likes, views and reposts come from each maker’s post on X. The list comes from public game lists plus hand-picked additions.', f2: '<b>Model labels</b> follow what makers said on X. They have not been checked one by one.', f3: 'Games, screenshots and names belong to their makers. To correct or remove an entry, open an issue in the repository.', rank: n => `#${n} by likes`, tipDay: 'posted'
  }
};
const STEPS = [
  ['<rect x="6" y="10" width="44" height="30"/><path d="M6 18h44M20 48h16M28 40v8"/>', '用电脑上的浏览器', 'Use a browser on your computer', '新版 Chrome 或 Edge 最稳，并在设置里打开“硬件加速”。微信、X 等应用里的内置浏览器通常跑不动 3D。', 'A recent Chrome or Edge works best, with hardware acceleration on in settings. In-app browsers in WeChat or X usually cannot run 3D.'],
  ['<rect x="4" y="22" width="32" height="20"/><path d="M10 29h2m5 0h2m5 0h2m5 0h1M12 36h16"/><rect x="41" y="18" width="12" height="24" rx="6"/><path d="M47 18v8"/>', '准备好键盘和鼠标', 'Keep a keyboard and mouse handy', '多数游戏用 W A S D 或方向键移动，鼠标看方向，空格跳跃。点一下画面会锁定鼠标，按 Esc 放开。', 'Most games move with WASD or the arrow keys, look with the mouse and jump with Space. Clicking the game locks the mouse. Press Esc to free it.'],
  ['<path d="M8 40a20 20 0 1 1 40 0M28 40l10-14"/><path d="M4 48h48"/>', '显卡弱就先挑轻的', 'On a weak GPU, start light', '排序选“加载最快”。卡顿时缩小窗口、关掉其他标签页，或在游戏里降低画质。独立显卡体验最好。', 'Sort by “Fastest to load”. If it stutters, shrink the window, close other tabs or lower the quality in the game. A dedicated GPU helps most.'],
  ['<path d="M10 24v10h8l12 9V15l-12 9z"/><path d="M37 21c4 4 4 12 0 16M43 15c8 8 8 20 0 28"/>', '开着声音，等它加载完', 'Turn sound on and let it load', '首次打开可能要下载几十 MB，黑屏几秒是正常的。没声音就点一下画面。', 'The first visit may download tens of megabytes, so a few seconds of black screen is normal. No sound? Click the game once.']
];

let lang = store.get('lang', null) || ((navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en');
let data = { games: [] }, shown = 24, slide = 0, slideTimer = 0;
const saved = new Set(store.get('fav', []));
const f = { q: '', model: '', genre: '', sort: 'heat', fav: false };
const t = (k, ...a) => typeof T[lang][k] === 'function' ? T[lang][k](...a) : T[lang][k];
const zh = () => lang === 'zh';
const gName = k => (GENRES[k] || GENRES.other)[zh() ? 0 : 1];
const title = g => zh() && g.nameZh ? g.nameZh : g.name;
const desc = g => (zh() ? g.zh || g.en : g.en || g.zh) || '';
const keys = g => (zh() ? g.keysZh || g.keysEn : g.keysEn || g.keysZh) || t('keysNone');
const num = n => {
  if (n == null) return '–';
  if (zh()) return n >= 1e8 ? (n / 1e8).toFixed(1) + ' 亿' : n >= 1e4 ? (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + ' 万' : n.toLocaleString('zh-CN');
  return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : n.toLocaleString('en-US');
};
const day = iso => iso ? new Date(iso).toLocaleDateString(zh() ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const stamp = iso => iso ? new Date(iso).toLocaleString(zh() ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
const need = g => {
  const custom = zh() ? g.reqZh : g.reqEn; if (custom) return custom;
  return [t('needPC'), g.gpu && t('needGpu'), g.mb >= 5 && t('needMb', Math.round(g.mb)), g.status === 'guarded' && t('needLogin'), g.status === 'down' && t('needDown')].filter(Boolean).join(zh() ? '' : ' ');
};
const act = g => g.kind === 'download' ? t('get') : t('play');
const flame = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 15 3 8.8A5 5 0 0 1 12 6a5 5 0 0 1 9 2.8C21 15 12 21 12 21z"/></svg>';
const img = (g, eager) => g.shot ? `<img src="${esc(g.shot)}" alt="${esc(title(g))}" width="960" height="540" ${eager ? '' : 'loading="lazy"'} decoding="async">` : `<span class="noshot">${esc(title(g))}</span>`;

function toast(s) { const e = $('#toast'); e.textContent = s; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 3200); }
async function copy(s) { try { await navigator.clipboard.writeText(s); toast(t('copied')); } catch { toast(t('copyFail')); } }
// A copy hosted elsewhere names its public address in <meta name="xgame:home">. It cannot reach X or refresh itself.
const home = $('meta[name="xgame:home"]')?.content || '';
const pageUrl = h => (home || location.href.split('#')[0]) + (h ? '#' + h : '');

/* ── list ── */
function list() {
  const q = f.q.trim().toLowerCase();
  const a = data.games.filter(g => (!f.model || g.model === f.model) && (!f.genre || g.genre === f.genre) && (!f.fav || saved.has(g.slug)) &&
    (!q || [g.name, g.nameZh, g.author, g.handle, g.en, g.zh, ...(GENRES[g.genre] || [])].join(' ').toLowerCase().includes(q)));
  const by = { heat: (x, y) => y.likes - x.likes, new: (x, y) => (y.posted || '').localeCompare(x.posted || ''), views: (x, y) => (y.views || 0) - (x.views || 0),
    light: (x, y) => (x.mb ?? 1e6) - (y.mb ?? 1e6), name: (x, y) => title(x).localeCompare(title(y), lang) };
  return a.sort(by[f.sort]);
}
function card(g) {
  const flag = g.kind === 'download' ? t('dl') : g.gpu ? t('gpu') : '';
  return `<article class="card" data-s="${esc(g.slug)}">
    <a class="shot" href="${link(g.play)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(act(g) + ': ' + title(g))}">
      ${g.rank <= 10 ? `<span class="rank">${g.rank}</span>` : ''}${flag ? `<span class="flag">${flag}</span>` : ''}${img(g)}<span class="play">▶ ${act(g)}</span></a>
    <div class="body">
      <h3><button type="button" data-open="${esc(g.slug)}">${esc(title(g))}</button></h3>
      <div class="meta"><i class="sw" style="--c:${MODELS[g.model][1]}"></i><span>${MODELS[g.model][0]}</span><span>${gName(g.genre)}</span></div>
      <p>${esc(desc(g))}</p>
      <div class="row"><span class="heat" title="${t('likes')}">${g.likes ? flame + num(g.likes) : ''}</span>
        <button class="ico" type="button" data-fav="${esc(g.slug)}" aria-pressed="${saved.has(g.slug)}" aria-label="${t('fav')}"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-5-6 5z"/></svg></button>
        <button class="ico" type="button" data-copy="${esc(g.slug)}" aria-label="${t('copy')}"><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l1-1"/></svg></button>
        <button class="ico" type="button" data-open="${esc(g.slug)}" aria-label="${t('info')}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/></svg></button></div>
    </div></article>`;
}
function renderGrid() {
  const a = list(); hidePop();
  $('#count').innerHTML = esc(t('count', a.length)) + (f.model === 'ada' ? ` <b>${esc(t('adaNote'))}</b>` : '');
  $('#grid').innerHTML = a.length ? a.slice(0, shown).map(card).join('') : `<div class="empty"><p>${t('none')}</p><button class="btn" id="reset" type="button">${t('reset')}</button></div>`;
  $('#more').hidden = a.length <= shown; $('#more').textContent = t('more', Math.min(24, a.length - shown));
}
function renderTools() {
  $('#q').placeholder = t('q'); $('#q').setAttribute('aria-label', t('q'));
  const n = k => data.games.filter(g => g.model === k).length;
  $('#chips').innerHTML = `<button type="button" data-m="" aria-pressed="${!f.model && !f.fav}">${t('all')} <span>${data.games.length}</span></button>` +
    Object.entries(MODELS).map(([k, [name, c]]) => `<button type="button" data-m="${k}" aria-pressed="${f.model === k}"><i class="sw" style="--c:${c}"></i>${name} <span>${n(k)}</span></button>`).join('') +
    `<button type="button" data-m="fav" aria-pressed="${f.fav}">${t('fav')} <span>${data.games.filter(g => saved.has(g.slug)).length}</span></button>`;
  const used = Object.keys(GENRES).filter(k => data.games.some(g => g.genre === k));
  $('#genre').innerHTML = `<option value="">${t('allG')}</option>` + used.map(k => `<option value="${k}">${gName(k)}</option>`).join(''); $('#genre').value = f.genre;
  $('#sort').innerHTML = [['heat', 'sHeat'], ['new', 'sNew'], ['views', 'sViews'], ['light', 'sLight'], ['name', 'sName']].map(([v, k]) => `<option value="${v}">${t(k)}</option>`).join(''); $('#sort').value = f.sort;
}

/* ── hero billboard ── */
function renderBoard(manual) {
  const top = data.games.filter(g => g.kind === 'browser' && g.shot && g.status !== 'down').slice(0, 6); if (!top.length) return;
  slide = (slide + top.length) % top.length; const g = top[slide];
  $('#board').innerHTML = `<a class="pic" href="${link(g.play)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(act(g) + ': ' + title(g))}">${img(g, true)}</a>
    <div class="cap"><span class="n">${g.rank}</span><div><b>${esc(title(g))}</b><small>${MODELS[g.model][0]} · ${num(g.likes)} ${t('likes')}</small></div>
    <span class="dots">${top.map((x, i) => `<button type="button" data-slide="${i}" aria-label="${esc(title(x))}" aria-current="${i === slide}"></button>`).join('')}</span></div>`;
  clearInterval(slideTimer);
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) slideTimer = setInterval(() => { if (!document.hidden && !$('#board').matches(':hover,:focus-within')) { slide++; renderBoard(); } }, manual ? 12000 : 6000);
}

/* ── stats ── */
const legend = () => Object.values(MODELS).map(([n, c]) => `<span><i class="sw" style="--c:${c}"></i>${n}</span>`).join('');
function renderStats() {
  const G = data.games, sum = k => G.reduce((a, g) => a + (g[k] || 0), 0), web = G.filter(g => g.kind === 'browser');
  $('#kpis').innerHTML = [[num(G.length), 'kGames'], [num(sum('likes')), 'kLikes'], [num(sum('views')), 'kViews'], [`${web.filter(g => g.status === 'ok').length}/${web.length}`, 'kLive']].map(([n, k]) => `<div><b>${n}</b><span>${t(k)}</span></div>`).join('');
  $$('.legend').forEach(e => e.innerHTML = legend());
  const top = [...G].sort((a, b) => b.likes - a.likes).slice(0, 10), mx = top[0]?.likes || 1;
  $('#cTop').innerHTML = `<div class="legend">${legend()}</div>` + top.map(g => `<button type="button" class="r" data-open="${esc(g.slug)}" data-tip="${esc(`${title(g)}\n${MODELS[g.model][0]}\n${t('likes')} ${g.likes.toLocaleString()}\n${t('views')} ${num(g.views)}`)}"><span>${esc(title(g))}</span><span class="track"><i style="--c:${MODELS[g.model][1]};width:${g.likes / mx * 100}%"></i></span><span>${num(g.likes)}</span></button>`).join('');
  const split = a => Object.keys(MODELS).map(k => [k, a.filter(g => g.model === k).length]).filter(x => x[1]);
  const tip = (head, s) => esc([head, ...s.map(([k, n]) => `${MODELS[k][0]} ${n}`)].join('\n'));
  const gs = Object.keys(GENRES).map(k => [k, G.filter(g => g.genre === k)]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length), gm = gs[0]?.[1].length || 1;
  $('#cGenre').innerHTML = gs.map(([k, a]) => `<div class="r" data-tip="${tip(gName(k), split(a))}"><span>${gName(k)}</span><span class="track">${split(a).map(([m, n]) => `<i style="--c:${MODELS[m][1]};width:${n / gm * 100}%"></i>`).join('')}</span><span>${a.length}</span></div>`).join('');
  const days = {}; G.forEach(g => { if (g.posted) (days[g.posted.slice(0, 10)] ||= []).push(g); });
  const ks = Object.keys(days).sort(), all = [];
  if (ks.length) for (let d = new Date(ks[0] + 'T00:00Z'); d <= new Date(ks.at(-1) + 'T00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) all.push(d.toISOString().slice(0, 10));
  const dm = Math.max(1, ...ks.map(k => days[k].length)), step = Math.ceil(all.length / (innerWidth < 720 ? 5 : 12));
  $('#cDay').innerHTML = all.map((k, i) => { const a = days[k] || [], s = split(a), l = k.slice(5).replace('-', '/'); return `<div class="d" data-tip="${tip(l + ' ' + t('tipDay') + ' ' + a.length, s)}">${a.length === dm ? `<b>${a.length}</b>` : ''}${s.map(([m, n]) => `<i style="--c:${MODELS[m][1]};height:${n / dm * 84}%"></i>`).join('')}${i % step ? '' : `<em>${l}</em>`}</div>`; }).join('');
  $('#tbl').innerHTML = `<table><thead><tr><th>#</th><th>${t('game')}</th><th>${t('model')}</th><th>${t('genre')}</th><th class="num">${t('likes')}</th><th class="num">${t('views')}</th><th>${t('out')}</th></tr></thead><tbody>` +
    G.map(g => `<tr><td>${g.rank}</td><td>${esc(title(g))}</td><td>${MODELS[g.model][0]}</td><td>${gName(g.genre)}</td><td class="num">${g.likes.toLocaleString()}</td><td class="num">${g.views == null ? '–' : g.views.toLocaleString()}</td><td>${day(g.posted)}</td></tr>`).join('') + '</tbody></table>';
}

/* ── guide + device check ── */
const inApp = /MicroMessenger|QQ\/|Weibo|DingTalk|Twitter|FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent);
async function renderGuide() {
  $('#steps').innerHTML = STEPS.map(([svg, z, e, zp, ep]) => `<li><svg viewBox="0 0 56 56" aria-hidden="true">${svg}</svg><div><b>${zh() ? z : e}</b><p>${zh() ? zp : ep}</p></div></li>`).join('');
  let gl = false, gpu = false;
  try { gl = !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: false }); } catch {}
  try { gpu = !!(navigator.gpu && await navigator.gpu.requestAdapter()); } catch {}
  const mouse = matchMedia('(any-hover:hover) and (any-pointer:fine)').matches;
  const row = (k, ok, v) => `<dt>${t(k)}</dt><dd class="${ok ? 'yes' : 'no'}">${v ?? t(ok ? 'yes' : 'no')}</dd>`;
  $('#check').innerHTML = row('cBrowser', !inApp, t(inApp ? 'inapp' : 'local')) + row('cGl', gl) + row('cGpu', gpu) + row('cMouse', mouse) + row('cScreen', screen.width >= 1024, screen.width + ' px');
  $('#verdict').textContent = t(!gl || inApp ? 'vBad' : !mouse ? 'vTouch' : gpu ? 'vGood' : 'vMid');
}

/* ── hover card ── */
const pop = $('#pop'), tip = $('#tip'); let popTimer = 0;
const nums = g => `<div class="nums">${[['likes', g.likes], ['views', g.views], ['reposts', g.reposts], ['replies', g.replies]].map(([k, v]) => `<div><b>${num(v)}</b><span>${t(k)}</span></div>`).join('')}</div>`;
function hidePop() { clearTimeout(popTimer); pop.hidden = true; }
function showPop(el, g) {
  pop.innerHTML = `<div class="t">${esc(title(g))}</div><div class="meta"><i class="sw" style="--c:${MODELS[g.model][1]}"></i>${MODELS[g.model][0]}<span class="who">${esc(g.author)}</span></div>
    <h4>${t('how')}</h4><p>${esc(desc(g))}</p><h4>${t('keys')}</h4><p>${esc(keys(g))}</p><h4>${t('need')}</h4><p>${esc(need(g))}</p>${g.likes ? nums(g) : ''}`;
  pop.hidden = false;
  const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, gap = 12;
  let x = r.right + gap; if (x + w > innerWidth - 12) x = r.left - w - gap; if (x < 12) x = Math.min(Math.max(12, r.left), innerWidth - w - 12);
  pop.style.left = x + 'px'; pop.style.top = Math.max(12, Math.min(r.top, innerHeight - h - 12)) + 'px';
}
$('#grid').addEventListener('pointerover', e => {
  const s = e.target.closest('.shot'); if (!s || e.pointerType === 'touch') return;
  clearTimeout(popTimer); const g = find(s.parentElement.dataset.s); popTimer = setTimeout(() => g && showPop(s.parentElement, g), 140);
});
$('#grid').addEventListener('pointerout', e => { const s = e.target.closest('.shot'); if (s && !s.contains(e.relatedTarget)) hidePop(); });
$('#grid').addEventListener('focusin', e => { const s = e.target.closest('.shot'); if (s?.matches(':focus-visible')) showPop(s.parentElement, find(s.parentElement.dataset.s)); });
$('#grid').addEventListener('focusout', hidePop); addEventListener('scroll', hidePop, { passive: true });
$('#stats').addEventListener('pointermove', e => {
  const d = e.target.closest('[data-tip]'); tip.hidden = !d; if (!d) return;
  tip.textContent = d.dataset.tip; tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 10) + 'px'; tip.style.top = Math.max(10, e.clientY - tip.offsetHeight - 12) + 'px';
});
$('#stats').addEventListener('pointerleave', () => tip.hidden = true);

/* ── detail dialog, one shareable #slug per game ── */
const dlg = $('#dlg'), find = s => data.games.find(g => g.slug === s);
function openGame(s, push = true) {
  const g = find(s); if (!g) return; hidePop();
  dlg.innerHTML = `<div class="sheet"><div class="hd">${img(g, true)}<button class="x" type="button" data-close aria-label="Close">×</button></div><div class="in">
    <h3 id="dlgT">${esc(title(g))}</h3>
    <p class="sub"><i class="sw" style="--c:${MODELS[g.model][1]}"></i><span>${MODELS[g.model][0]}</span><span>${gName(g.genre)}</span><span>${t('rank', g.rank)}</span><span>${t('by')} ${g.handle ? `<a href="https://x.com/${esc(g.handle)}" target="_blank" rel="noopener noreferrer">${esc(g.author || g.handle)}</a>` : esc(g.author)}</span>${g.posted ? `<span>${t('out')} ${day(g.posted)}</span>` : ''}</p>
    <p class="lede">${esc(desc(g))}</p>
    <div class="cols2"><div><h4>${t('keys')}</h4><p>${esc(keys(g))}</p></div><div><h4>${t('need')}</h4><p>${esc(need(g))}</p></div></div>
    ${g.likes ? nums(g) : ''}
    <div class="act">${(g.downloads || [[null, g.play]]).map(([l, u]) => `<a class="btn go" href="${link(u)}" target="_blank" rel="noopener noreferrer">▶ ${l ? esc(l) : act(g)}</a>`).join('')}
      <a class="btn" href="${link(g.post)}" target="_blank" rel="noopener noreferrer">${/x\.com\//.test(g.post) ? t('onX') : t('src')}</a><button class="btn" type="button" data-copy="${esc(g.slug)}">${t('copy')}</button></div>
  </div></div>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
  if (push && location.hash !== '#' + s) history.replaceState(null, '', '#' + s);
}
dlg.addEventListener('close', () => { if (find(location.hash.slice(1))) history.replaceState(null, '', location.href.split('#')[0]); });
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
addEventListener('hashchange', () => openGame(location.hash.slice(1), false));

/* ── live data ── */
async function load() {
  const r = await fetch('data/games.json' + (home ? '' : '?t=' + Math.floor(Date.now() / 6e4))); if (!r.ok) throw new Error(r.status);
  const d = await r.json(); const changed = d.updatedAt !== data.updatedAt;
  if (changed) { data = d; rerank(); } return changed;
}
const rerank = () => { data.games.sort((a, b) => b.likes - a.likes); data.games.forEach((g, i) => g.rank = i + 1); };
async function sync() {
  const b = $('#sync'); if (b.disabled) return; b.disabled = true; b.classList.add('busy'); b.querySelector('span').textContent = t('syncing');
  let n = 0, bad = 0; const up = new Set();
  try { await load(); } catch {}
  const q = list().slice(0, shown).filter(g => /^\d{6,}$/.test(g.id));
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (q.length && bad < 5) {
      const g = q.shift();
      try {
        const r = await fetch('https://api.fxtwitter.com/status/' + g.id, { signal: AbortSignal.timeout(9000) }); const { tweet: w } = await r.json();
        if (!w || !Number.isFinite(w.likes)) throw 0;
        if (w.likes !== g.likes) up.add(g.slug); Object.assign(g, { likes: w.likes, reposts: w.retweets ?? g.reposts, replies: w.replies ?? g.replies, views: w.views ?? g.views }); n++;
      } catch { bad++; }
    }
  }));
  if (n) { rerank(); renderAll(); up.forEach(s => $(`.card[data-s="${s}"] .heat`)?.classList.add('up')); }
  toast(n ? t('synced', n) : t('syncNo'));
  b.disabled = false; b.classList.remove('busy'); b.querySelector('span').textContent = t('sync');
}
setInterval(async () => { if (home || document.hidden || dlg.open) return; try { if (await load()) { renderAll(); toast(t('updated')); } } catch {} }, 6e5);

/* ── night city behind the billboard ── */
const city = $('#city'), cx = city.getContext('2d'); let drops = [], back = null, raf = 0;
function buildCity() {
  const w = city.width = city.clientWidth, h = city.height = city.clientHeight; if (!w || !h) return;
  back = document.createElement('canvas'); back.width = w; back.height = h; const c = back.getContext('2d');
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0a0c16'); sky.addColorStop(.55, '#1b1640'); sky.addColorStop(.82, '#5a1d5e'); sky.addColorStop(1, '#a62a62'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  [['#241c4c', .34, .3, '#7a4a8c', 60], ['#161534', .22, .42, '#3f8fa8', 84], ['#0b0d1b', .04, .42, '#e8d44a', 120]].forEach(([col, base, amp, lit, bw], layer) => {
    for (let x = -20; x < w;) {
      const b = bw * (.6 + rnd() * .9), bh = h * (base + rnd() * amp); c.fillStyle = col; c.fillRect(x, h - bh, b, bh);
      if (rnd() > .55) c.fillRect(x + b * .45, h - bh - 14 - rnd() * 40, 3, 60);
      if (rnd() > .6) c.fillRect(x + b * .15, h - bh - 12, b * .4, 14);
      c.fillStyle = lit; const s = 5 + layer * 2;
      for (let yy = h - bh + 14; yy < h - 8; yy += s * 2.6) for (let xx = x + 8; xx < x + b - 10; xx += s * 2) if (rnd() > .8 + layer * .04) { c.globalAlpha = .25 + rnd() * .6; c.fillRect(xx, yy, s, s * 1.2); }
      c.globalAlpha = 1; x += b + rnd() * 10;
    }
  });
  const fade = c.createLinearGradient(0, 0, w, 0); fade.addColorStop(0, '#0a0c16e0'); fade.addColorStop(.5, '#0a0c1670'); fade.addColorStop(1, '#0a0c1600'); c.fillStyle = fade; c.fillRect(0, 0, w, h);
  drops = Array.from({ length: Math.min(160, w / 8 | 0) }, () => [Math.random() * w, Math.random() * h, 8 + Math.random() * 16]); cx.drawImage(back, 0, 0);
}
let lastT = 0;
function rain(ts) {
  raf = requestAnimationFrame(rain); if (ts - lastT < 33 || !back) return; lastT = ts;
  cx.drawImage(back, 0, 0); cx.strokeStyle = '#bfe9ff38'; cx.beginPath();
  for (const d of drops) { cx.moveTo(d[0], d[1]); cx.lineTo(d[0] - d[2] * .18, d[1] + d[2]); d[1] += d[2]; d[0] -= d[2] * .18; if (d[1] > city.height) { d[1] = -20; d[0] = Math.random() * city.width * 1.1; } }
  cx.stroke();
}
new ResizeObserver(buildCity).observe(city);
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(rain); }).observe(city);

/* ── wiring ── */
function renderAll() {
  document.documentElement.lang = zh() ? 'zh-CN' : 'en'; $('#lang').textContent = zh() ? 'EN' : '中文';
  $$('[data-t]').forEach(e => e.textContent = t(home && e.dataset.t === 'lead' ? 'leadCopy' : e.dataset.t)); $('#sync').hidden = !!home;
  $('#fresh').textContent = data.updatedAt ? t('fresh', stamp(data.updatedAt)) : '';
  $('#foot').innerHTML = `<p>${t('f1')}</p><p>${t('f2')}</p><p>${t('f3')}</p>`; $('#webview').hidden = !inApp;
  renderTools(); renderGrid(); renderBoard(); renderStats(); renderGuide();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-open],[data-fav],[data-copy],[data-m],[data-slide],#reset'); if (!b) return; const d = b.dataset;
  if (d.open) openGame(d.open);
  else if (d.copy) copy(pageUrl(d.copy));
  else if (d.fav) { saved.has(d.fav) ? saved.delete(d.fav) : saved.add(d.fav); store.set('fav', [...saved]); $$(`[data-fav="${d.fav}"]`).forEach(x => x.setAttribute('aria-pressed', saved.has(d.fav))); renderTools(); if (f.fav) renderGrid(); }
  else if (d.slide) { slide = +d.slide; renderBoard(true); }
  else if (b.id === 'reset') { Object.assign(f, { q: '', model: '', genre: '', fav: false }); $('#q').value = ''; renderTools(); renderGrid(); }
  else if ('m' in d) { f.fav = d.m === 'fav'; f.model = f.fav ? '' : d.m; shown = 24; renderTools(); renderGrid(); $(`[data-m="${d.m}"]`)?.focus(); }
});
$('#q').addEventListener('input', e => { f.q = e.target.value; shown = 24; renderGrid(); });
$('#genre').addEventListener('change', e => { f.genre = e.target.value; shown = 24; renderGrid(); });
$('#sort').addEventListener('change', e => { f.sort = e.target.value; shown = 24; renderGrid(); });
$('#more').addEventListener('click', () => { shown += 24; renderGrid(); });
$('#lang').addEventListener('click', () => { lang = zh() ? 'en' : 'zh'; store.set('lang', lang); renderAll(); if (dlg.open) openGame(location.hash.slice(1), false); });
$('#share').addEventListener('click', () => copy(pageUrl('')));
$('#sync').addEventListener('click', sync);
$('#lucky').addEventListener('click', () => { const a = data.games.filter(g => g.kind === 'browser' && g.status === 'ok'); if (a.length) openGame(a[Math.random() * a.length | 0].slug); });

renderAll();
load().then(() => { renderAll(); openGame(location.hash.slice(1), false); }).catch(() => { $('#count').textContent = zh() ? '目录加载失败，请刷新页面。' : 'The catalog did not load. Refresh the page.'; });
}
