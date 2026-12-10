const test = require('node:test');
const assert = require('node:assert/strict');

function makeStorage(entries = []) {
  const values = new Map(entries);
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}

test('偵探進度可跨重新整理接續，重新開始只清除當前案件', async () => {
  const { openCaseProgress } = await import('../assets/js/detective/progress.js');
  const otherKey = 'detective.progress.other';
  const storage = makeStorage([[otherKey, '{"v":2}']]);
  const open = () => openCaseProgress('owl', () => storage);
  const snapshot = { v: 2, scene: 'study', clues: ['paper'] };
  assert.equal(open().progress, null);
  assert.equal(open().save(snapshot), true);
  assert.deepEqual(open().progress, snapshot);
  assert.equal(open().clear(), true);
  assert.equal(open().progress, null);
  assert.equal(storage.getItem(otherKey), '{"v":2}');
});

test('偵探進度讀取失敗或已由另一分頁更新時保留原資料', async () => {
  const { openCaseProgress } = await import('../assets/js/detective/progress.js');
  const key = 'detective.progress.owl';
  const storage = makeStorage([[key, 'broken-json']]);
  const open = () => openCaseProgress('owl', () => storage);
  assert.equal(open().save({ v: 2 }), false);
  assert.equal(storage.getItem(key), 'broken-json');
  assert.equal(open().clear(), true);
  const stale = open();
  const snapshot = { v: 2, scene: 'study' };
  assert.equal(open().save(snapshot), true);
  assert.equal(stale.save({ v: 2, scene: 'hall' }), false);
  assert.deepEqual(open().progress, snapshot);
});
