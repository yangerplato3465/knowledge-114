import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { NoticeMotion } from './useNoticeNavigation';
import spec from './notice-turn.json';

const atlasUrl = `${import.meta.env.BASE_URL}assets/images/site/lobby-games-paper-turn-v1.webp`;
const [width, height] = spec.frameSize;
const [paperWidth, paperHeight] = spec.paperSize;
const [left, top] = spec.paperOrigin;
const [columns, rows] = spec.grid;
const percent = (value: number) => `${value * 100}%`;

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

function faceClip(index: number) {
  const frame = spec.sourceFrames[index];
  if (frame === undefined) return { clipPath: 'inset(100% 0 0)' };

  const nextRim = Math.max(1, spec.frontRims.findIndex(rim => rim.frame >= frame));
  const from = spec.frontRims[nextRim - 1];
  const to = spec.frontRims[nextRim];
  const progress = (frame - from.frame) / (to.frame - from.frame);
  const edge = from.bottom.map((height, column, stops) => {
    const y = height + (to.bottom[column] - height) * progress;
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
  const hover = useRef<Animation | null>(null);

  function stopPreview() {
    hover.current?.cancel();
    hover.current = null;
  }

  useEffect(() => {
    if (!Element.prototype.animate) return;

    const asset = new Image();
    asset.onload = () => setReady(true);
    asset.src = atlasUrl;
    window.addEventListener('pagehide', stopPreview);
    return () => {
      asset.onload = null;
      stopPreview();
      window.removeEventListener('pagehide', stopPreview);
    };
  }, []);

  function preview(event: PointerEvent<HTMLAnchorElement>, entering: boolean) {
    const notice = event.currentTarget;
    if (!notice.hasAttribute('data-paper-turn') || event.pointerType !== 'mouse' || notice.hasAttribute('data-taking')
      || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const animation = hover.current;
    if (!animation && entering) {
      const atlas = notice.querySelector('.notice-atlas');
      if (!atlas) return;
      hover.current = atlas.animate(hoverFrames, { duration: spec.hoverMs, fill: 'both' });
      return;
    }

    if (!animation) return;
    const time = Number(animation.currentTime ?? 0);
    if (!entering && time <= 0) {
      stopPreview();
    } else if (!entering || time < spec.hoverMs) {
      animation.updatePlaybackRate(entering ? 1 : -1);
      animation.play();
    }
  }

  function flip(notice: HTMLAnchorElement): NoticeMotion | undefined {
    if (!notice.hasAttribute('data-paper-turn')) return;
    const atlas = notice.querySelector('.notice-atlas');
    const face = notice.querySelector('.notice-face');
    if (!atlas || !face) return;

    const progress = Number(hover.current?.currentTime ?? 0) / spec.hoverMs;
    const current = Math.max(0, Math.min(spec.hoverEnd, Math.floor(progress * spec.hoverEnd)));
    const frames = Array.from({ length: columns * rows - current }, (_, index) => current + index);
    stopPreview();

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
