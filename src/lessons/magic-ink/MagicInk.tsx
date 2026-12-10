import { LessonLayout } from '../../components/LessonLayout';
import { QuizProvider } from './interactions';
import { LessonContent } from './LessonContent';
import '../../../assets/css/magic-ink.css';
import './magic-ink.css';
const chapters = [
  { id: 'cover', label: '封面' }, { id: 'pen-world', label: '原子筆的世界' }, { id: 'ink', label: '墨水的奧秘' },
  { id: 'science', label: '科學小實驗' }, { id: 'story', label: '消失的墨水' },
  { id: 'experiment', label: '變色魔法' }, { id: 'challenge', label: '回家挑戰' },
];

export function MagicInk() {
  return <LessonLayout chapters={chapters}>
    <div className="magic-ink-lesson"><QuizProvider><LessonContent /></QuizProvider></div>
  </LessonLayout>;
}
