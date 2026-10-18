import { useEffect, useRef, type ReactNode } from 'react';

export function StoryDialog({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const origin = document.activeElement as HTMLElement | null;
    const dialog = root.current!;
    dialog.querySelector<HTMLElement>('h2')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close.current(); }
      if (event.key !== 'Tab') return;
      const items = [...dialog.querySelectorAll<HTMLElement>('button, summary, a[href]')];
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && (!dialog.contains(document.activeElement) || document.activeElement === first || document.activeElement?.tagName === 'H2')) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      if (origin?.isConnected) origin.focus();
      else document.querySelector<HTMLElement>('.dn-next, .dn-notebook-button')?.focus();
    };
  }, []);
  return <div className="dn-modal-shade">
    <div className="dn-story-dialog" role="dialog" aria-modal="true" aria-labelledby="dn-dialog-title" ref={root}>
      <div className="dn-dialog-heading"><h2 tabIndex={-1} id="dn-dialog-title">{title}</h2>
        <button type="button" onClick={onClose} aria-label={`關閉${title}`}>關閉 ×</button></div>
      <div className="dn-dialog-content">{children}</div>
    </div>
  </div>;
}

