import { mountPage } from './mountPage';
import { DetectiveCase } from './features/detective/DetectiveCase';
import '../assets/css/theme.css';
import '../assets/css/detective.css';

import './styles/ui.css';
import './styles/forest.css';
import './styles/forest-game-frame.css';

mountPage(<DetectiveCase gameId="owl" caseFile="golden-owl" />, { strict: false });
