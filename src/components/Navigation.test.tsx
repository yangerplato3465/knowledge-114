// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { PageLayout } from './PageLayout';
import { TeacherHeader } from './TeacherHeader';

afterEach(cleanup);

test('直接開啟教材仍有固定的活動上層，網站名稱另連首頁', () => {
  render(<PageLayout activityTitle="魔法工坊" activityCategory="games"><h1>魔法工坊</h1></PageLayout>);
  const trail = screen.getByRole('navigation', { name: '目前位置' });
  expect(within(trail).getByRole('link', { name: '← 回冒險座' }).getAttribute('href')).toBe('/pages/activities.html#games');
  expect(within(trail).getByText('魔法工坊').getAttribute('aria-current')).toBe('page');
  expect(screen.getByRole('link', { name: /暮光森林/ }).getAttribute('href')).toBe('/index.html');
  expect(screen.queryByRole('switch', { name: '深色模式' })).toBeNull();
  expect(within(screen.getByRole('navigation', { name: '主要導覽' })).getByRole('link', { name: '學習活動' }).getAttribute('aria-current')).toBe('page');
});

test.each(['upload', 'class-rpg', 'detective-admin'] as const)('老師工具 %s 可切換同層工具、回總覽及學生首頁', current => {
  render(<TeacherHeader current={current} />);
  expect(screen.getByRole('link', { name: /回老師工具總覽/ }).getAttribute('href')).toBe('/pages/teacher-tools.html');
  expect(screen.getByRole('link', { name: /學生首頁/ }).getAttribute('href')).toBe('/index.html');
  const links = within(screen.getByRole('navigation', { name: '老師工具切換' })).getAllByRole('link');
  expect(links.filter(link => link.getAttribute('aria-current') === 'page').map(link => link.getAttribute('href'))).toEqual([`/pages/${current}.html`]);
  expect(links).toHaveLength(3);
  expect(screen.queryByRole('navigation', { name: '主要導覽' })).toBeNull();
  expect(screen.queryByRole('switch', { name: '深色模式' })).toBeNull();
});
