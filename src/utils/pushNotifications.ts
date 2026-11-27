// Client-side Web Push API integration backed by /sw-push.js for Noctabooks
import type { AppNotification } from '../types';

export const PENDING_SW_PUSH_KEY = 'pending_sw_push_notifications';
const PUSH_SW_URL = '/sw-push.js';
const PUSH_SW_SCOPE = '/sw-push-scope/';

export interface SwPushNotificationRecord extends AppNotification {
  targetEmail?: string;
  critical?: boolean;
  createdAt?: string;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

async function waitForActiveWorker(reg: ServiceWorkerRegistration): Promise<ServiceWorkerRegistration> {
  if (reg.active) return reg;
  const worker = reg.installing || reg.waiting;
  if (!worker) return reg;

  await new Promise<void>((resolve) => {
    const timeout = window.setTimeout(resolve, 4000);
    const onStateChange = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        window.clearTimeout(timeout);
        worker.removeEventListener('statechange', onStateChange);
        resolve();
      }
    };
    worker.addEventListener('statechange', onStateChange);
  });
  return reg;
}

export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existingRegs = await navigator.serviceWorker.getRegistrations();
    const existingPushReg = existingRegs.find((r) => {
      const scriptUrl = r.active?.scriptURL || r.installing?.scriptURL || r.waiting?.scriptURL || '';
      return scriptUrl.endsWith('/sw-push.js') || r.scope.endsWith(PUSH_SW_SCOPE);
    });
    if (existingPushReg) {
      return await waitForActiveWorker(existingPushReg);
    }

    const reg = await navigator.serviceWorker.register(PUSH_SW_URL, {
      scope: PUSH_SW_SCOPE,
      type: 'classic',
    });
    return await waitForActiveWorker(reg);
  } catch {
    try {
      return await navigator.serviceWorker.ready;
    } catch {
      return null;
    }
  }
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const pushReg = await registerPushServiceWorker();
    if (pushReg) {
      const sub = await pushReg.pushManager.getSubscription();
      if (sub) return sub;
    }
    const allRegs = await navigator.serviceWorker.getRegistrations();
    for (const r of allRegs) {
      const sub = await r.pushManager.getSubscription();
      if (sub) return sub;
    }
    return null;
  } catch {
    return null;
  }
}

export async function syncPushSubscriptionEmail(userEmail?: string): Promise<void> {
  const cleanEmail = (userEmail || '').trim().toLowerCase();
  if (!cleanEmail || !isWebPushSupported() || Notification.permission !== 'granted') return;
  try {
    const sub = await getActivePushSubscription();
    if (!sub) return;
    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        userEmail: cleanEmail,
      }),
    });
  } catch {
    // Non-blocking sync
  }
}

export async function subscribeToWebPush(userEmail?: string): Promise<{
  ok: boolean;
  message: string;
  subscribed: boolean;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      ok: false,
      subscribed: false,
      message: 'Tu navegador no admite notificaciones web.',
    };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      subscribed: false,
      message:
        'Permiso de notificaciones bloqueado. Habilitalo desde el candado de la barra de direcciones.',
    };
  }

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return {
      ok: true,
      subscribed: true,
      message: 'Avisos locales activados en este navegador.',
    };
  }

  try {
    const keyRes = await fetch('/api/push/vapid-public-key');
    const keyData = (await keyRes.json()) as { publicKey?: string };
    if (!keyRes.ok || !keyData.publicKey) {
      return {
        ok: false,
        subscribed: false,
        message: 'No se pudo obtener la clave pública del servidor Push.',
      };
    }

    const reg = await registerPushServiceWorker();
    if (!reg) {
      return {
        ok: false,
        subscribed: false,
        message: 'No se pudo inicializar el servicio sw-push.js en este navegador.',
      };
    }

    let subscription = await reg.pushManager.getSubscription();
    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.publicKey) as BufferSource,
      });
    }

    const subRes = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        userEmail: (userEmail || '').trim().toLowerCase(),
      }),
    });

    if (!subRes.ok) {
      return {
        ok: false,
        subscribed: false,
        message: 'No se pudo registrar la suscripción Push en el servidor.',
      };
    }

    return {
      ok: true,
      subscribed: true,
      message: 'Web Push activo con sw-push.js. Recibirás avisos críticos incluso con la app cerrada.',
    };
  } catch {
    return {
      ok: false,
      subscribed: false,
      message:
        'No se pudo activar Web Push en esta vista (probá abrir la app en pestaña principal o instalarla como PWA).',
    };
  }
}

export async function unsubscribeFromWebPush(): Promise<{ ok: boolean; message: string }> {
  try {
    const existing = await getActivePushSubscription();
    if (existing) {
      const endpoint = existing.endpoint;
      await existing.unsubscribe();
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
    }
    return { ok: true, message: 'Notificaciones Push desactivadas en este dispositivo.' };
  } catch {
    return { ok: false, message: 'No se pudo desactivar la suscripción Push.' };
  }
}

export async function sendTestWebPush(userEmail?: string): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const sub = await getActivePushSubscription();
    if (!sub) {
      return {
        ok: false,
        message: 'Activá primero el permiso Push en este dispositivo.',
      };
    }
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userEmail: (userEmail || '').trim().toLowerCase(),
        endpoint: sub.endpoint,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; sentCount?: number; error?: string };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        message: data.error || 'No se pudo entregar el aviso de prueba a este dispositivo.',
      };
    }
    return {
      ok: true,
      message: 'Aviso de prueba enviado a través de sw-push.js.',
    };
  } catch {
    return { ok: false, message: 'Sin conexión para enviar la prueba Push.' };
  }
}

export async function dispatchWebPushAlert(params: {
  title: string;
  body: string;
  targetAudience: 'creator' | 'all' | 'user';
  targetEmail?: string;
  actorEmail?: string;
  authToken?: string | null;
  type?: AppNotification['type'];
  critical?: boolean;
  notificationId?: string;
  tag?: string;
}): Promise<{ ok: boolean; sentCount?: number; error?: string }> {
  try {
    const { authToken, ...bodyPayload } = params;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    const res = await fetch('/api/push/send', {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyPayload),
    });
    const data = (await res.json()) as { ok?: boolean; sentCount?: number; error?: string };
    if (!res.ok) {
      return { ok: false, error: data.error || 'Error enviando notificación Push.' };
    }
    return { ok: true, sentCount: data.sentCount ?? 0 };
  } catch {
    return { ok: false, error: 'Sin conexión para enviar Push.' };
  }
}
