import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { NoticeMotion } from './useNoticeNavigation';
import spec from './notice-turn.json';

export type NoticeId = 'games' | keyof typeof spec.notices;
const art = `${import.meta.env.BASE_URL}assets/images/site/`;
const atlasUrl = art + 'lobby-science-paper-turn-v1.webp?v=3';
const [columns, rows] = spec.grid;
const percent = (value: number) => `${value * 100}%`;
const { frameSize: [width, height], paperSize: [paperWidth, paperHeight], paperOrigin: [left, top], rims } =
  spec.notices.science;
export const noticePaperStyle = {
  '--paper-ratio': `${paperWidth} / ${paperHeight}`,
  '--parchment': `url("${art}lobby-parchment-science-v3.webp")`,
} as CSSProperties;
export const noticeAtlasStyle: CSSProperties = {
  left: percent(-left / paperWidth),
  top: percent(-top / paperHeight),
  width: percent(width / paperWidth),
  height: percent(height / paperHeight),
  backgroundImage: `url("${atlasUrl}")`,
  backgroundSize: `${percent(columns)} ${percent(rows)}`,
};

function framePosition(index: number) {
  const x = percent((index % columns) / (columns - 1));
  const y = percent(Math.floor(index / columns) / (rows - 1));
  return { backgroundPosition: `${x} ${y}` };
}

const frontRims = [[0, 100, 100, 100, 100, 100], ...rims];

function faceClip(index: number) {
  if (index >= spec.sourceFrames.length) return { clipPath: 'inset(100% 0 0)' };
  const nextRim = Math.max(1, frontRims.findIndex(([frame]) => frame >= index));
  const [start, ...from] = frontRims[nextRim - 1];
  const [end, ...to] = frontRims[nextRim];
  const progress = (index - start) / (end - start);
  const edge = from.map((height, column, stops) => {
    const y = height + (to[column] - height) * progress;
    return `${percent(column / (stops.length - 1))} ${y}%`;
  }).reverse();
  return { clipPath: `polygon(0 0, 100% 0, ${edge.join(', ')})` };
}

function timeline(frames: number[], getFrame: (frame: number) => Keyframe): Keyframe[] {
  return frames.map((frame, index) => ({
    ...getFrame(frame),
    offset: index / (frames.length - 1),
    easing: 'steps(1, end)',
  }));
}

const hoverFrames = timeline(Array.from({ length: spec.hoverEnd + 1 }, (_, index) => index), framePosition);

export function useNoticeTurn() {
  const [ready, setReady] = useState(false);
  const hover = useRef(new Map<NoticeId, Animation>());

  function stopPreview(id: NoticeId) {
    hover.current.get(id)?.cancel();
    hover.current.delete(id);
  }

  useEffect(() => {
    if (!Element.prototype.animate) return;

    const asset = new Image();
    asset.fetchPriority = 'low';
    asset.onload = () => setReady(true);
    asset.src = atlasUrl;
    const stopAll = () => hover.current.forEach((_, id) => stopPreview(id));
    window.addEventListener('pagehide', stopAll);
    return () => {
      asset.onload = null;
      stopAll();
      window.removeEventListener('pagehide', stopAll);
    };
  }, []);

  function preview(event: PointerEvent<HTMLElement>, entering: boolean) {
    const notice = event.currentTarget;
    const id = notice.dataset.paperTurn as NoticeId | undefined;
    if (!id || event.pointerType !== 'mouse' || notice.hasAttribute('data-taking')
      || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const animation = hover.current.get(id);
    if (!animation && entering) {
      const atlas = notice.querySelector('.notice-atlas');
      if (!atlas) return;
      hover.current.set(id, atlas.animate(hoverFrames, { duration: spec.hoverMs, fill: 'both' }));
      return;
    }

    if (!animation) return;
    const time = Number(animation.currentTime ?? 0);
    if (!entering && time <= 0) {
      stopPreview(id);
    } else if (!entering || time < spec.hoverMs) {
      animation.updatePlaybackRate(entering ? 1 : -1);
      animation.play();
    }
  }

  function flip(notice: HTMLElement): NoticeMotion | undefined {
    const id = notice.dataset.paperTurn as NoticeId | undefined;
    if (!id) return;
    const atlas = notice.querySelector('.notice-atlas');
    const face = notice.querySelector('.notice-face');
    if (!atlas || !face) return;

    const progress = Number(hover.current.get(id)?.currentTime ?? 0) / spec.hoverMs;
    const current = Math.max(0, Math.min(spec.hoverEnd, Math.floor(progress * spec.hoverEnd)));
    const frames = Array.from({ length: columns * rows - current }, (_, index) => current + index);
    stopPreview(id);

    const duration = spec.flipMs + (spec.hoverEnd - current) * spec.clickLeadFrameMs;
    const timing = { duration, fill: 'both' } as const;
    const animation = atlas.animate(timeline(frames, framePosition), timing);
    const lettering = face.animate(timeline(frames, faceClip), timing);
    return {
      animation,
      duration,
      cancel() {
        animation.cancel();
        lettering.cancel();
      },
    };
  }

  return { ready, preview, flip };
}
