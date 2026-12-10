// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';
import { Activities } from './Activities';
import { TeacherTools } from './TeacherTools';
import { categories } from '../content/navigation';
import { teacherTools } from '../content/teacherTools';
import { version } from '../../config.json';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); window.history.replaceState(null, '', '/'); });
it('首頁提供四個連結與虛擬世界的準備中告示', () => {
  render(<App />);
  const main = screen.getByRole('main');
  const title = within(main).getByRole('heading', { level: 1, name: 'Anita老師 冒險者公會' });
  expect(within(title).getByRole('img').getAttribute('src')).toBe('/assets/images/site/lobby-guild-inscription-v2.webp');
  const art = within(main).getByRole('img', { name: /島嶼地圖/ });
  expect(art.getAttribute('src')).toBe('/assets/images/site/rpg-island-lobby.webp');
  expect(art.closest('a')).toBeNull();
  expect(main.querySelector('source')?.getAttribute('srcset')).toBe('/assets/images/site/rpg-island-lobby-portrait.webp');
  expect(within(main).getAllByRole('link')).toHaveLength(4);
  for (const [title, path, description] of [
    ['學習小遊戲', '/pages/activities.html?category=games', '玩遊戲、解謎題'],
    ['科學小實驗', '/pages/activities.html?category=science', '動手做、找答案'],
    ['素材下載', '/pages/downloads.html', '查找教材與檔案'],
    ['老師工具', '/pages/teacher-tools.html', null],
  ] as const) {
    const entrance = within(main).getByRole('link', { name: title });
    expect(entrance.getAttribute('href')).toBe(path);
    expect(document.getElementById(entrance.getAttribute('aria-labelledby')!)?.textContent).toBe(title);
    if (description) {
      expect(within(entrance).getByText(description).id).toBe(entrance.getAttribute('aria-describedby'));
    } else {
      expect(entrance.getAttribute('aria-describedby')).toBeNull();
      expect(entrance.textContent).toBe(title);
    }
    expect(entrance.querySelector('button,a')).toBeNull();
  }
  const upcoming = within(main).getByRole('article', { name: '虛擬世界入口' });
  expect(within(upcoming).getByText('敬請期待')).toBeTruthy();
  expect(upcoming.closest('nav,a,button,[role="link"],[role="button"]')).toBeNull();
  expect(within(upcoming).queryByRole('link')).toBeNull();
  expect(screen.queryByText('魔法工坊')).toBeNull();
  expect(screen.queryByText('上傳素材')).toBeNull();
  expect(screen.queryByText('班級 RPG')).toBeNull();
  expect(screen.queryByText('Anita 老師的教學網站')).toBeNull();
  expect(screen.queryByLabelText('顯示主題')).toBeNull();
});
it('首頁一次取下一張委託單，離頁時取消尚未完成的動畫', () => {
  vi.useFakeTimers();
  render(<App />);
  const animation = Object.assign(new EventTarget(), { cancel: vi.fn() });
  const animate = vi.fn(() => animation);
  const first = Object.assign(screen.getByRole('link', { name: '學習小遊戲' }), { animate });
  const second = Object.assign(screen.getByRole('link', { name: '素材下載' }), { animate });

  expect(fireEvent.click(first)).toBe(false);
  expect(first.hasAttribute('data-taking')).toBe(true);
  expect(fireEvent.click(second)).toBe(false);
  expect(animate).toHaveBeenCalledTimes(1);

  fireEvent(window, new Event('pagehide'));
  expect(animation.cancel).toHaveBeenCalledTimes(1);
  expect(first.hasAttribute('data-taking')).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});
it('首頁另開分頁或減少動態時使用原生連結', () => {
  vi.useFakeTimers();
  const preference = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preference);
  render(<App />);
  const animate = vi.fn();
  const link = Object.assign(screen.getByRole('link', { name: '科學小實驗' }), { animate });

  expect(fireEvent.click(link, { ctrlKey: true })).toBe(true);
  expect(fireEvent.click(link, { button: 1 })).toBe(true);
  preference.matches = true;
  expect(fireEvent.click(link)).toBe(true);
  expect(animate).not.toHaveBeenCalled();
});
it('版本只顯示版號，首頁不再發送版本或清單請求', () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<App />);
  expect(screen.getByLabelText('網站版本').textContent).toBe('v' + version);
  expect(fetcher).not.toHaveBeenCalled();
});
it('活動目錄預設列出全部五個活動，可由名稱直接進入', () => {
  render(<Activities />);
  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { level: 1, name: '學習活動' })).toBeTruthy();
  expect(within(main).getAllByRole('link')).toHaveLength(5);
  expect(within(main).getAllByRole('region')).toHaveLength(2);
  const games = within(main).getByRole('region', { name: '互動學習' });
  expect(within(games).getByRole('link', { name: '黃金貓頭鷹雕像失竊事件' })).toBeTruthy();
  for (const category of categories) {
    const group = within(main).getByRole('region', { name: category.title });
    expect(within(group).getByText(category.starName)).toBeTruthy();
    for (const item of category.items) {
      const link = within(group).getByRole('link', { name: item.title });
      expect(link.getAttribute('href')).toBe('/pages/' + item.path + '.html');
      expect(within(group).getByText(item.description).id).toBe(link.getAttribute('aria-describedby'));
      expect(readFileSync('pages/' + item.path + '.html', 'utf8')).toContain('id="root"');
    }
  }
});
it.each(categories)('從既有 #$id 網址返回時定位分類，仍可看到其他活動', category => {
  window.history.replaceState(null, '', '/pages/activities.html#' + category.id);
  render(<Activities />);
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: category.title }));
  expect(within(screen.getByRole('main')).getAllByRole('link')).toHaveLength(5);
});
it('切換到舊版偵探網址片段時定位互動學習', () => {
  render(<Activities />);
  window.history.replaceState(null, '', '#detective');
  fireEvent(window, new HashChangeEvent('hashchange'));
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: '互動學習' }));
});
it('舊版偵探分類連結仍能搜尋案件', () => {
  window.history.replaceState(null, '', '/pages/activities.html?category=detective&q=線索座');
  render(<Activities />);
  expect(screen.getByRole('heading', { name: '互動學習' })).toBeTruthy();
  expect(screen.getByRole('link', { name: '黃金貓頭鷹雕像失竊事件' })).toBeTruthy();
  expect(screen.getByText('找到 1 個活動')).toBeTruthy();
});
it('老師工具集中三個受權限保護的入口', () => {
  render(<TeacherTools />);
  const links = within(screen.getByRole('main')).getAllByRole('link');
  expect(links.map(link => link.getAttribute('href'))).toEqual(teacherTools.map(item => '/pages/' + item.path + '.html'));
  expect(links).toHaveLength(3);
  for (const item of teacherTools) {
    const entrance = within(screen.getByRole('main')).getByRole('link', { name: item.title });
    expect(within(entrance).getByText(item.description).id).toBe(entrance.getAttribute('aria-describedby'));
    expect(entrance.querySelector('img')?.getAttribute('alt')).toBe('');
    expect(entrance.querySelector('button,a')).toBeNull();
    expect(readFileSync('pages/' + item.path + '.html', 'utf8')).toContain('id="root"');
  }
});

const largeCatalog = [
  { ...categories[0], items: Array.from({ length: 28 }, (_, i) => ({
    title: '觀察練習 ' + (i + 1), path: 'sample-' + (i + 1), description: i === 27 ? '找出紙上的足跡' : '看看樹上的葉子'
  })) }, ...categories.slice(1), { ...categories[1], id: 'reading', title: '故事屋', items: [
    { path: 'book', title: '故事接龍', description: '一起編個故事。' }
  ] }, { ...categories[1], id: 'writing', title: '寫作練習', items: [] }
];
it('大型目錄限制每一組的預覽，搜尋涵蓋尚未顯示的名稱與說明', () => {
  render(<Activities catalog={largeCatalog}/>);
  const group = screen.getByRole('region', { name: '科學小實驗' });
  expect(within(group).getAllByRole('link')).toHaveLength(4);
  expect(within(group).getByRole('link', { name: '查看科學小實驗全部 28 個活動' }).getAttribute('href')).toBe('/pages/activities.html?category=science');
  expect(screen.getByRole('combobox', { name: '選擇活動分類' })).toBeTruthy();
  const input = screen.getByRole('searchbox');
  fireEvent.change(input, {target: {value: '觀察座 足跡'}});
  expect(screen.getByRole('link', { name: '觀察練習 28' })).toBeTruthy();
  expect(screen.getByText('找到 1 個活動')).toBeTruthy();
  expect(new URLSearchParams(location.search).get('q')).toBe('觀察座 足跡');
  fireEvent.change(input, {target: {value: '找不到的詞'}});
  fireEvent.click(screen.getByRole('button', { name: '清除搜尋' }));
  expect(document.activeElement).toBe(input);
  expect(screen.getByRole('region', { name: '故事屋' })).toBeTruthy();
});
it('開啟分享的分類分頁能接續閱讀；搜尋或清除時回到第一頁', () => {
  window.history.replaceState(null, '', '/pages/activities.html?category=science&q=觀察&page=2');
  render(<Activities catalog={largeCatalog}/>);
  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', {level: 1, name: '科學小實驗'})).toBeTruthy();
  expect(within(main).getByRole('link', { name: '觀察練習 13' })).toBeTruthy();
  expect(within(main).queryByRole('link', { name: '觀察練習 25' })).toBeNull();
  expect(within(main).getByRole('link', { name: '回活動目錄' }).getAttribute('href')).toBe('/pages/activities.html#science');
  expect(new URL(within(main).getByRole('link', { name: '下一頁' }).getAttribute('href')!, location.href).searchParams.get('page')).toBe('3');
  fireEvent.change(screen.getByRole('searchbox'), {target:{value:'足跡'}});
  expect(within(main).getByRole('link', {name:'觀察練習 28'})).toBeTruthy();
  expect(location.search).not.toContain('page=');
});
