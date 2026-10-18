import { expect, test } from 'vitest';
import { chapterGoal, chapterHint, chapterHits, chapterLine, chapterMissing, chapterReducer as reduce, initialChapter,
  MODELS, MODEL_IDS, modelZone, TOPICS, ZONES, type ChapterState, type ModelId, type TopicId, type ZoneId } from './chapter1';
import { initialPrologue, prologueReducer } from './prologue';

function finishTalk(s: ChapterState) { let guard = 0; while (s.talk && guard++ < 20) s = reduce(s, { type: 'next' }); return s; }
const ready = () => finishTalk(initialChapter());
function ask(s: ChapterState, topic: TopicId) {
  s = reduce(s, { type: 'person', person: TOPICS[topic].person });
  return finishTalk(reduce(s, { type: 'topic', topic }));
}
function inspect(s: ChapterState, target: 'cabinet' | 'paper' | 'register') {
  s = reduce(s, { type: 'inspect', target });
  if (target === 'paper') s = reduce(s, { type: 'collect-paper' });
  return reduce(s, { type: 'close' });
}
function placed(s: ChapterState) {
  s = reduce(s, { type: 'inspect', target: 'exhibit' });
  for (const model of MODEL_IDS) {
    s = reduce(s, { type: 'select', model }); s = reduce(s, { type: 'place', zone: modelZone(model) });
  } return s;
}
test('只有完成序幕才能進第一章；舊筆記保留，暫停筆記時不能繞過調查狀態', () => {
  const initial = initialPrologue(); expect(prologueReducer(initial, { type: 'start-chapter' })).toBe(initial);
  const prologue = { ...initial, beat: 'complete' as const, notes: ['missing' as const], notebook: true };
  const chapter = prologueReducer(prologue, { type: 'start-chapter' });
  expect(chapter.notes).toEqual(['missing']); expect(chapter.notebook).toBe(false); expect(chapter.chapter?.talk).toBe('intro');
  const paused = { ...chapter, notebook: true };
  expect(prologueReducer(paused, { type: 'chapter', action: { type: 'next' } })).toBe(paused);
});
test('紙片必須取下才入袋；重看現場、訪談不重複給物品或筆記', () => {
  let s = reduce(ready(), { type: 'inspect', target: 'paper' }); expect(s.notes).not.toContain('paper');
  s = reduce(s, { type: 'collect-paper' }); s = reduce(s, { type: 'collect-paper' });
  expect(s.notes).toEqual(['paper']); expect(chapterHits(s)).toEqual([]);
  s = reduce(s, { type: 'close' }); s = inspect(inspect(s, 'cabinet'), 'cabinet');
  s = ask(ask(s, 'keys'), 'keys'); expect(s.notes).toEqual(['paper', 'cabinet', 'keys']);
  expect(chapterMissing(s)).toContain('cloth');
});
test('目擊完整一次提供，沉默不直接定罪；承認後不再演出不知怎麼說', () => {
  let s = ask(ready(), 'witness');
  expect(s.history.some(line => line.text.includes('我沒掀開布'))).toBe(true);
  s = ask(s, 'confession'); expect(chapterGoal(s)).toContain('菲恩已說明');
  expect(chapterMissing(s)).not.toContain('finn');
  const count = s.history.length; s = ask(s, 'finn');
  expect(s.history.slice(count).some(line => line.text.includes('不知道該怎麼說'))).toBe(false);
  expect(s.notes).not.toContain('finn'); expect(s.notes).toContain('confession');
});
test('詢問許可不假裝已看過文件；訪談與放大期間拒絕其他場景操作', () => {
  let s = ask(ready(), 'permission'); expect(s.notes).not.toContain('register');
  s = reduce(s, { type: 'person', person: 'oli' });
  expect(reduce(s, { type: 'topic', topic: 'keys' })).toBe(s);
  expect(reduce(s, { type: 'inspect', target: 'exhibit' })).toBe(s);
  s = reduce(s, { type: 'close' }); s = inspect(s, 'register'); expect(s.notes).toContain('register');
});
test('四件模型的256種安排，只有全部符合雙條件時才開抽屜', () => {
  expect(Object.fromEntries(MODEL_IDS.map(id => [id, modelZone(id)]))).toEqual({ bell: 'both', car: 'metal', jar: 'old', boat: 'neither' });
  const zones = Object.keys(ZONES) as ZoneId[];
  for (let value = 0; value < 256; value++) {
    const placements: Partial<Record<ModelId, ZoneId>> = {};
    MODEL_IDS.forEach((id, index) => { placements[id] = zones[(value >> (index * 2)) & 3]; });
    const s = { ...ready(), room: 'exhibit' as const, placements };
    const checked = reduce(s, { type: 'check' });
    expect(checked.classified).toBe(MODEL_IDS.every(id => placements[id] === modelZone(id)));
    expect(checked.notes).not.toContain('order');
  }
  expect(MODELS.bell.metal && MODELS.bell.old).toBe(true);
});
test('未放齊／放錯可重放；重設只動模型，不清除調查與紙片', () => {
  let s = inspect(ready(), 'paper'); s = reduce(s, { type: 'inspect', target: 'exhibit' });
  s = reduce(s, { type: 'check' }); expect(chapterLine(s).text).toContain('還有模型');
  s = reduce(s, { type: 'select', model: 'bell' }); s = reduce(s, { type: 'place', zone: 'neither' });
  s = reduce(s, { type: 'reset' }); expect(s.placements).toEqual({}); expect(s.notes).toContain('paper');
});
test('提示由玩家主動加深；陪做一次只放一件，仍由玩家檢查與取卡', () => {
  let s = reduce(ready(), { type: 'inspect', target: 'exhibit' });
  expect(reduce(s, { type: 'assist' })).toBe(s);
  for (let step = 0; step < 4; step++) {
    s = reduce(s, { type: 'help' }); expect(s.hint).toBe(0);
    s = reduce(s, { type: 'more-hint' }); s = reduce(s, { type: 'more-hint' });
    expect(chapterHint(s)).toContain('銅鈴'); s = reduce(s, { type: 'assist' });
    expect(Object.keys(s.placements)).toHaveLength(step + 1); expect(s.classified).toBe(false);
  }
  s = reduce(s, { type: 'check' }); expect(s.classified).toBe(true);
  expect(s.notes).not.toContain('order'); s = reduce(s, { type: 'inspect', target: 'drawer' });
  expect(s.notes).toContain('order'); expect(chapterHits(s)).toEqual([]);
});
test('自由切換展台與大廳保留分類；完成後無法抹去成果或再拿第二張卡', () => {
  let s = placed(ready()); s = reduce(s, { type: 'inspect', target: 'back' });
  expect(Object.keys(s.placements)).toHaveLength(4);
  s = reduce(s, { type: 'inspect', target: 'exhibit' }); s = reduce(s, { type: 'check' });
  const placements = s.placements; s = reduce(s, { type: 'reset' }); expect(s.placements).toBe(placements);
  s = reduce(s, { type: 'inspect', target: 'drawer' }); s = reduce(s, { type: 'close' });
  s = reduce(s, { type: 'inspect', target: 'drawer' }); expect(s.notes.filter(id => id === 'order')).toHaveLength(1);
});
test('完成章節需取得現場、證詞與提示卡；正常與提前坦承分支皆能收束', () => {
  for (const early of [false, true]) {
    let s = ready(); expect(reduce(s, { type: 'finish' })).toBe(s);
    for (const target of ['cabinet', 'paper', 'register'] as const) s = inspect(s, target);
    for (const topic of ['keys', 'cloth', 'witness', early ? 'confession' : 'finn'] as TopicId[]) s = ask(s, topic);
    s = reduce(placed(s), { type: 'check' }); s = reduce(s, { type: 'inspect', target: 'drawer' });
    s = reduce(s, { type: 'close' }); expect(chapterMissing(s)).toEqual([]);
    s = reduce(s, { type: 'finish' }); expect(s.talk).toBe('ending');
    if (early) expect(chapterLine(s).text).toContain('菲恩說羅盤在天文館');
    s = finishTalk(s); expect(s.done).toBe(true); expect(s.room).toBe('hall');
  }
});
test('場景操作全部在邊界內；模型標籤與四區都可獨立用鍵盤點選', () => {
  for (const room of ['hall', 'exhibit'] as const) {
    const hits = chapterHits({ ...ready(), room });
    expect(new Set(hits.map(hit => hit.id)).size).toBe(hits.length);
    for (const hit of hits) { expect(hit.x).toBeGreaterThanOrEqual(0); expect(hit.y + hit.h).toBeLessThanOrEqual(450); expect(hit.x + hit.w).toBeLessThanOrEqual(960); }
    if (room === 'exhibit') { expect(hits.filter(hit => hit.id.startsWith('model-'))).toHaveLength(4); expect(hits.filter(hit => hit.id.startsWith('zone-'))).toHaveLength(4); }
  }
});
