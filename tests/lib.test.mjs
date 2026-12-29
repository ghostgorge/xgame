import test from 'node:test';
import assert from 'node:assert/strict';
import { parsers, parseZh, playKey, safeUrl, slugify, statusId } from '../scripts/lib.mjs';

test('only https links are accepted', () => {
  assert.equal(safeUrl('https://a.dev/x'), 'https://a.dev/x');
  for (const bad of ['http://a.dev', 'javascript:alert(1)', 'data:text/html,x', '', null]) assert.equal(safeUrl(bad), null);
});

test('the same game under slightly different URLs is one key', () => {
  assert.equal(playKey('https://www.a.dev/game/?utm=1'), playKey('https://a.dev/game'));
  assert.notEqual(playKey('https://a.dev/one'), playKey('https://a.dev/two'));
});

test('X post ids and slugs', () => {
  assert.equal(statusId('https://x.com/theo/status/2131472985521607127?s=20'), '2131472985521607127');
  assert.equal(statusId('https://reddit.com/r/x'), null);
  assert.equal(slugify("Corvin '56: Été & Co"), 'corvin-56-ete-and-co');
});

test('feed parsers', () => {
  const [a] = parsers['cases-jsonl']('{"title":"T","post":"https://x.com/a/status/123456","play":"https://p.dev","likes":5}\n', 'astra');
  assert.deepEqual([a.postId, a.model, a.likes], ['123456', 'astra', 5]);
  const [b] = parsers['usecases-json']('[{"title":"T","url":"https://x.com/a/status/99","demo_url":null,"author":"@a","likes":1}]', 'opus');
  assert.equal(b.authorUrl, 'https://x.com/a');
  const td = '<td width="50%" valign="top"><b><a href="u">A &amp; B</a></b><br><sub>Fun.</sub><sub>by <a href="https://x.com/m">Mo</a> · <a href="https://x.com/m/status/77">post</a> · ❤ 12.1K · <a href="https://g.dev">▶ Play</a></sub></td>';
  const [c] = parsers['vibegamer-readme'](td, 'astra');
  assert.deepEqual([c.title, c.likes, c.play, c.author], ['A & B', 12100, 'https://g.dev', 'Mo']);
  assert.equal(parseZh('- **[标题](u)** · [在 X](https://x.com/a/status/42)<br>介绍。\n')['42'].summary, '介绍。');
});
