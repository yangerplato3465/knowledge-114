import { ThemeSelect } from '../features/theme/ThemeProvider';
import { VersionLabel } from '../components/VersionLabel';

const entries = [
  { id: 'activities', name: '學習活動', description: '今天想做實驗、玩遊戲，還是當小偵探？' },
  { id: 'downloads', name: '素材下載', description: '找老師說的檔案，點一下檔名就能下載。' },
  { id: 'teacher-tools', name: '老師工具', description: '把教材分享給全班，或幫各組準備解謎用的驗證碼。' },
] as const;

export function App() {
  return <div className="station-page home-page">
    <a className="skip-link" href="#main">跳至主要內容</a>
    <header className="index-head"><p>Anita 老師的教學網站</p><ThemeSelect /></header>
    <main id="main" tabIndex={-1} className="learning-home">
      <div className="arrival">
        <picture className="arrival-art">
          <source media="(max-width: 600px)" srcSet={import.meta.env.BASE_URL + 'assets/images/site/forest-waystation-small.webp'} />
          <img src={import.meta.env.BASE_URL + 'assets/images/site/forest-waystation.webp'} alt="暮色中的石橋通往驛亭，屋簷下亮著一盞燈。" width="1200" height="800" fetchPriority="high" />
        </picture>
        <h1 className="index-wordmark" aria-label="暮光森林學習驛站">
        <span className="wordmark-name" aria-hidden="true"><span>暮光</span><span>森林</span></span>
        <span className="wordmark-sub" aria-hidden="true">學習驛站</span>
        </h1>
      </div>
      <nav className="index-entries" aria-label="網站入口">
        {entries.map(({id, name, description}) => <div key={id} className={'index-entry entry-' + id}>
          <a className="entry-button" href={import.meta.env.BASE_URL + 'pages/' + id + '.html'} aria-describedby={'desc-' + id}>{name}</a>
          <p className="entry-description" id={'desc-' + id}>{description}</p>
        </div>)}
      </nav>
    </main>
    <footer className="index-foot"><span>暮光森林學習驛站</span><VersionLabel /></footer>
  </div>;
}
