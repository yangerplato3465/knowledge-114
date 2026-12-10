import { LessonLayout } from '../../components/LessonLayout';
import { LabProvider } from './interactions';
import { LessonContent } from './LessonContent';
import '../../../assets/css/styles.css';
import './water-acid-base.css';
const chapters = [
  { id: 'slide1', label: '封面' }, { id: 'slide2', label: '水與解離' },
  { id: 'slide3', label: '認識 pH / pOH' }, { id: 'slide4', label: '平衡守則' },
  { id: 'slide5', label: '互動實驗室' },
];

export function WaterAcidBase() {
  return <LessonLayout chapters={chapters}>
    <div className="water-lesson"><LabProvider><LessonContent /></LabProvider></div>
  </LessonLayout>;
}
