import { useEffect } from 'react';
import { ForestArt, type ForestObject } from '../components/ForestArt';
import { VersionLabel } from '../components/VersionLabel';
import { ThemeSelect } from '../features/theme/ThemeProvider';
import { categories } from '../content/navigation';

const art: Record<string, ForestObject> = { science: 'science', games: 'adventure', detective: 'key' };

export function Activities() {
  const base = import.meta.env.BASE_URL;
  useEffect(() => {
    // 遊戲和教材保留原有的分類返回網址。React 掛載後才能定位標題。
    const focusCategory = () => {
      const id = window.location.hash.slice(1);
      if (!categories.some(category => category.id === id)) return;
      const heading = document.getElementById(id);
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView?.({ block: 'nearest' });
    };
    focusCategory();
    window.addEventListener('hashchange', focusCategory);
    return () => window.removeEventListener('hashchange', focusCategory);
  }, []);

  return <div className="station-page catalog-page">
    <a className="skip-link" href="#main">跳至主要內容</a>
    <header className="index-head">
      <a className="catalog-brand" href={base + 'index.html'} aria-label="暮光森林學習驛站首頁">暮光森林 <small>學習驛站</small></a>
      <ThemeSelect />
    </header>
    <main id="main" tabIndex={-1} className="catalog-main">
      <h1>學習活動</h1>
      <p className="catalog-invite">想試哪一個？點活動名稱就能開始。</p>
      <div className="catalog-groups">{categories.map(category =>
        <section key={category.id} aria-labelledby={category.id}>
          <header className="catalog-group-head">
            <ForestArt name={art[category.id]} />
            <div><p>{category.starName}</p><h2 id={category.id} tabIndex={-1}>{category.title}</h2></div>
          </header>
          <ul>{category.items.map(item => <li key={item.path}>
            <a className="entry-button" href={base + 'pages/' + item.path + '.html'} aria-describedby={'about-' + item.path}>{item.title}</a>
            <p id={'about-' + item.path}>{item.description}</p>
          </li>)}</ul>
        </section>
      )}</div>
    </main>
    <footer className="index-foot"><nav aria-label="其他入口">
      <a href={base + 'index.html'}>回首頁</a><a href={base + 'pages/downloads.html'}>素材下載</a><a href={base + 'pages/teacher-tools.html'}>老師工具</a>
    </nav><VersionLabel /></footer>
  </div>;
}
