/**
 * Entry point of the application.
 * (The stylesheet is linked in index.html so that it is loaded before the
 * application is rendered.)
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
