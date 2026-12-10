import { useEffect, useRef, type MouseEvent } from 'react';

const removeDuration = 285;

export function useNoticeNavigation() {
  const cancelPending = useRef<(() => void) | null>(null);

  useEffect(() => {
    const reset = () => cancelPending.current?.();
    window.addEventListener('pagehide', reset);
    return () => {
      window.removeEventListener('pagehide', reset);
      reset();
    };
  }, []);

  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (cancelPending.current) {
      event.preventDefault();
      return;
    }

    const notice = event.currentTarget;
    if (!notice.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const animation = notice.animate([
      { transform: 'translateY(0)', opacity: 1, easing: 'steps(2, end)' },
      { transform: 'translateY(-8px)', opacity: 1, offset: .38, easing: 'steps(4, end)' },
      { transform: 'translate(4px, 24px) rotate(3deg)', opacity: 0 },
    ], { duration: removeDuration, fill: 'forwards' });
    event.preventDefault();
    notice.dataset.taking = '';

    function navigate() {
      window.clearTimeout(fallback);
      animation.removeEventListener('finish', navigate);
      window.location.assign(notice.href);
    }

    // A hidden or throttled tab may not deliver an animation event promptly.
    const fallback = window.setTimeout(navigate, removeDuration + 75);
    animation.addEventListener('finish', navigate, { once: true });
    cancelPending.current = () => {
      window.clearTimeout(fallback);
      animation.removeEventListener('finish', navigate);
      animation.cancel();
      delete notice.dataset.taking;
      cancelPending.current = null;
    };
  };
}
