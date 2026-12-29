# XGAME

收录 GPT-Ada、GPT-6.3 Astra、Claude Opus 5.6 制作的游戏：按 X 热度排序，点开就玩。中英双语，赛博朋克风格，每 6 小时自动更新。

A bilingual, self-updating catalog of games built by GPT-Ada, GPT-6.3 Astra and Claude Opus 5.6, ranked by likes on X.

## 网站功能

- 鼠标停在缩略图上，显示玩法、操作、要求和热度；点缩略图直接开玩。
- 每款游戏有自己的链接（例如 `#aftershock`），复制就能分享。
- 按模型、类型筛选，搜索，收藏，随机来一个。
- “同步热度”按钮直接从 X 帖子读取最新点赞、浏览和转发。
- 数据统计、设备检测（WebGL、WebGPU、键鼠）和游玩建议。

## 上线

1. 仓库 Settings → Pages → Source 选 **GitHub Actions**。免费账号需要先把仓库设为公开。
2. 把代码合并到默认分支。定时任务和部署只在默认分支上运行。
3. 网址是 `https://<用户名>.github.io/xgame/`。

## 数据怎么更新

`.github/workflows/update.yml` 每 6 小时跑一次，也可以在 Actions 页面点 **Run workflow** 随时抓取。

| 步骤 | 脚本 | 作用 |
|---|---|---|
| 抓取 | `scripts/crawl.mjs` | 读取公开游戏清单，去重，从每条 X 原帖取最新热度，记录每日快照 |
| 检测 | `scripts/check.mjs` | 检查每个试玩链接；连续 3 次打不开的自动下架，恢复后自动回来 |
| 截图 | `scripts/probe.mjs` | 只访问新游戏：取帖子画面、实机截图、下载大小、是否需要 WebGPU |
| 生成 | `scripts/build.mjs` | 输出网页用的 `site/data/games.json` |

### 自己加游戏或改文案

编辑 `data/curated.json`，提交后自动重新抓取：

- `games` 以 X 帖子编号为键，可改 `name`、`nameZh`、`genre`、`en`、`zh`、`keysEn`、`keysZh`；`"shot": "live"` 改用实机截图，`"frameAt": [10, 20]` 从视频第几秒取图，`"hide": true` 隐藏。
- `manual` 用来添加清单里没有的游戏。

收录门槛（最低点赞数）和来源在 `data/sources.json`。

### 可选：直接搜索 X

在 Settings → Secrets and variables → Actions 添加 `X_BEARER_TOKEN`（X 官方 API 令牌，付费）。之后每次抓取都会搜索新帖，结果写入 `data/candidates.json` 等你审核，不会自动上架陌生链接。

## 本地运行

```bash
npm install
npm run crawl && node scripts/check.mjs && npm run probe && npm run build
npm run serve   # http://localhost:8080
npm test
```

## 说明

- 模型标注以作者在 X 上的说法为准，没有逐一核验。
- 游戏、名称、截图归各自作者所有；作者可提 Issue 要求修改或下架。
- 名单线索来自 [JackChen-me](https://github.com/JackChen-me/awesome-gpt-6.3-astra-games)、[coolbat](https://github.com/coolbat/awesome-opus-5.6-usecase)（CC0）和 [ummydev](https://github.com/ummydev/awesome-gpt-astra-6.3-games)（MIT）的公开清单。X 数据通过 [FxTwitter](https://github.com/FxEmbed/FxEmbed) 接口读取。
- 字体 Chakra Petch 使用 SIL OFL 许可。
