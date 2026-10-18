import { expect, test } from 'vitest';
import { availableHotspots, compassIsMissing, initialPrologue, lampIsLit, prologueReducer, sceneLocation,
  SCRIPTS, type PrologueState } from './prologue';

function finishScript(state: PrologueState) {
  const beat = state.beat;
  for (let i = 0; i < 20 && state.beat === beat; i++) state = prologueReducer(state, { type: 'next' });
  return state;
}
function explore() { return finishScript(finishScript(initialPrologue())); }

test('先讀標牌再觀察羅盤，不能用未開放物件跳過序幕', () => {
  let state = initialPrologue();
  expect(prologueReducer(state, { type: 'inspect', target: 'lamp' })).toBe(state);
  state = explore(); expect(sceneLocation(state)).toBe('hall'); expect(availableHotspots(state)).toEqual(['label']);
  expect(prologueReducer(state, { type: 'inspect', target: 'leave' })).toBe(state);
  state = prologueReducer(state, { type: 'inspect', target: 'label' });
  expect(state.notes).toEqual(['rule']); expect(availableHotspots(state)).toEqual([]);
  expect(prologueReducer(state, { type: 'next' })).toBe(state);
  state = prologueReducer(state, { type: 'close-detail' });
  state = prologueReducer(state, { type: 'inspect', target: 'compass' });
  expect(state.beat).toBe('compass'); expect(state.notes).not.toContain('compass');
  state = finishScript(prologueReducer(state, { type: 'close-detail' }));
  expect(state.notes).toEqual(['rule', 'compass', 'cloth']);
  expect(availableHotspots(state)).toContain('leave');
});

test('沒另點藍布也能前進；重看物件不重播開場、不重複新增筆記', () => {
  let state = explore();
  state = prologueReducer(state, { type: 'inspect', target: 'label' });
  state = prologueReducer(state, { type: 'close-detail' });
  state = prologueReducer(state, { type: 'inspect', target: 'compass' });
  state = finishScript(prologueReducer(state, { type: 'close-detail' }));
  const history = state.history.length;
  for (const target of ['compass', 'cloth', 'label'] as const) {
    state = prologueReducer(state, { type: 'inspect', target });
    state = prologueReducer(state, { type: 'close-detail' });
  }
  expect(state.history).toHaveLength(history); expect(state.notes).toHaveLength(3);
  state = prologueReducer(state, { type: 'inspect', target: 'leave' }); expect(state.beat).toBe('closing');
});

test('兩次鐘聲間諾爾全程在門廊；清點後才記錄失蹤、移除羅盤並開啟任務', () => {
  let state = explore();
  state = prologueReducer(state, { type: 'inspect', target: 'label' });
  state = prologueReducer(state, { type: 'close-detail' });
  state = prologueReducer(state, { type: 'inspect', target: 'compass' });
  state = finishScript(prologueReducer(state, { type: 'close-detail' }));
  state = prologueReducer(state, { type: 'inspect', target: 'leave' });
  expect(compassIsMissing(state)).toBe(false);
  state = finishScript(state); expect(state.beat).toBe('lamp'); expect(sceneLocation(state)).toBe('porch');
  state = prologueReducer(state, { type: 'inspect', target: 'lamp' });
  expect(lampIsLit(state)).toBe(true); expect(state.notes).not.toContain('lamp');
  state = finishScript(state); expect(sceneLocation(state)).toBe('porch');
  state = finishScript(state); expect(state.beat).toBe('discovery'); expect(compassIsMissing(state)).toBe(true);
  expect(state.notes).toContain('lamp'); expect(state.notes).not.toContain('missing');
  state = finishScript(state); expect(state.beat).toBe('complete'); expect(state.notebook).toBe(true);
  expect(state.notes).toEqual(['rule', 'compass', 'cloth', 'lamp', 'missing']);
  expect(state.history.filter(line => line.text === SCRIPTS.closing[0].text)).toHaveLength(1);
  expect(prologueReducer(state, { type: 'restart' })).toEqual(initialPrologue());
});

test('開筆記、收對話不會改變時間、場景或燈光進度', () => {
  let state = explore(); const before = { ...state };
  state = prologueReducer(state, { type: 'notebook', open: true });
  expect(prologueReducer(state, { type: 'next' })).toBe(state);
  state = prologueReducer(state, { type: 'notebook', open: false });
  state = prologueReducer(state, { type: 'toggle-dialogue' });
  expect(state.beat).toBe(before.beat); expect(state.notes).toEqual(before.notes); expect(state.history).toEqual(before.history);
});
