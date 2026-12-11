import type { ReactNode } from 'react';

export function LoadingStatus({ id, children, className = 'state' }: { id?: string; children: ReactNode; className?: string }) {
  return <p id={id} className={className} role="status">{children}</p>;
}
