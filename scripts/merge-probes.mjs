// Fold the per-shard probe results back into data/probes.json, dropping games no longer listed.
import fs from 'node:fs/promises';
import { p, readJson, writeJson } from './lib.mjs';

const { games } = await readJson('data/catalog.json');
const all = await readJson('data/probes.json', {});
for (const f of (await fs.readdir(p('out')).catch(() => [])).filter(f => /^probes-\d+\.json$/.test(f))) Object.assign(all, await readJson('out/' + f));
const live = new Set(games.map(g => g.slug));
await writeJson('data/probes.json', Object.fromEntries(Object.entries(all).filter(([k]) => live.has(k)).sort(([a], [b]) => a < b ? -1 : 1)));
for (const f of await fs.readdir(p('site/shots')).catch(() => [])) if (!live.has(f.split('.')[0])) await fs.rm(p('site/shots', f));
