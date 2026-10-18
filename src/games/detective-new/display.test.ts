// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { displayResolution, observeSceneSize } from './display';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

test('全螢幕與高密度螢幕有足夠實際像素，較小場景仍有合理上限', () => {
  expect(displayResolution(1536, 1) * 960).toBe(1536);
  expect(displayResolution(960, 2) * 960).toBe(1920);
  expect(displayResolution(624, 2) * 960).toBeGreaterThanOrEqual(1248);
  expect(displayResolution(3840, 2)).toBe(3);
  expect(displayResolution(0, NaN)).toBe(1);
});

test('全螢幕與旋轉重新配置像素；同尺寸不重畫，離場取消晚到的回呼', () => {
  let notify!: () => void, scheduled!: FrameRequestCallback;
  const disconnect = vi.fn(), cancel = vi.fn();
  vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { notify = callback; } observe() {} disconnect = disconnect; });
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { scheduled = callback; return 7; });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(cancel);
  vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(1);
  const host = document.createElement('div'); let width = 960;
  Object.defineProperty(host, 'clientWidth', { get: () => width });
  const render = vi.fn(), dispose = observeSceneSize(host, render);
  expect(render).toHaveBeenLastCalledWith(1);
  width = 1536; document.dispatchEvent(new Event('fullscreenchange')); scheduled(0);
  expect(render).toHaveBeenLastCalledWith(1.6);
  notify(); scheduled(0); expect(render).toHaveBeenCalledTimes(2);
  width = 624; notify(); dispose(); scheduled(0);
  expect(cancel).toHaveBeenCalledWith(7); expect(disconnect).toHaveBeenCalledOnce();
  expect(render).toHaveBeenCalledTimes(2);
});
