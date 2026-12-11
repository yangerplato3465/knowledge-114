import type { ReactNode } from 'react';
import '../styles/lesson-frame.css';

export function LessonLayout({ chapters, children }: {
  chapters: readonly { id: string; label: string }[];
  children: ReactNode;
}) {
  return <>
    <a className="skip-link" href="#main">跳至主要內容</a>
    <div className="lesson-toolbar">
      <a className="lesson-return" href={`${import.meta.env.BASE_URL}#science`} aria-label="回科學小實驗選單">
        <span aria-hidden="true">←</span> 返回
      </a>
      <nav className="lesson-chapters" aria-label="教材章節">
        {chapters.map(({ id, label }) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>
    </div>
    <main id="main" tabIndex={-1}>{children}</main>
  </>;
}
