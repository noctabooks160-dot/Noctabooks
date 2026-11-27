/* Service Worker Web Push Listener for Noctabooks */
const DB_NAME = 'NoctabooksOfflineDB';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';
const PENDING_PUSH_KEY = 'pending_sw_push_notifications';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function openNoctabooksDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function persistIncomingPushNotification(entry) {
  try {
    const db = await openNoctabooksDB();
    const existing = await new Promise((resolve) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(PENDING_PUSH_KEY);
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });

    const deduped = [entry, ...existing.filter((item) => item && item.id !== entry.id)].slice(0, 50);

    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(deduped, PENDING_PUSH_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB unavailable in restricted context
  }
}

async function broadcastToClients(message) {
  try {
    const clientList = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });
    for (const client of clientList) {
      client.postMessage(message);
    }
  } catch {
    // Ignore broadcast failure
  }
}

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Noctabooks',
    body: 'Tenés una nueva actualización crítica en Noctabooks.',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    url: '/?notif=1',
    tag: 'noctabooks-push',
    type: 'chapter',
    critical: false,
    notificationId: `push_${Date.now()}`,
    targetEmail: '',
    createdAt: new Date().toISOString(),
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const notificationRecord = {
    id: payload.notificationId || `push_${Date.now()}`,
    type: payload.type || 'chapter',
    title: payload.title,
    detail: payload.body,
    timeAgo: 'Ahora',
    read: false,
    targetEmail: payload.targetEmail || '',
    critical: Boolean(payload.critical),
    createdAt: payload.createdAt || new Date().toISOString(),
  };

  const options = {
    body: payload.body,
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/pwa-192x192.png',
    tag: payload.tag || 'noctabooks-push',
    renotify: true,
    requireInteraction: Boolean(payload.critical),
    vibrate: payload.critical ? [180, 90, 180] : undefined,
    data: {
      url: payload.url || '/?notif=1',
      notificationId: notificationRecord.id,
      type: notificationRecord.type,
    },
    actions: [{ action: 'open', title: 'Ver en Noctabooks' }],
  };

  event.waitUntil(
    Promise.all([
      persistIncomingPushNotification(notificationRecord),
      broadcastToClients({
        type: 'NOCTABOOKS_PUSH_RECEIVED',
        notification: notificationRecord,
      }),
      self.registration.showNotification(payload.title, options),
    ]),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || '/?notif=1';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'NOCTABOOKS_PUSH_OPENED',
            notificationId: data.notificationId || null,
            url: targetUrl,
          });
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        let appKey = event.oldSubscription?.options?.applicationServerKey;
        if (!appKey) {
          const res = await fetch('/api/push/vapid-public-key');
          const data = await res.json();
          if (data && data.publicKey) {
            const padding = '='.repeat((4 - (data.publicKey.length % 4)) % 4);
            const base64 = (data.publicKey + padding).replace(/-/g, '+').replace(/_/g, '/');
            const raw = atob(base64);
            const arr = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
            appKey = arr.buffer;
          }
        }
        if (!appKey) return;

        const newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appKey,
        });

        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: newSub.toJSON(),
            oldEndpoint: event.oldSubscription?.endpoint || '',
          }),
        });
      } catch {
        // Subscription renewal will happen on next app visit
      }
    })(),
  );
});
