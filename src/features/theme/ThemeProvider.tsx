import { createContext, useContext, useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

type Mode = 'light' | 'dark';
type Preference = Mode | 'system';
const KEY = 'knowledge114-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';
function read(fallback: Preference): Preference {
  try {
    const value = localStorage.getItem(KEY);
    if (value === 'dark' || value === 'light' || value === 'system') return value;
  } catch { /* 無儲存權限時使用頁面預設 */ }
  return fallback;
}
function watchSystemTheme(onChange: () => void) {
  const query = window.matchMedia?.(DARK_QUERY);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}
function systemIsDark() {
  return window.matchMedia?.(DARK_QUERY).matches ?? false;
}
const ThemeContext = createContext<{ mode: Mode; preference: Preference; setPreference: (value: Preference) => void } | null>(null);

export function ThemeProvider({ children, defaultPreference = 'light' }: { children: ReactNode; defaultPreference?: Preference }) {
  const [preference, update] = useState(() => read(defaultPreference));
  const systemDark = useSyncExternalStore(watchSystemTheme, systemIsDark);
  const mode: Mode = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === KEY || event.key === null) update(read(defaultPreference));
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [defaultPreference]);
  const setPreference = (next: Preference) => {
    update(next);
    try { localStorage.setItem(KEY, next); } catch { /* 無儲存權限仍可切換 */ }
  };
  return <ThemeContext.Provider value={{ mode, preference, setPreference }}>{children}</ThemeContext.Provider>;
}
export function ThemeSelect() {
  const theme = useContext(ThemeContext)!;
  const dark = theme.mode === 'dark';
  return <div className="theme-select" data-dark={dark} aria-label="顯示主題">
    <button className="theme-switch-button" type="button" role="switch" aria-label="深色模式" aria-checked={dark} title={`切換為${dark ? '淺色' : '深色'}主題`} onClick={() => theme.setPreference(dark ? 'light' : 'dark')}>
      <span className="theme-switch-mark" aria-hidden="true">✦</span><span className="theme-switch-label" aria-hidden="true">{dark ? '深色' : '淺色'}</span>
      <span className="theme-switch-track" aria-hidden="true"><span className="theme-switch-thumb" /></span>
    </button>
  </div>;
}

export function ThemeMenu() {
  const { preference, setPreference } = useContext(ThemeContext)!;
  return <select className="lobby-theme" aria-label="顯示主題" value={preference} onChange={event => setPreference(event.currentTarget.value as Preference)}>
    <option value="system">系統主題</option>
    <option value="light">淺色主題</option>
    <option value="dark">深色主題</option>
  </select>;
}
