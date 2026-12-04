'use client';

import { useEffect } from 'react';

export default function PWARegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
        .catch(() => {});
      return;
    }

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.serviceWorker.getRegistration('/').then((reg) => {
        if (!reg || (!reg.active && !reg.waiting && !reg.installing)) return;
        reg.update().catch(() => {});
      }).catch(() => {});
    };

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.active || registration.waiting || registration.installing) {
          registration.update().catch((err) => {
            console.warn('[SW] Update check failed:', err);
          });
        }
        document.addEventListener('visibilitychange', onVisibilityChange);
      })
      .catch((err) => {
        // SW registration is non-critical — fail silently
        console.warn('[SW] Registration failed:', err);
      });

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return null;
}
