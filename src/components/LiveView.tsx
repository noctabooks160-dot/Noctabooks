import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Crown,
  Lock,
  MessageCircleQuestion,
  Mic,
  Plus,
  Radio,
  Send,
  Star,
  Users,
  Video,
} from 'lucide-react';
import type { LiveMessage, LiveRoom } from '../types';

interface LiveViewProps {
  rooms: LiveRoom[];
  initialMessages: LiveMessage[];
  userName: string;
  onCreateRoom: (room: LiveRoom) => void;
}

export const LiveView: React.FC<LiveViewProps> = ({
  rooms,
  initialMessages,
  userName,
  onCreateRoom,
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.id ?? '');
  const [messages, setMessages] = useState<LiveMessage[]>(initialMessages);
  const [inputText, setInputText] = useState('');
  const [isQuestion, setIsQuestion] = useState(false);
  const [hostPreviewOn, setHostPreviewOn] = useState(false);
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMode, setNewMode] = useState<'Video' | 'Audio'>('Video');
  const [newPrivacy, setNewPrivacy] = useState<'Pública' | 'Club de Fans'>('Pública');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const activeRoom = rooms.find((r) => r.id === selectedRoomId) ?? rooms[0];
  const roomMessages = messages.filter((m) => m.roomId === activeRoom?.id);
  const highlightedQuestions = roomMessages.filter((m) => m.isHighlighted);
  const questionQueue = roomMessages.filter((m) => m.isQuestion);

  // Connect to SSE stream for live chat updates
  useEffect(() => {
    if (!activeRoom) return;
    let es: EventSource | null = null;
    try {
      es = new EventSource(`/api/live/${activeRoom.id}/stream`);
      es.addEventListener('message', (ev) => {
        const incoming = JSON.parse(ev.data) as LiveMessage;
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
        );
      });
      es.addEventListener('highlight', (ev) => {
        const payload = JSON.parse(ev.data) as { messageId: string; isHighlighted: boolean };
        setMessages((prev) =>
          prev.map((m) =>
            m.id === payload.messageId ? { ...m, isHighlighted: payload.isHighlighted } : m,
          ),
        );
      });
    } catch {
      // Offline fallback keeps local state
    }
    return () => {
      es?.close();
    };
  }, [activeRoom?.id]);

  // Host camera/audio preview
  useEffect(() => {
    if (!hostPreviewOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      return;
    }
    let mounted = true;
    navigator.mediaDevices
      ?.getUserMedia({ video: activeRoom?.mode === 'Video', audio: true })
      .then((stream) => {
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        setHostPreviewOn(false);
        setErrorMsg('No se detectó cámara o permiso de micrófono; podés transmitir en modo sala de texto/audio.');
      });
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [hostPreviewOn, activeRoom?.mode]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeRoom) return;
    setErrorMsg(null);
    const localMsg: LiveMessage = {
      id: `lmsg_${Date.now()}`,
      roomId: activeRoom.id,
      authorName: userName,
      text: inputText.trim(),
      isQuestion,
      isHighlighted: false,
      createdAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, localMsg]);
    setInputText('');

    try {
      await fetch(`/api/live/${activeRoom.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: userName,
          text: localMsg.text,
          isQuestion,
        }),
      });
    } catch {
      // Kept in local state if offline
    }
  };

  const toggleHighlightQuestion = async (msgId: string) => {
    const target = messages.find((m) => m.id === msgId);
    if (!target) return;
    if (!target.isHighlighted && highlightedQuestions.length >= 30) {
      setErrorMsg('Ya destacaste el máximo de 30 preguntas favoritas en esta sala.');
      return;
    }
    setErrorMsg(null);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, isHighlighted: !m.isHighlighted } : m)),
    );
    try {
      await fetch(`/api/live/${activeRoom.id}/highlight`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId: msgId }),
      });
    } catch {
      // Synced locally
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
            Transmisiones y Club de Fans
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
            Salas En Vivo
          </h2>
        </div>
        <button
          onClick={() => setShowNewRoom(!showNewRoom)}
          className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Sala En Vivo</span>
        </button>
      </div>

      {showNewRoom && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTitle.trim()) return;
            const created: LiveRoom = {
              id: `room_${Date.now()}`,
              title: newTitle.trim(),
              hostName: userName,
              hostIsFounder: false,
              mode: newMode,
              privacy: newPrivacy,
              status: 'En Vivo',
              viewersCount: 1,
              topic: 'Conversación abierta con lectores y lectoras en tiempo real.',
            };
            onCreateRoom(created);
            setSelectedRoomId(created.id);
            setNewTitle('');
            setShowNewRoom(false);
          }}
          className="rounded-2xl border border-[#D4AF37]/40 bg-[#140F11] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Título de tu transmisión..."
            className="sm:col-span-2 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
            required
          />
          <select
            value={`${newMode}|${newPrivacy}`}
            onChange={(e) => {
              const [m, p] = e.target.value.split('|');
              setNewMode(m as 'Video' | 'Audio');
              setNewPrivacy(p as 'Pública' | 'Club de Fans');
            }}
            className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
          >
            <option value="Video|Pública">Video · Pública</option>
            <option value="Audio|Pública">Audio · Pública</option>
            <option value="Video|Club de Fans">Video · Club de Fans</option>
            <option value="Audio|Club de Fans">Audio · Club de Fans</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-[#5C1624] border border-[#D4AF37]/50 py-2 text-xs font-semibold text-[#F5EFE6]"
          >
            Iniciar Sala
          </button>
        </form>
      )}

      {/* Room Switcher */}
      {rooms.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#140F11] p-10 text-center space-y-3">
          <Radio className="w-8 h-8 text-[#D4AF37] mx-auto" />
          <p className="font-mono-tabular text-xs uppercase tracking-widest text-[#D4AF37]">
            0 salas activas
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
            Inaugurá el primer Vivo literario de Noctabooks
          </h3>
          <p className="text-xs leading-relaxed text-[#C9BFAF] max-w-lg mx-auto">
            Aún no hay transmisiones programadas. Invitamos a los primeros Escritores y Escritoras Fundadores a abrir una sala en vivo para conversar con sus lectores y lectoras y leer adelantos en directo.
          </p>
          <div>
            <button
              type="button"
              onClick={() => setShowNewRoom(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Sala En Vivo</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rooms.map((room) => {
            const active = activeRoom?.id === room.id;
            return (
              <button
                key={room.id}
                onClick={() => setSelectedRoomId(room.id)}
                className={`text-left rounded-2xl border p-4 transition-colors ${
                  active
                    ? 'border-[#D4AF37] bg-[#5C1624]/35'
                    : 'border-[#3B161E] bg-[#140F11] hover:border-[#D4AF37]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF37]">
                    {room.mode === 'Video' ? <Video className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {room.status} · {room.mode}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#C9BFAF]">
                    {room.privacy === 'Club de Fans' && <Lock className="w-3 h-3 text-[#D4AF37]" />}
                    {room.privacy}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">{room.title}</h3>
                <div className="flex items-center justify-between text-xs text-[#C9BFAF] mt-2">
                  <span className="inline-flex items-center gap-1">
                    {room.hostName}
                    {room.hostIsFounder && <Crown className="w-3 h-3 text-[#D4AF37]" />}
                  </span>
                  <span className="font-mono-tabular inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {room.viewersCount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {activeRoom && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Stage & Highlighted Questions (up to 30) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#5C1624] bg-[#140F11] overflow-hidden">
              <div className="aspect-video bg-gradient-to-br from-[#2B0C13] via-[#120A0D] to-[#0B090A] relative flex items-center justify-center p-6">
                {hostPreviewOn && activeRoom.mode === 'Video' ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <div className="text-center space-y-3 max-w-md">
                    <div className="mx-auto w-14 h-14 rounded-full border border-[#D4AF37]/60 bg-[#5C1624] flex items-center justify-center">
                      <Radio className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <h4 className="font-display text-2xl text-[#F5EFE6]">
                      {activeRoom.title}
                    </h4>
                    <p className="text-xs text-[#C9BFAF]">{activeRoom.topic}</p>
                    <button
                      onClick={() => setHostPreviewOn(!hostPreviewOn)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A]"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{hostPreviewOn ? 'Detener transmisión local' : 'Activar cámara / micrófono'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Highlighted Questions Carousel (up to 30) */}
              <div className="p-4 border-t border-[#3B161E] bg-[#0B090A]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Preguntas Destacadas en Pantalla
                  </span>
                  <span className="font-mono-tabular text-xs text-[#C9BFAF]">
                    {highlightedQuestions.length} / 30
                  </span>
                </div>
                {highlightedQuestions.length === 0 ? (
                  <p className="text-xs text-[#8D7D72]">
                    El autor o la autora puede destacar hasta 30 preguntas desde la cola para responderlas en directo.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {highlightedQuestions.map((q) => (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[#D4AF37]/40 bg-[#5C1624]/30 px-3.5 py-2.5 flex items-start justify-between gap-2"
                      >
                        <div>
                          <span className="text-[11px] font-semibold text-[#D4AF37]">
                            {q.authorName}
                          </span>
                          <p className="text-xs text-[#F5EFE6] mt-0.5">{q.text}</p>
                        </div>
                        <button
                          onClick={() => toggleHighlightQuestion(q.id)}
                          className="text-[11px] text-[#C9BFAF] hover:text-[#D4AF37] shrink-0"
                        >
                          Quitar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Real-time Chat & Questions Queue */}
          <div className="lg:col-span-5 rounded-2xl border border-[#3B161E] bg-[#140F11] flex flex-col h-[480px]">
            <div className="px-4 py-3 border-b border-[#3B161E] flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                Chat y Cola de Preguntas
              </span>
              <span className="font-mono-tabular text-xs text-[#C9BFAF]">
                {questionQueue.length} preguntas
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {roomMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-3 ${
                    msg.isQuestion
                      ? 'border-[#5C1624] bg-[#1B0C10]'
                      : 'border-[#251116] bg-[#0B090A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-[#D4AF37]">
                      {msg.authorName}
                      {msg.authorBadge && (
                        <span className="ml-1.5 text-[10px] text-[#C9BFAF]">
                          · {msg.authorBadge}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#8D7D72] font-mono-tabular">
                        {msg.createdAt}
                      </span>
                      {msg.isQuestion && (
                        <button
                          onClick={() => toggleHighlightQuestion(msg.id)}
                          title="Destacar pregunta (máx. 30)"
                          className={`p-1 rounded ${
                            msg.isHighlighted
                              ? 'text-[#D4AF37]'
                              : 'text-[#8D7D72] hover:text-[#D4AF37]'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${msg.isHighlighted ? 'fill-[#D4AF37]' : ''}`} />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#F5EFE6] leading-relaxed">{msg.text}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="p-3 border-t border-[#3B161E] bg-[#0B090A] space-y-2">
              <label className="flex items-center gap-2 text-xs text-[#C9BFAF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isQuestion}
                  onChange={(e) => setIsQuestion(e.target.checked)}
                  className="accent-[#D4AF37]"
                />
                <MessageCircleQuestion className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Enviar a la cola de preguntas para el/la autor/a</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Escribí en el chat en vivo..."
                  className="flex-1 rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#D4AF37] px-3.5 py-2 text-[#0B090A] hover:bg-[#E0BE4C]"
                  aria-label="Enviar mensaje"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
