import { useEffect, useRef, type MouseEvent } from 'react';

const removeDuration = 285;

export interface NoticeMotion {
  animation: Animation;
  duration: number;
  cancel: () => void;
}

export function useNoticeNavigation(playCustomMotion: (notice: HTMLElement) => NoticeMotion | undefined) {
  const cancelPending = useRef<(() => void) | null>(null);

  useEffect(() => {
    const reset = () => cancelPending.current?.();
    window.addEventListener('pagehide', reset);
    window.addEventListener('hashchange', reset);
    return () => {
      window.removeEventListener('pagehide', reset);
      window.removeEventListener('hashchange', reset);
      reset();
    };
  }, []);

  return (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (cancelPending.current) {
      event.preventDefault();
      return;
    }

    const notice = event.currentTarget;
    if (!notice.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const motion = playCustomMotion(notice);
    const href = notice instanceof HTMLAnchorElement ? notice.href : null;
    if (!motion && !href) return;
    const animation = motion?.animation ?? notice.animate([
      { transform: 'translateY(0)', opacity: 1, easing: 'steps(2, end)' },
      { transform: 'translateY(-8px)', opacity: 1, offset: .38, easing: 'steps(4, end)' },
      { transform: 'translate(4px, 24px) rotate(3deg)', opacity: 0 },
    ], { duration: removeDuration, fill: 'forwards' });
    event.preventDefault();
    notice.dataset.taking = '';

    function finish() {
      window.clearTimeout(fallback);
      animation.removeEventListener('finish', finish);
      if (href) window.location.assign(href);
      else cancelPending.current?.();
    }

    // A hidden or throttled tab may not deliver an animation event promptly.
    const fallback = window.setTimeout(finish, (motion?.duration ?? removeDuration) + 75);
    animation.addEventListener('finish', finish, { once: true });
    cancelPending.current = () => {
      window.clearTimeout(fallback);
      animation.removeEventListener('finish', finish);
      if (motion) motion.cancel();
      else animation.cancel();
      delete notice.dataset.taking;
      cancelPending.current = null;
    };
  };
}
