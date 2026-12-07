// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';
import { Activities } from './Activities';
import { TeacherTools } from './TeacherTools';
import { ThemeProvider } from '../features/theme/ThemeProvider';
import { categories } from '../content/navigation';
import { teacherTools } from '../content/teacherTools';
import { version } from '../../config.json';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); window.history.replaceState(null, '', '/'); });
it('首頁以驛亭風景與三個文字入口導覽，不展示主打課程', () => {
  render(<ThemeProvider><App /></ThemeProvider>);
  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { level: 1, name: '暮光森林學習驛站' })).toBeTruthy();
  const art = within(main).getByRole('img', { name: /驛亭/ });
  expect(art.getAttribute('src')).toBe('/assets/images/site/forest-waystation.webp');
  expect(art.closest('a')).toBeNull();
  expect(main.querySelector('source')?.getAttribute('srcset')).toBe('/assets/images/site/forest-waystation-small.webp');
  expect(within(main).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(['/pages/activities.html', '/pages/downloads.html', '/pages/teacher-tools.html']);
  for (const title of ['學習活動', '素材下載', '老師工具']) {
    const entrance = within(main).getByRole('link', { name: title });
    expect(entrance.textContent).toBe(title);
    const description = document.getElementById(entrance.getAttribute('aria-describedby')!);
    expect(description?.textContent).toBeTruthy();
    expect(entrance.contains(description)).toBe(false);
    expect(entrance.querySelector('button,a')).toBeNull();
  }
  expect(screen.queryByText('魔法工坊')).toBeNull();
  expect(screen.queryByText('上傳素材')).toBeNull();
  expect(screen.queryByText('班級 RPG')).toBeNull();
  expect(screen.getAllByRole('link', { name: '老師工具' })).toHaveLength(1);
});
it('版本只顯示版號，首頁不再發送版本或清單請求', () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<ThemeProvider><App /></ThemeProvider>);
  expect(screen.getByLabelText('網站版本').textContent).toBe('v' + version);
  expect(fetcher).not.toHaveBeenCalled();
});
it('活動目錄預設列出全部五個活動，可由名稱直接進入', () => {
  render(<ThemeProvider><Activities /></ThemeProvider>);
  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { level: 1, name: '學習活動' })).toBeTruthy();
  expect(within(main).getAllByRole('link')).toHaveLength(5);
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
  render(<ThemeProvider><Activities /></ThemeProvider>);
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: category.title }));
  expect(within(screen.getByRole('main')).getAllByRole('link')).toHaveLength(5);
});
it('切換網址片段可定位其他分類', () => {
  render(<ThemeProvider><Activities /></ThemeProvider>);
  window.history.replaceState(null, '', '#detective');
  fireEvent(window, new HashChangeEvent('hashchange'));
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: '偵探事件簿' }));
});
it('老師工具集中三個受權限保護的入口', () => {
  render(<ThemeProvider><TeacherTools /></ThemeProvider>);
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
