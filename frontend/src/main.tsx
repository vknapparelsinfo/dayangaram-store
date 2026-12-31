import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/storefront.css';
import './styles/storefront-mobile.css';
import './styles/app-extras.css';
import { App } from './app/App';
import { captureAppError, initMonitoring } from './lib/monitoring';

initMonitoring();

window.addEventListener('vite:preloadError', (event) => {
  captureAppError(event.payload ?? new Error('Lazy module preload failed'), {
    kind: 'vite_preload_error',
  });
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
