import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MagicWorkshop } from './games/magic-workshop/MagicWorkshop';
import '../assets/css/theme.css';
import './styles/base.css';
import './styles/forest.css';
import './styles/forest-game-frame.css';

createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><MagicWorkshop /></ErrorBoundary></StrictMode>);
