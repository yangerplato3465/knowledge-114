import { readdir, readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const base = process.env.VITE_BASE_PATH || '/';
const entries = ['index.html', ...(await readdir(new URL('pages/', root))).filter(p => p.endsWith('.html')).map(p => 'pages/' + p)];
for (const entry of entries) {
  const html = await readFile(new URL('dist/' + entry, root), 'utf8');
  assert.match(html, /id="root"/, entry + ' 必須使用 React root');
  assert.match(html, /type="module"[^>]+app-assets\//, entry + ' 必須載入 Vite 模組');
  assert.doesNotMatch(html, /原版|舊版|\/next\//);
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]*app-assets\/[^"#]+)"/g)) {
    assert.ok(url.startsWith(base), '錯誤的 base: ' + url);
    await access(new URL('dist/' + url.slice(base.length), root));
  }
}
for (const path of ['next', 'pages/turbo-museum.html', 'pages/word-sort.html', 'pages/quick-quiz.html', 'assets/js/theme.js', 'assets/js/upload.js', 'assets/css', 'assets/vendor/README.md', 'assets/vendor/pixi.min.js']) {
  await assert.rejects(access(new URL('dist/' + path, root)), path + ' 不可再發布');
}
for (const path of [
  'pages/class-rpg.html', 'pages/class-rpg-game.html', 'pages/detective-admin.html',
  'assets/js/class-rpg.js', 'assets/js/class-rpg-firebase.js', 'assets/js/class-rpg-game.js',
  'assets/js/class-rpg-model.js', 'assets/js/class-rpg-wander.js', 'assets/js/class-rpg-world-data.js', 'assets/js/detective/gate.js',
  'assets/js/detective/admin.js', 'assets/js/detective/code.js', 'pages/firestore.rules.txt', 'firestore.rules',
]) {
  await assert.rejects(access(new URL('dist/' + path, root)), path + ' 已停用，不可發布');
}
for (const path of ['config.json', 'assets/js/detective/engine.js', 'assets/js/detective/progress.js', 'assets/vendor/pixi.esm.min.js']) {
  assert.deepEqual(await readFile(new URL(path, root)), await readFile(new URL('dist/' + path, root)), path);
}
const workshop = 'assets/images/magic-workshop/';
const notices = JSON.parse(await readFile(new URL('src/app/notice-turn.json', root), 'utf8'));
for (const id of ['games', ...Object.keys(notices.notices)]) {
  const path = 'assets/images/site/lobby-' + id + '-paper-turn-v1.webp';
  assert.deepEqual(await readFile(new URL(path, root)), await readFile(new URL('dist/' + path, root)), path);
}
for (const art of [
  'magic-workshop-preview-v5', 'side-scroller-preview-v1', 'detective-golden-owl-preview-v4',
  'magic-workshop-paper-v1', 'side-scroller-paper-v1', 'detective-golden-owl-paper-v1', 'game-button-v1',
  'water-acid-base-preview-v1', 'magic-ink-preview-v1', 'water-acid-base-paper-v1', 'magic-ink-paper-v1',
]) {
  const path = 'assets/images/site/lobby-' + art + '.webp';
  assert.deepEqual(await readFile(new URL(path, root)), await readFile(new URL('dist/' + path, root)), path);
}
const displayManifest = JSON.parse(await readFile(new URL('docs/world/art/manifests/display-manifest.json', root), 'utf8'));
for (const { file } of displayManifest.assets) {
  const path = workshop + 'display/' + file;
  assert.deepEqual(await readFile(new URL(path, root)), await readFile(new URL('dist/' + path, root)), path);
}
for (const file of await readdir(new URL('dist/' + workshop, root), { recursive: true })) {
  assert.ok(file === 'display' || file.endsWith('.webp'), '工坊只發布顯示素材：' + file);
}
const music = 'assets/audio/magic-workshop/bgm.mp3';
assert.deepEqual(await readFile(new URL(music, root)), await readFile(new URL('dist/' + music, root)), music);
console.log(entries.length + ' 個 React 正式入口、base 與移除舊站檢查通過。');
