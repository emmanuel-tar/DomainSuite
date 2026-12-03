/**
 * Service Worker Registration & Background Sync Helper
 */

type SyncCallback = () => void;
const syncListeners: Set<SyncCallback> = new Set();

export function onServiceWorkerSyncTriggered(callback: SyncCallback): () => void {
  syncListeners.add(callback);
  return () => {
    syncListeners.delete(callback);
  };
}

export function registerServiceWorker(onUpdate?: (registration: ServiceWorkerRegistration) => void) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    console.log('[SW Registration] Service workers are not supported in this browser.');
    return;
  }

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      console.log('[SW Registration] Service Worker registered with scope:', registration.scope);

      // Handle updates
      registration.onupdatefound = () => {
        const installingWorker = registration.installing;
        if (installingWorker == null) return;
        installingWorker.onstatechange = () => {
          if (installingWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              console.log('[SW Registration] New content is available; please refresh.');
              if (onUpdate) onUpdate(registration);
            } else {
              console.log('[SW Registration] Content is cached for offline use.');
            }
          }
        };
      };

      // Listen for messages broadcasted by Service Worker
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'SW_TRIGGER_AUTO_SYNC') {
          console.log('[SW Registration] Auto-sync message received from Service Worker!');
          syncListeners.forEach((cb) => cb());
        }
      });

    } catch (error) {
      console.warn('[SW Registration] Service Worker registration failed (this may occur in strict sandboxed frames):', error);
    }
  });
}

/**
 * Requests the browser to register a Background Sync event.
 * If Background Sync API is unsupported, falls back gracefully.
 */
export async function requestBackgroundSync(tag = 'sync-offline-transactions'): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    if ('sync' in registration) {
      // TypeScript definition for SyncManager
      await (registration as unknown as { sync: { register: (t: string) => Promise<void> } }).sync.register(tag);
      console.log('[SW Registration] Background sync registered with tag:', tag);
      return true;
    }
  } catch (err) {
    console.warn('[SW Registration] Background sync could not be registered:', err);
  }
  return false;
}

/**
 * Unregisters the service worker if needed.
 */
export async function unregisterServiceWorker() {
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.ready;
    await registration.unregister();
  }
}
