import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Activities } from './app/Activities';
import '../assets/css/theme.css';
import './styles/station.css';
import './styles/activity-catalog.css';

createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><Activities /></ErrorBoundary></StrictMode>);
