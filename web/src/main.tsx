import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { APP_NAME } from './config';
import './index.css';

document.title = APP_NAME;

// VITE_MOCK=1 npm run dev → every /api call is answered in the browser (src/mocks/). Never in a build.
async function startMocks() {
  if (import.meta.env.DEV && import.meta.env.VITE_MOCK) {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledFrame: 'bypass' });
  }
}

startMocks().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
