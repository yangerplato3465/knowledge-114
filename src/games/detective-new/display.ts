/** 場景座標維持960×600；實際像素跟隨未旋轉的顯示尺寸與螢幕密度。 */
export function displayResolution(width: number, pixelRatio: number) {
  const density = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1;
  const scale = Number.isFinite(width) && width > 0 ? width / 960 : 1;
  return Math.min(3, Math.max(1, Math.ceil(scale * density * 20) / 20));
}

/** 全螢幕、方向或大小改變時重新配置畫布；離場不可留下晚到的重繪。 */
export function observeSceneSize(host: HTMLElement, redraw: (resolution: number) => void) {
  let active = true, frame = 0, last = 0;
  const resize = () => {
    frame = 0;
    if (!active) return;
    const resolution = displayResolution(host.clientWidth, window.devicePixelRatio);
    if (resolution !== last) { last = resolution; redraw(resolution); }
  };
  const queue = () => { if (active && !frame) frame = window.requestAnimationFrame(resize); };
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(queue);
  observer?.observe(host);
  window.addEventListener('resize', queue); document.addEventListener('fullscreenchange', queue);
  resize();
  return () => {
    active = false; observer?.disconnect();
    window.removeEventListener('resize', queue); document.removeEventListener('fullscreenchange', queue);
    if (frame) window.cancelAnimationFrame(frame);
  };
}
