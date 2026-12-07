/**
 * Entry point of the application.
 * (The stylesheet is linked in index.html so that it is loaded before the
 * application is rendered.)
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('The page has no element with the id "root".');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
