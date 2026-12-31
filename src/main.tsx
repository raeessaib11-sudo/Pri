import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { captureInstallPromptEarly } from './hooks/usePWAInstall';
import './index.css';

// Chrome can fire beforeinstallprompt before React mounts; capture it now so
// the in-app Install button still works.
captureInstallPromptEarly();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(<App />);
