import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ForestArt, type ForestObject } from '../components/ForestArt';
import { VersionLabel } from '../components/VersionLabel';
import { ThemeSelect } from '../features/theme/ThemeProvider';
import { categories, type Activity, type ActivityCategory } from '../content/navigation';

const art: Record<string, ForestObject> = { science: 'science', games: 'adventure', detective: 'key' };
const previewSize = 3;
const pageSize = 12;
const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase().trim();

function Entry({ item }: { item: Activity }) {
  return <><a className="entry-button" href={import.meta.env.BASE_URL + 'pages/' + item.path + '.html'} aria-describedby={'about-' + item.path}>{item.title}</a>
    <p id={'about-' + item.path}>{item.description}</p></>;
}

export function Activities({ catalog = categories }: { catalog?: ActivityCategory[] }) {
  const base = import.meta.env.BASE_URL;
  const directory = base + 'pages/activities.html';
  const params = new URLSearchParams(window.location.search);
  const group = catalog.find(category => category.id === params.get('category'));
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const input = useRef<HTMLInputElement>(null);
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const entries = catalog.flatMap(category => category.items.map(item => ({ category, item })));
  const results = entries.filter(({ category, item }) => (!group || category === group) &&
    words.every(word => normalize([category.title, category.starName, item.title, item.description].join(' ')).includes(word)));
  const browsing = !group && !words.length;
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(params.get('page'))) || 1));
  const rows = Math.max(1, ...catalog.map(category => Math.min(previewSize, category.items.length)));
  const grid = { '--catalog-rows': rows + 1 + Number(catalog.some(category => category.items.length > previewSize)), '--entry-rows': rows } as CSSProperties;
  function url(categoryId?: string, value = '', number = 1) {
    const search = new URLSearchParams();
    if (categoryId) search.set('category', categoryId);
    if (value.trim()) search.set('q', value);
    if (number > 1) search.set('page', String(number));
    return directory + (search.size ? '?' + search.toString() : '');
  }
  function changeQuery(value: string) {
    window.history.replaceState(window.history.state, '', url(group?.id, value));
    setQuery(value);
  }
  useEffect(() => {
    const focusCategory = () => {
      const id = window.location.hash.slice(1);
      if (!catalog.some(category => category.id === id)) return;
      const heading = document.getElementById(id);
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView?.({ block: 'nearest' });
    };
    focusCategory();
    window.addEventListener('hashchange', focusCategory);
    return () => window.removeEventListener('hashchange', focusCategory);
  }, [catalog]);

  return <div className="station-page catalog-page">
    <a className="skip-link" href="#main">跳至主要內容</a>
    <header className="index-head">
      <a className="catalog-brand" href={base + 'index.html'} aria-label="暮光森林學習驛站首頁">暮光森林 <small>學習驛站</small></a>
      <ThemeSelect />
    </header>
    <main id="main" tabIndex={-1} className="catalog-main">
      <header className="catalog-intro">
        <div>{group && <a className="catalog-back" href={directory + '#' + group.id}>回活動目錄</a>}
          <h1>{group?.title ?? '學習活動'}</h1>
          <p className="catalog-invite">{group?.description ?? '做個實驗、玩場遊戲，或和同學破一樁案子。'}</p>
        </div>
        <div className="catalog-tools">
          <label className="catalog-search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg>
            <input ref={input} type="search" aria-label={group ? '搜尋這個分類' : '搜尋全部活動'} placeholder={group ? '在這個分類裡找活動' : '輸入活動名稱或關鍵字'} value={query} onChange={event => changeQuery(event.target.value)} />
          </label>
          {catalog.length > 3 && <select aria-label="選擇活動分類" value={group?.id ?? ''} onChange={e => window.location.assign(url(e.target.value, query))}>
            <option value="">全部分類</option>{catalog.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>}
        </div>
      </header>
      <p className="catalog-count" role="status">{browsing ? `${catalog.length} 個分類・${entries.length} 個活動` : words.length ? `找到 ${results.length} 個活動` : `共 ${results.length} 個活動`}</p>
      {browsing ? <div className="catalog-groups" style={grid}>{catalog.map(category =>
        <section key={category.id} aria-labelledby={category.id}>
          <header className="catalog-group-head">
            <span className="catalog-illustration"><ForestArt name={art[category.id] ?? 'library'} /></span>
            <div><p>{category.starName}</p><h2 id={category.id} tabIndex={-1}>{category.title}</h2></div>
          </header>
          <ul>{category.items.slice(0, previewSize).map(item => <li key={item.path}><Entry item={item}/></li>)}</ul>
          {category.items.length > previewSize && <a className="catalog-more" href={url(category.id)} aria-label={`查看${category.title}全部 ${category.items.length} 個活動`}>查看全部 {category.items.length} 個活動</a>}
        </section>
      )}</div> : results.length ? <>
        <ul className="catalog-results">{results.slice((page - 1) * pageSize, page * pageSize).map(({ category, item }) =>
          <li key={item.path}>{!group && <small>{category.title}</small>}<Entry item={item}/></li>)}</ul>
        {pages > 1 && <nav className="catalog-pager" aria-label="活動分頁">
          {page > 1 && <a className="catalog-more" href={url(group?.id, query, page - 1)}>上一頁</a>}
          <span>第 {page} 頁，共 {pages} 頁</span>
          {page < pages && <a className="catalog-more" href={url(group?.id, query, page + 1)}>下一頁</a>}
        </nav>}
      </> : <div className="catalog-empty"><h2>還沒找到活動</h2><p>{group ? '試試別的關鍵字，或回活動目錄找找。' : '試試「魔法」或「墨水」，也可以再看一次所有活動。'}</p>
        {words.length > 0 && <button type="button" className="catalog-more" onClick={() => { changeQuery(''); input.current?.focus(); }}>清除搜尋</button>}</div>}
    </main>
    <footer className="index-foot"><nav aria-label="其他入口">
      <a href={base + 'index.html'}>回首頁</a><a href={base + 'pages/downloads.html'}>素材下載</a><a href={base + 'pages/teacher-tools.html'}>老師工具</a>
    </nav><VersionLabel /></footer>
  </div>;
}
