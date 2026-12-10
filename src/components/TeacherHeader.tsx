import { Icon } from './Icon';
import { BrandMark } from './BrandMark';
import '../styles/teacher-navigation.css';

export function TeacherHeader({ current }: { current?: 'upload' }) {
  const base = import.meta.env.BASE_URL;
  return <header className="teacher-header">
    <div className="site-header">
      <a className="site-brand" href={base + 'pages/teacher-tools.html'} aria-current={current ? undefined : 'page'}>
        <span className="brand-mark"><BrandMark /></span>
        <span><strong>老師工作室</strong><small>{current ? '暮光森林 · 回老師工具總覽' : '暮光森林 · 備課與分享'}</small></span>
      </a>
      <a className="teacher-home-link" href={base + 'index.html'}>學生首頁<Icon name="arrow" /></a>
    </div>
  </header>;
}
