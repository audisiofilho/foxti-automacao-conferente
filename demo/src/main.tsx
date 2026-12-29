// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app.tsx';

const container = document.getElementById('app');
if (!container) throw new Error('A página está sem o elemento #app.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
