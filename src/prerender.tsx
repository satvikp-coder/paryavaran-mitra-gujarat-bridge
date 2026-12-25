/** Build-time only: the home screen as HTML, one copy per interface language (vite.config.ts). */
import { renderToString } from 'react-dom/server';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { SupportedLanguage } from './types/app';

export const render = (language: SupportedLanguage): string =>
  renderToString(
    <ErrorBoundary>
      <App initialLanguage={language} />
    </ErrorBoundary>
  );
