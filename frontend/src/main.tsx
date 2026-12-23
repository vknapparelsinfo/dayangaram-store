import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/storefront.css';
import './styles/storefront-mobile.css';
import './styles/app-extras.css';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
