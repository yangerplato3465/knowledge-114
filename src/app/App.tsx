import type { CSSProperties } from 'react';
import { VersionLabel } from '../components/VersionLabel';
import { NoticeInk } from './NoticeInk';
import { useNoticeNavigation } from './useNoticeNavigation';

const entries = [
  { id: 'games', path: 'activities.html?category=games', name: '學習小遊戲', description: '玩遊戲、解謎題', featured: true },
  { id: 'science', path: 'activities.html?category=science', name: '科學小實驗', description: '動手做、找答案', featured: true },
  { id: 'downloads', path: 'downloads.html', name: '素材下載', description: '查找教材與檔案', featured: false },
  { id: 'teacher-tools', path: 'teacher-tools.html', name: '老師工具', description: null, featured: false },
] as const;

const base = import.meta.env.BASE_URL;
const art = base + 'assets/images/';
const boardArt = {
  '--board-frame': `url("${art}site/lobby-board-frame-v1.webp")`,
  '--title-plaque': `url("${art}site/lobby-title-plaque-v1.webp")`,
} as CSSProperties;

function parchmentStyle(id: string): CSSProperties {
  return { '--parchment': `url("${art}site/lobby-parchment-${id}-v3.webp")` } as CSSProperties;
}

export function App() {
  const takeNotice = useNoticeNavigation();
  return <div className="home-page">
    <a className="skip-link" href="#main">跳至主要內容</a>
    <main id="main" tabIndex={-1} className="learning-home">
      <picture className="lobby-map">
        <source media="(max-aspect-ratio: 3/4)" srcSet={art + 'site/rpg-island-lobby-portrait.webp'} width="710" height="1235" />
        <img src={art + 'site/rpg-island-lobby.webp'} alt="像素風島嶼地圖。風車、村落與田地由水道和木橋相連。" width="2217" height="1235" fetchPriority="high" />
      </picture>
      <div className="lobby-board" style={boardArt}>
        <h1 className="lobby-title">
          <img src={art + 'site/lobby-guild-inscription-v2.webp'} alt="Anita老師 冒險者公會" width="982" height="110" />
        </h1>
        <nav className="lobby-entries" aria-label="網站入口">
          {entries.map(({ id, path, name, description, featured }) => <a
            key={id}
            className={'lobby-entry lobby-entry-' + id + (featured ? ' lobby-entry-featured' : '')}
            style={parchmentStyle(id)}
            href={base + 'pages/' + path}
            onClick={takeNotice}
            aria-labelledby={'lobby-label-' + id}
            aria-describedby={description ? 'lobby-description-' + id : undefined}
          >
            <span className="notice-sheet">
              <NoticeInk notice={id} />
              <span className="notice-copy">
                <strong id={'lobby-label-' + id}>{name}</strong>
                {description && <span id={'lobby-description-' + id}>{description}</span>}
              </span>
              <span className="notice-corner" aria-hidden="true" />
            </span>
          </a>)}
        </nav>
        <article className="lobby-entry lobby-entry-world" style={parchmentStyle('world')} aria-labelledby="lobby-label-world">
          <div className="notice-sheet">
            <NoticeInk notice="world" />
            <span className="notice-copy">
              <strong id="lobby-label-world">虛擬世界入口</strong>
              <span>敬請期待</span>
            </span>
            <span className="notice-corner" aria-hidden="true" />
          </div>
        </article>
      </div>
    </main>
    <footer className="index-foot"><VersionLabel /></footer>
  </div>;
}
