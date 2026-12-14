import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/studio.css';
import './styles/widgets.css';

declare global {
  interface Window {
    pcGenUIStudio?: {
      mount: (container: HTMLElement) => void;
    };
  }
}

function mountStudio(container: HTMLElement) {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

window.pcGenUIStudio = { mount: mountStudio };

const rootElement = document.getElementById('genui-root');
if (rootElement) {
  mountStudio(rootElement);
}
