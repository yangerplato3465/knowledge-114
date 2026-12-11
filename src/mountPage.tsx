import { StrictMode, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';

export function mountPage(page: ReactElement, { strict = true } = {}) {
  const content = <ErrorBoundary>{page}</ErrorBoundary>;
  createRoot(document.getElementById('root')!).render(strict ? <StrictMode>{content}</StrictMode> : content);
}
