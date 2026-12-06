import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/ui.css';
import { reviewMode } from './lib/env';
import { App } from './App';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (reviewMode()) document.documentElement.classList.add('review');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

(window as unknown as { __s81Ready: boolean }).__s81Ready = true;
