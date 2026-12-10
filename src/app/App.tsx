import { lazy, Suspense, useEffect, useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from 'react';
import { VersionLabel } from '../components/VersionLabel';
import { NoticeInk } from './NoticeInk';
import type { ShelfCategory } from './LobbyShelf';
import { useNoticeNavigation } from './useNoticeNavigation';
import { noticeAtlasStyle, noticePaperStyle, useNoticeTurn, type NoticeId } from './useNoticeTurn';

const portraitEntries = [
  { id: 'games', path: '#games', name: '學習小遊戲', description: '玩遊戲、解謎題' },
  { id: 'science', path: '#science', name: '科學小實驗', description: '動手做、找答案' },
  { id: 'downloads', path: '#downloads', name: '素材下載', description: '查找教材與檔案' },
  { id: 'teacher-tools', path: 'teacher-tools.html', name: '老師工具', description: null },
  { id: 'world', path: null, name: '虛擬世界入口', description: '敬請期待' },
] as const;
const [games, science, downloads, teacherTools, world] = portraitEntries;
const landscapeEntries = [games, science, world, downloads, teacherTools];
const landscapeLayout = '(min-width: 460px) and (orientation: landscape)';

function subscribeToLayout(notify: () => void) {
  const media = window.matchMedia?.(landscapeLayout);
  media?.addEventListener('change', notify);
  return () => media?.removeEventListener('change', notify);
}

const isLandscapeLayout = () => window.matchMedia?.(landscapeLayout).matches ?? false;
const LobbyShelf = lazy(() => import('./LobbyShelf'));

function subscribeToShelf(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}

function activeShelf(): ShelfCategory | undefined {
  // Only the in-board destinations in portraitEntries use a fragment.
  return portraitEntries.find(({ path }) => path === window.location.hash)?.id as ShelfCategory | undefined;
}

const base = import.meta.env.BASE_URL;
const art = base + 'assets/images/';
const boardArt = {
  '--board-frame': `url("${art}site/lobby-board-frame-v1.webp")`,
  '--title-plaque': `url("${art}site/lobby-title-plaque-v1.webp")`,
} as CSSProperties;

interface NoticeSheetProps {
  id: NoticeId;
  name: string;
  description: string | null;
}

function NoticeSheet({ id, name, description }: NoticeSheetProps) {
  return <span className="notice-sheet">
    <span className="notice-atlas" aria-hidden="true" style={noticeAtlasStyle} />
    <span className="notice-face">
      <NoticeInk notice={id} />
      <span className="notice-copy">
        <strong id={'lobby-label-' + id}>{name}</strong>
        {description && <span id={'lobby-description-' + id}>{description}</span>}
      </span>
    </span>
  </span>;
}

export function App() {
  const isLandscape = useSyncExternalStore(subscribeToLayout, isLandscapeLayout, () => false);
  const entries = isLandscape ? landscapeEntries : portraitEntries;
  const turn = useNoticeTurn();
  const takeNotice = useNoticeNavigation(turn.flip);
  const shelf = useSyncExternalStore(subscribeToShelf, activeShelf, () => undefined);
  const previousShelf = useRef<ShelfCategory>(undefined);
  useEffect(() => {
    if (!shelf && previousShelf.current) {
      document.querySelector<HTMLElement>(`.lobby-entry-${previousShelf.current}`)?.focus({ preventScroll: true });
    }
    previousShelf.current = shelf;
  }, [shelf]);
  const noticeActions = (id: NoticeId) => ({
    onClick: takeNotice,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => turn.preview(event, true),
    onPointerLeave: (event: PointerEvent<HTMLElement>) => turn.preview(event, false),
    'data-paper-turn': turn.ready ? id : undefined,
  });

  return <div className="home-page">
    <a className="skip-link" href="#main">跳至主要內容</a>
    <main id="main" tabIndex={-1} className="learning-home">
      <picture className="lobby-map">
        <source media="(max-aspect-ratio: 3/4)" srcSet={art + 'site/rpg-island-lobby-portrait.webp'} width="710" height="1235" />
        <img src={art + 'site/rpg-island-lobby.webp'} alt="像素風島嶼地圖。風車、村落與田地由水道和木橋相連。" width="2217" height="1235" fetchPriority="high" />
      </picture>
      <div className="lobby-board" style={boardArt} data-shelf={shelf}>
        <h1 className="lobby-title">
          <img src={art + 'site/lobby-guild-inscription-v2.webp'} alt="Anita老師 冒險者公會" width="982" height="110" />
        </h1>
        <div className="lobby-contents">
          <nav className="lobby-entries" aria-label="網站入口" inert={!!shelf} aria-hidden={!!shelf || undefined} style={noticePaperStyle}>
            {entries.map(({ id, path, name, description }) => {
              const props = {
                className: 'lobby-entry lobby-entry-' + id,
                ...noticeActions(id),
                'aria-labelledby': 'lobby-label-' + id,
                'aria-describedby': description ? 'lobby-description-' + id : undefined,
              };
              const sheet = <NoticeSheet id={id} name={name} description={description} />;
              return path
                ? <a key={id} href={path.startsWith('#') ? path : base + 'pages/' + path} {...props}>{sheet}</a>
                : <button key={id} type="button" {...props}>{sheet}</button>;
            })}
          </nav>
          {shelf && <Suspense fallback={<p className="lobby-games-loading" role="status">正在展開選單…</p>}><LobbyShelf key={shelf} category={shelf} /></Suspense>}
        </div>
      </div>
    </main>
    <footer className="index-foot"><VersionLabel /></footer>
  </div>;
}
