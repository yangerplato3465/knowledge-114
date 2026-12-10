// @vitest-environment jsdom
import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { DetectiveCase } from './DetectiveCase';

afterEach(() => {
  cleanup();
  delete window.DETECTIVE_GAME_ID;
});

test('黃金貓頭鷹案件直接顯示場景容器與回程入口', () => {
  render(<DetectiveCase gameId="owl" caseFile="golden-owl" />);
  expect(document.getElementById('gameContainer')).toBeTruthy();
  expect(screen.queryByLabelText(/驗證碼/)).toBeNull();
  for (const label of ['← 回互動學習', '從遊戲畫面回互動學習']) {
    expect(screen.getByRole('link', { name: label }).getAttribute('href')).toBe('/pages/activities.html#games');
  }
});

test('案件資料完成後直接載入引擎，並顯示載入失敗訊息', () => {
  render(<StrictMode><DetectiveCase gameId="owl" caseFile="golden-owl" /></StrictMode>);
  expect(window.DETECTIVE_GAME_ID).toBe('owl');
  const data = document.querySelector('script[src$="/detective/cases/golden-owl.js"]')!;
  const engineSelector = 'script[type="module"][src$="/detective/engine.js"]';
  expect(document.querySelector(engineSelector)).toBeNull();
  fireEvent.load(data);
  const engine = document.querySelector(engineSelector)!;
  expect(engine).toBeTruthy();
  fireEvent.error(engine);
  expect(screen.getByText('案件載入失敗，請重新整理後再試。')).toBeTruthy();
});

test('卸載後資料才載完，不得啟動引擎', () => {
  const view = render(<StrictMode><DetectiveCase gameId="owl" caseFile="golden-owl" /></StrictMode>);
  const data = document.querySelector('script[src$="/detective/cases/golden-owl.js"]')!;
  view.unmount();
  fireEvent.load(data);
  expect(document.querySelector('script[src*="/detective/"]')).toBeNull();
});
