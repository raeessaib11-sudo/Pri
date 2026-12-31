import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { captureInstallPromptEarly } from './hooks/usePWAInstall';
import './index.css';

// Chrome can fire beforeinstallprompt before React mounts; capture it now so
// the in-app Install button still works.
captureInstallPromptEarly();

// Without persistent storage, Android may evict the IndexedDB music vault
// when the device runs low on space. Installed PWAs are usually granted this.
if (navigator.storage?.persist) {
  navigator.storage
    .persisted()
    .then((alreadyPersisted) => alreadyPersisted || navigator.storage.persist())
    .catch(() => {});
}

// The Android APK already serves every file from inside the app package,
// so the offline service worker is only needed for the browser PWA.
if ('serviceWorker' in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(<App />);
