import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const { games } = read('site/data/games.json');

test('every game on the page is complete', () => {
  const slugs = new Set();
  for (const g of games) {
    assert.ok(g.name && g.en && g.zh, `${g.slug}: missing name or text`);
    assert.ok(['ada', 'astra', 'opus'].includes(g.model), g.slug);
    assert.match(g.play, /^https:\/\//); assert.match(g.post, /^https:\/\//);
    assert.match(g.slug, /^[a-z0-9-]+$/); assert.ok(!slugs.has(g.slug), 'duplicate ' + g.slug); slugs.add(g.slug);
    assert.ok(!['games', 'stats', 'guide', 'top'].includes(g.slug));
    if (g.shot) assert.ok(fs.existsSync(new URL('../site/' + g.shot, import.meta.url)), g.shot);
    if (g.kind === 'browser') assert.match(g.post, /^https:\/\/x\.com\//, g.slug);
  }
  assert.ok(games.length > 50);
});
