import type { CSSProperties } from 'react';
import { ThemeMenu } from '../features/theme/ThemeProvider';
import { VersionLabel } from '../components/VersionLabel';
import { NoticeInk } from './NoticeInk';
import { useNoticeNavigation } from './useNoticeNavigation';

const entries = [
  { id: 'activities', name: '學習活動', description: '玩遊戲、做實驗、解謎題' },
  { id: 'downloads', name: '素材下載', description: '查找教材與檔案' },
  { id: 'teacher-tools', name: '老師工具', description: '班級管理與驗碼' },
] as const;

const base = import.meta.env.BASE_URL;
const art = base + 'assets/images/';
const parchment = { '--parchment': `url("${art}site/lobby-parchment-v1.webp")` } as CSSProperties;

export function App() {
  const takeNotice = useNoticeNavigation();
  return <div className="home-page">
    <a className="skip-link" href="#main">跳至主要內容</a>
    <header className="index-head">
      <p className="lobby-credit"><img src={art + 'site-mark.svg'} width="28" height="28" alt="" />Anita 老師的教學網站</p>
      <ThemeMenu />
    </header>
    <main id="main" tabIndex={-1} className="learning-home">
      <picture className="lobby-map">
        <source media="(max-aspect-ratio: 3/4)" srcSet={art + 'site/rpg-island-lobby-portrait.webp'} width="710" height="1235" />
        <img src={art + 'site/rpg-island-lobby.webp'} alt="像素風島嶼地圖。風車、村落與田地由水道和木橋相連。" width="2217" height="1235" fetchPriority="high" />
      </picture>
      <div className="lobby-board" style={parchment}>
        <h1 className="lobby-title">
          <span>暮光森林</span><small>學習驛站</small>
        </h1>
        <nav className="lobby-entries" aria-label="網站入口">
          {entries.map(({ id, name, description }) => <a
            key={id}
            className={'lobby-entry lobby-entry-' + id}
            href={base + 'pages/' + id + '.html'}
            onClick={takeNotice}
            aria-labelledby={'lobby-label-' + id}
            aria-describedby={'lobby-description-' + id}
          >
            <NoticeInk notice={id} />
            <span className="notice-copy">
              <strong id={'lobby-label-' + id}>{name}</strong>
              <span id={'lobby-description-' + id}>{description}</span>
            </span>
            <span className="notice-arrow" aria-hidden="true" />
          </a>)}
        </nav>
      </div>
    </main>
    <footer className="index-foot"><VersionLabel /></footer>
  </div>;
}
