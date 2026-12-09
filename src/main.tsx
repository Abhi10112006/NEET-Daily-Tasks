import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@/styles/tokens.css';
import '@/styles/styles.css';
import App from './App';

// Register offline-first Service Worker:
// Caches the entire app + all installed libraries after first load and auto-updates
// only when a new deploy is pushed to Netlify.
const updateSW = registerSW({
  immediate: true,
  onOfflineReady() {
    window.dispatchEvent(new Event('pwa:offline-ready'));
  },
  onNeedRefresh() {
    updateSW(true);
    window.dispatchEvent(new Event('pwa:updated'));
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    // Check Netlify for a new deploy when returning to the app
    window.addEventListener('focus', () => {
      registration.update().catch(() => {});
    });
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
