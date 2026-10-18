import { expect, test, vi } from 'vitest';
import { ART_FILES, loadDetectiveArt, type DetectivePixi } from './art';
const count = ART_FILES.length + 6;
const flush = async () => { for (let i = 0; i < 15; i++) await Promise.resolve(); };
function fixture() {
  const Assets = { load: vi.fn(async (_input: unknown) => ({})), unload: vi.fn(async (_url: string) => {}) };
  return { P: { Assets } as unknown as DetectivePixi, Assets };
}
test('重疊場景共用素材，舊場景卸載不會銷毀新場景的圖集', async () => {
  const { P, Assets } = fixture();
  const first = await loadDetectiveArt(P, new AbortController().signal);
  const second = await loadDetectiveArt(P, new AbortController().signal);
  expect(Assets.load).toHaveBeenCalledTimes(count);
  first.destroy(); await flush(); expect(Assets.unload).not.toHaveBeenCalled();
  second.destroy(); second.destroy(); await flush(); expect(Assets.unload).toHaveBeenCalledTimes(count);
});
test('離場後晚到的素材全部釋放，不能回傳已取消的場景', async () => {
  const { P, Assets } = fixture(), controller = new AbortController();
  // 所有素材共用同一個可控制完成的下載，模擬離場後才回傳。
  let resolve!: (value: object) => void; const download = new Promise<object>(done => { resolve = done; });
  Assets.load.mockImplementation(() => download);
  const pending = loadDetectiveArt(P, controller.signal);
  const rejected = expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  await flush(); controller.abort(); resolve({}); await rejected; await flush();
  expect(Assets.unload).toHaveBeenCalledTimes(count);
});
test('下載失敗可重試，不留下半份素材或沿用失敗的快取', async () => {
  const { P, Assets } = fixture();
  Assets.load.mockRejectedValueOnce(new Error('network'));
  await expect(loadDetectiveArt(P, new AbortController().signal)).rejects.toThrow('network'); await flush();
  const scene = await loadDetectiveArt(P, new AbortController().signal);
  expect(Assets.load.mock.calls.length).toBeGreaterThan(count); scene.destroy(); await flush();
});
