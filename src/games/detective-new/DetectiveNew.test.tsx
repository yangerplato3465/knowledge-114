// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ThemeProvider } from '../../features/theme/ThemeProvider';
import { DetectiveNew } from './DetectiveNew';
import { createDetectiveScene, type DetectiveScene } from './scene';

vi.mock('./scene', async importOriginal => ({ ...await importOriginal<typeof import('./scene')>(), createDetectiveScene: vi.fn() }));
beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => {
  cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'fullscreenElement'); Reflect.deleteProperty(document, 'exitFullscreen');
});
function scene(): DetectiveScene { return { setState: vi.fn(), setReducedMotion: vi.fn(), focusHotspot: vi.fn(), destroy: vi.fn() }; }

async function reachChapter() {
  vi.mocked(createDetectiveScene).mockResolvedValue(scene());
  render(<ThemeProvider><DetectiveNew /></ThemeProvider>);
  await screen.findByRole('button', { name: '繼續' });
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  const next = (count: number) => { for (let i = 0; i < count; i++) click('繼續'); };
  next(6); click('一起進大廳'); next(5); click('看看展品'); click('查看標牌'); click('記下規則，繼續看看');
  click('放大看羅盤'); click('看好了，繼續'); next(3); click('陪諾爾到門廊'); next(1); click('到門廊幫忙');
  click('調整低處燈座'); next(6); click('回到大廳'); next(4); click('打開偵探筆記'); click('開始第一章'); next(3);
  return { click, next };
}

test('序幕銜接第一章；提示視窗能用 Escape 關閉，先選模型再放置並取卡', async () => {
  const { click } = await reachChapter();
  click('問露米'); expect(screen.getByRole('dialog', { name: '露米的小提示' })).toBeTruthy();
  fireEvent.keyDown(document, { key: 'Escape' });
  click('看看分類展台');
  for (const [model, zone] of [['舊銅鈴', '兩個條件都符合'], ['小鐵車', '只符合金屬條件'], ['陶土水罐', '只符合年代條件'], ['塑膠小船', '兩個條件都不符合']]) {
    click(`查看${model}的標籤`); click(`放到${zone}的區域`);
  }
  click('看看分類'); click('查看教材抽屜');
  expect(screen.getByRole('dialog', { name: '圖案順序卡' })).toBeTruthy();
  click('記好了，繼續調查'); click('回大廳'); click('整理調查紀錄');
  expect(screen.getByText('圖案順序卡', { selector: 'h4' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: '整理好了，和大家說說' })).toBeNull();
});

test('第一章筆記可完成章節；關閉筆記與接續收尾的連續 action 不會丟失', async () => {
  const { click, next } = await reachChapter();
  for (const name of ['查看空展櫃', '查看移動單', '查看扣鉤']) {
    click(name); if (name === '查看扣鉤') click('取下紙片，放進筆記'); click('記好了，繼續調查');
  }
  for (const [person, question, lines] of [['布諾', '展櫃鑰匙放在哪裡？', 4], ['布諾', '那條藍布是你的嗎？', 3], ['奧利', '清點鐘前，你看見什麼？', 5], ['菲恩', '羅盤是你搬走的嗎？', 5]] as const) {
    click(`問問${person}`); click(question); next(lines);
  }
  click('看看分類展台');
  for (const [model, zone] of [['舊銅鈴', '兩個條件都符合'], ['小鐵車', '只符合金屬條件'], ['陶土水罐', '只符合年代條件'], ['塑膠小船', '兩個條件都不符合']]) {
    click(`查看${model}的標籤`); click(`放到${zone}的區域`);
  }
  click('看看分類'); click('查看教材抽屜'); click('記好了，繼續調查'); click('回大廳'); click('整理調查紀錄');
  click('整理好了，和大家說說'); expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText('菲恩說羅盤在天文館。我們收好紙片和提示卡，準備去找鑰匙，再核對實物。')).toBeTruthy();
  next(3); expect(screen.getByText('第一章完成 · 下一站：工具室')).toBeTruthy();
  click('查看本章紀錄'); expect(screen.getByText(/工具室目前尚未開放/)).toBeTruthy();
});

test('鍵盤可讀標牌、關閉放大並回到可操作焦點；筆記與收合不重置對話', async () => {
  const view = scene(); vi.mocked(createDetectiveScene).mockResolvedValue(view);
  render(<ThemeProvider><DetectiveNew /></ThemeProvider>);
  await screen.findByRole('button', { name: '繼續' });
  for (let i = 0; i < 6; i++) fireEvent.click(screen.getByRole('button', { name: '繼續' }));
  fireEvent.click(screen.getByRole('button', { name: '一起進大廳' }));
  for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: '繼續' }));
  fireEvent.click(screen.getByRole('button', { name: '看看展品' }));
  const label = screen.getByRole('button', { name: '查看標牌' }); label.focus(); fireEvent.click(label);
  const heading = screen.getByRole('heading', { name: '星光羅盤的標牌' }); expect(document.activeElement).toBe(heading);
  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
  expect(document.activeElement).toBe(screen.getByRole('button', { name: '記下規則，繼續看看' }));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull(); expect(document.activeElement?.isConnected).toBe(true);
  expect(screen.getByRole('button', { name: '放大看羅盤' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '收起對話框' }));
  fireEvent.click(screen.getByRole('button', { name: /偵探筆記/ }));
  expect(screen.getByText('搬動展品的規則')).toBeTruthy();
  fireEvent.keyDown(document, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: /展開對話/ }));
  expect(screen.getByText('再點一下羅盤，靠近看看。')).toBeTruthy();
});

test('已離場的晚到場景會銷毀；重試成功後保留目前故事狀態', async () => {
  let finish!: (view: DetectiveScene) => void;
  vi.mocked(createDetectiveScene).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const first = render(<ThemeProvider><DetectiveNew /></ThemeProvider>); first.unmount();
  const late = scene(); await act(async () => finish(late)); expect(late.destroy).toHaveBeenCalledTimes(1);
  const ready = scene();
  vi.mocked(createDetectiveScene).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(ready);
  const second = render(<ThemeProvider><DetectiveNew /></ThemeProvider>);
  fireEvent.click(await screen.findByRole('button', { name: '重新載入' }));
  await screen.findByRole('button', { name: '繼續' });
  fireEvent.click(screen.getByRole('button', { name: '繼續' }));
  await waitFor(() => expect(ready.setState).toHaveBeenLastCalledWith(expect.objectContaining({ beat: 'welcome', line: 1 })));
  second.unmount(); expect(ready.destroy).toHaveBeenCalledTimes(1);
});

test('滿版替代模式可以退出，關筆記不會同時退出；切換不重置對話', async () => {
  vi.mocked(createDetectiveScene).mockResolvedValue(scene());
  const originalOverflow = document.body.style.overflow;
  const view = render(<ThemeProvider><DetectiveNew /></ThemeProvider>);
  fireEvent.click(await screen.findByRole('button', { name: '繼續' }));
  const line = '你們來了。今晚一起看看展覽嗎？';
  fireEvent.click(screen.getByRole('button', { name: '全螢幕' }));
  expect(screen.getByRole('button', { name: '退出全螢幕' }).getAttribute('aria-pressed')).toBe('true');
  expect(document.body.style.overflow).toBe('hidden'); expect(screen.getByText(line)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /偵探筆記/ }));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull(); expect(screen.getByRole('button', { name: '退出全螢幕' })).toBeTruthy();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.getByRole('button', { name: '全螢幕' }).getAttribute('aria-pressed')).toBe('false');
  expect(document.body.style.overflow).toBe(originalOverflow); expect(screen.getByText(line)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '全螢幕' })); view.unmount();
  expect(document.body.style.overflow).toBe(originalOverflow);
});

test('取消中的原生全螢幕晚到時立即退出，不能蓋回使用者的退出意圖', async () => {
  vi.mocked(createDetectiveScene).mockResolvedValue(scene());
  let enter!: () => void;
  const request = vi.fn(() => new Promise<void>(resolve => { enter = resolve; }));
  const exit = vi.fn(async () => {});
  Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exit });
  render(<ThemeProvider><DetectiveNew /></ThemeProvider>);
  await screen.findByRole('button', { name: '繼續' });
  const game = screen.getByRole('main');
  Object.defineProperty(game, 'requestFullscreen', { configurable: true, value: request });
  fireEvent.click(screen.getByRole('button', { name: '全螢幕' })); expect(request).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: '退出全螢幕' }));
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: game });
  fireEvent(document, new Event('fullscreenchange'));
  await act(async () => enter());
  expect(exit).toHaveBeenCalled(); expect(screen.getByRole('button', { name: '全螢幕' }).getAttribute('aria-pressed')).toBe('false');
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null });
  fireEvent(document, new Event('fullscreenchange'));
});
