'use client';

import { useEffect } from 'react';

// Registers public/sw.js in production builds only (a dev service worker would cache stale bundles)
export default function ServiceWorkerRegister(): null {
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;

        const register = (): void => {
            navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error: unknown) => {
                console.error('Service worker registration failed:', error);
            });
        };

        // Wait for the page to finish loading so registration never competes with first paint
        if (document.readyState === 'complete') {
            register();
            return;
        }

        window.addEventListener('load', register, { once: true });
        return () => window.removeEventListener('load', register);
    }, []);

    return null;
}
