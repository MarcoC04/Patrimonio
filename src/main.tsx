import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { registerUpdates } from './app/updates';
import { applyAppearance, loadAppearance } from './ui/appearance';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root non trovato.');

// L'aspetto scelto si applica prima di disegnare la pagina: niente lampo con lo stile sbagliato.
applyAppearance(loadAppearance());

registerUpdates();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
