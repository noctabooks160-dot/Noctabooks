import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Crown,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import type { AppNotification } from '../types';
import {
  getActivePushSubscription,
  getNotificationPermission,
  sendTestWebPush,
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from '../utils/pushNotifications';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  userEmail?: string;
  onClose: () => void;
  onMarkAllRead: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  notifications,
  userEmail,
  onClose,
  onMarkAllRead,
}) => {
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushTesting, setPushTesting] = useState(false);
  const [pushStatusMsg, setPushStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    getActivePushSubscription().then((sub) => {
      if (active) {
        setPushSubscribed(Boolean(sub));
      }
    });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const permissionState = getNotificationPermission();

  const handleTogglePush = async () => {
    setPushLoading(true);
    setPushStatusMsg(null);
    if (pushSubscribed) {
      const res = await unsubscribeFromWebPush();
      setPushSubscribed(false);
      setPushStatusMsg(res.message);
    } else {
      const res = await subscribeToWebPush(userEmail);
      setPushSubscribed(res.subscribed);
      setPushStatusMsg(res.message);
    }
    setPushLoading(false);
  };

  const handleSendTestPush = async () => {
    setPushTesting(true);
    setPushStatusMsg(null);
    const res = await sendTestWebPush(userEmail);
    setPushStatusMsg(res.message);
    setPushTesting(false);
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'follower':
      case 'new_user':
        return <UserPlus className="w-4 h-4 text-[#D4AF37]" />;
      case 'chapter':
        return <BookOpen className="w-4 h-4 text-[#D4AF37]" />;
      case 'reply':
        return <MessageSquare className="w-4 h-4 text-[#D4AF37]" />;
      case 'founder_app':
        return <Crown className="w-4 h-4 text-[#D4AF37]" />;
      case 'report':
        return <ShieldAlert className="w-4 h-4 text-red-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-[#D4AF37]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="w-full max-w-md h-full bg-[#120D0F] border-l border-[#3B161E] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#3B161E]">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#D4AF37]" />
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Centro de Notificaciones
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#C9BFAF] hover:text-[#D4AF37] min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Cerrar notificaciones"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Web Push Subscription Banner */}
        <div className="px-5 py-3.5 border-b border-[#3B161E] bg-[#170D11] space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#F5EFE6]">
                Avisos Web Push (incluso cerrada)
              </p>
              <p className="text-[11px] text-[#C9BFAF]">
                Recibí avisos críticos, denuncias y nuevos capítulos en tu dispositivo.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {pushSubscribed && (
                <button
                  type="button"
                  disabled={pushTesting}
                  onClick={handleSendTestPush}
                  className="rounded-lg border border-[#D4AF37]/40 bg-[#0B090A] px-2.5 py-2 text-[11px] font-medium text-[#D4AF37] hover:bg-[#5C1624]/40 disabled:opacity-50"
                >
                  {pushTesting ? 'Enviando...' : 'Probar'}
                </button>
              )}
              <button
                type="button"
                disabled={pushLoading}
                onClick={handleTogglePush}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  pushSubscribed
                    ? 'border border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                    : 'bg-[#D4AF37] text-[#0B090A] hover:bg-[#E0BE4C]'
                }`}
              >
                {pushSubscribed ? <BellOff className="w-3.5 h-3.5" /> : <BellRing className="w-3.5 h-3.5" />}
                <span>
                  {pushLoading
                    ? 'Configurando...'
                    : pushSubscribed
                      ? 'Push Activo'
                      : 'Activar Push'}
                </span>
              </button>
            </div>
          </div>
          {permissionState === 'denied' && !pushStatusMsg && (
            <p className="text-[11px] text-amber-300">
              Las notificaciones están bloqueadas en tu navegador. Habilitalas desde el icono del candado junto a la URL.
            </p>
          )}
          {pushStatusMsg && (
            <p className="text-[11px] text-[#D4AF37]">{pushStatusMsg}</p>
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-b border-[#251116] text-xs">
          <span className="text-[#C9BFAF]">
            {notifications.filter((n) => !n.read).length} sin leer
          </span>
          <button
            onClick={onMarkAllRead}
            className="text-[#D4AF37] hover:underline font-medium"
          >
            Marcar todas como leídas
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#251116]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#9C8D80]">
              No tenés notificaciones pendientes.
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`p-4 transition-colors ${
                  item.read ? 'bg-transparent' : 'bg-[#5C1624]/25'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#5C1624] bg-[#0B090A]">
                    {getIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[#F5EFE6] truncate">
                        {item.title}
                      </p>
                      <span className="text-[11px] text-[#9C8D80] shrink-0">
                        {item.timeAgo}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#C9BFAF]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
