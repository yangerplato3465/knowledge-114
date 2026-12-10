import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Upload } from './features/materials/Upload';
import '../assets/css/theme.css';

import './styles/ui.css';

import './styles/forest.css';
import './styles/forest-pages.css';

createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><Upload /></ErrorBoundary></StrictMode>);
