import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import { registerSw } from './utils/registerSw';

registerSw();

const root = document.getElementById('root')!;
const app = (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
// The build pre-renders the home screen; React takes over that markup rather than redrawing it.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
