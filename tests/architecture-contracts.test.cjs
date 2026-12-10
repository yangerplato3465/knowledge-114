const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const read = path => readFileSync(path, 'utf8');

test('偵探存檔 v2 保留非 state 欄位並限制未知資料', () => {
  const engine = read('assets/js/detective/engine.js');
  assert.match(engine, /const SAVE_VERSION = 2/);
  for (const field of ['visitedScenes', 'dropPlayed', 'objPositions', 'misjudge', 'closed', 'flags']) {
    assert.match(engine, new RegExp(`\\b${field}\\b`), `存檔缺少 ${field}`);
  }
  assert.match(engine, /if \(!p \|\| p\.v !== SAVE_VERSION\) return false/);
});

test('現役 Pixi ESM 版本有記錄且沒有 sourcemap 404', () => {
  const vendor = read('assets/vendor/README.md');
  const esm = read('assets/vendor/pixi.esm.min.js');
  assert.match(vendor, /pixi\.esm\.min\.js \| 8\.20\.1/);
  assert.doesNotMatch(esm, /sourceMappingURL/);
});
