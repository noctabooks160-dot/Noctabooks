import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((reg) => {
      const url = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
      if (!url.endsWith('/sw-push.js')) {
        reg.unregister().catch(() => {});
      }
    });
  });
} else {
  // Register PWA Service Worker for production offline support
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
