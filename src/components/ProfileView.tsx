import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  Crown,
  Gift,
  GitFork,
  KeyRound,
  LogOut,
  MessageSquare,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { generateReferralCode } from '../data/seedData';
import type {
  FanClubPost,
  Novel,
  ReadingStreakState,
  ScheduledRelease,
  UserAccount,
} from '../types';

interface ProfileViewProps {
  user: UserAccount;
  canAccessCreatorPanel: boolean;
  readingStreak: ReadingStreakState;
  publishedNovels: Novel[];
  schedule: ScheduledRelease[];
  fanClubPosts: FanClubPost[];
  onUpdateUser: (updated: UserAccount) => void;
  onOpenReader: (novelId: string) => void;
  onOpenCharacterStudio: (novelId: string) => void;
  onAddFanClubPost: (post: FanClubPost) => void;
  onVoteFanClubPoll: (postId: string, optionId: string) => void;
  onOpenCreatorPanel: () => void;
  onRedeemFounderCode: (code: string) => { ok: boolean; message: string };
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  canAccessCreatorPanel,
  readingStreak,
  publishedNovels,
  schedule,
  fanClubPosts,
  onUpdateUser,
  onOpenReader,
  onOpenCharacterStudio,
  onAddFanClubPost,
  onVoteFanClubPoll,
  onOpenCreatorPanel,
  onRedeemFounderCode,
  onLogout,
}) => {
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(user.bio);

  useEffect(() => {
    setBioDraft(user.bio);
  }, [user.bio]);
  const [founderCodeInput, setFounderCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostBody, setNewPostBody] = useState('');
  const [newPostType, setNewPostType] = useState<FanClubPost['type']>('debate');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);

  const myNovels = publishedNovels;
  const userReferralCode = user.referralCode || generateReferralCode(user.name);
  const referredEmails = Array.from(new Set(user.referredEmails ?? []));
  const referredCount = referredEmails.length;
  const referralProgressPct = Math.min(100, Math.round((Math.min(3, referredCount) / 3) * 100));
  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${encodeURIComponent(userReferralCode)}`
      : `/?ref=${encodeURIComponent(userReferralCode)}`;

  const copyTextSafe = async (text: string, which: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard fallback
    }
    if (which === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedInviteLink(true);
      setTimeout(() => setCopiedInviteLink(false), 1800);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Author Header */}
      <section className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
                {user.name}
              </h2>
              {user.isCreator && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37] bg-[#5C1624] px-3 py-1 text-xs font-semibold text-[#D4AF37]">
                  <ShieldCheck className="w-3.5 h-3.5 fill-[#D4AF37]/20" />
                  Creador/a de Noctabooks
                </span>
              )}
              {user.isFounder && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/70 bg-[#5C1624] px-2.5 py-1 text-xs font-semibold text-[#D4AF37]">
                  <Crown className="w-3.5 h-3.5 fill-[#D4AF37]/30" />
                  Autor/a Fundador/a
                </span>
              )}
              {user.hasPlus && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37] bg-[#D4AF37]/15 px-2.5 py-1 text-xs font-semibold text-[#D4AF37]">
                  <Sparkles className="w-3.5 h-3.5 fill-[#D4AF37]/30" />
                  Noctabooks Plus
                </span>
              )}
            </div>
            <p className="text-xs text-[#C9BFAF] font-mono-tabular">
              {user.role} · Privacidad activa (correo oculto)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            {(canAccessCreatorPanel || user.isCreator) && (
              <button
                onClick={onOpenCreatorPanel}
                className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Panel de Creador/a</span>
              </button>
            )}
            <button
              onClick={() => {
                if (editingBio) {
                  onUpdateUser({ ...user, bio: bioDraft });
                }
                setEditingBio(!editingBio);
              }}
              className="rounded-lg border border-[#D4AF37]/50 bg-[#0B090A] px-4 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#5C1624]"
            >
              {editingBio ? 'Guardar bio' : 'Editar bio'}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2 text-xs font-medium text-[#C9BFAF] hover:border-red-400/50 hover:text-red-300"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>

        <div className="mt-4">
          {editingBio ? (
            <textarea
              rows={3}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              className="w-full rounded-xl border border-[#3B161E] bg-[#0B090A] p-3 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          ) : (
            <p className="text-sm leading-relaxed text-[#E3D8CA] max-w-3xl">{user.bio}</p>
          )}
        </div>
      </section>

      {(canAccessCreatorPanel || user.isCreator) && (
        <section className="rounded-2xl border border-[#D4AF37]/60 bg-gradient-to-r from-[#2B0C14] via-[#1B0B10] to-[#140F11] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37] bg-[#5C1624] shrink-0">
              <Crown className="w-5 h-5 text-[#D4AF37] fill-[#D4AF37]/30" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">
                Acceso de Creador/a Habilitado
              </p>
              <p className="text-sm text-[#F5EFE6] font-medium mt-0.5">
                Editá las Leyes de Noctabooks, códigos de fundadores, obras destacadas, moderación y avisos globales.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenCreatorPanel}
            className="flex items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] shadow-md"
          >
            <Crown className="w-4 h-4" />
            <span>Abrir Panel de Edición</span>
          </button>
        </section>
      )}

      {/* Racha de Lectura Nocturna e Insignias de Madrugada */}
      <section className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#5C1624] shrink-0">
            <Moon className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-[#D4AF37] mb-0.5">
              Racha de Lectura Nocturna
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Llevás {readingStreak.consecutiveNights} noches seguidas leyendo en Noctabooks
            </h3>
            <p className="text-xs text-[#C9BFAF] mt-1 font-mono-tabular">
              {Math.floor(readingStreak.midnightMinutes / 60)} h {readingStreak.midnightMinutes % 60} min de madrugada · {Math.floor(readingStreak.totalReadingMinutes / 60)} h {readingStreak.totalReadingMinutes % 60} min totales
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {readingStreak.unlockedBadges.map((badge) => (
            <span
              key={badge}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#0B090A] px-3 py-1.5 font-semibold text-[#D4AF37]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {badge}
            </span>
          ))}
        </div>
      </section>

      {/* Programa de Referidos: Invitá 3 amigas y ganá Noctabooks Plus Gratis */}
      <section
        id="referidos-plus"
        className="rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#1B0B10] via-[#140F11] to-[#0B090A] p-6 sm:p-7 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/60 bg-[#5C1624] shrink-0">
              <Gift className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">
                Programa de Invitación
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
                Invitá a 3 amigos o amigas y ganá Noctabooks Plus Gratis
              </h3>
              <p className="text-xs text-[#E3D8CA] mt-1 max-w-2xl leading-relaxed">
                Invitá a 3 personas que se creen cuenta con tu código y desbloqueá <strong>Noctabooks Plus GRATIS</strong> (incluye Modo Audiolibro con selector de acento, temas visuales y acceso anticipado).
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="font-mono-tabular text-2xl font-bold text-[#D4AF37]">
              {Math.min(3, referredCount)}/3
            </span>
            <p className="text-[11px] text-[#C9BFAF]">
              {user.hasPlus ? 'Plus desbloqueado' : `Faltan ${Math.max(0, 3 - referredCount)} persona(s)`}
            </p>
          </div>
        </div>

        {/* Barra de progreso visual 0/3 -> 3/3 */}
        <div className="space-y-2">
          <div className="h-2.5 w-full rounded-full bg-[#241015] border border-[#3B161E] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8E2438] via-[#D4AF37] to-[#F3D778] transition-all duration-500"
              style={{ width: `${referralProgressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#C9BFAF]">
            <span>Progreso de invitación</span>
            <span className="font-mono-tabular text-[#D4AF37]">
              {referredCount} cuenta(s) distinta(s) verificada(s)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#9C8D80]">Tu código único</p>
              <p className="font-mono-tabular text-base font-bold text-[#D4AF37] truncate">
                {userReferralCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyTextSafe(userReferralCode, 'code')}
              className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] shrink-0"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copiado' : 'Copiar código'}</span>
            </button>
          </div>

          <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#9C8D80]">Enlace directo de invitación</p>
              <p className="font-mono-tabular text-xs text-[#E3D8CA] truncate">
                {referralLink}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyTextSafe(referralLink, 'link')}
              className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3 py-2 text-xs font-semibold text-[#F5EFE6] hover:bg-[#701B2D] shrink-0"
            >
              {copiedInviteLink ? <Check className="w-3.5 h-3.5 text-[#D4AF37]" /> : <Users className="w-3.5 h-3.5 text-[#D4AF37]" />}
              <span>{copiedInviteLink ? 'Enlace copiado' : 'Copiar link'}</span>
            </button>
          </div>
        </div>

        {referredCount > 0 && (
          <div className="text-[11px] text-[#C9BFAF] pt-1">
            Personas verificadas con tu código:{' '}
            <span className="text-[#D4AF37] font-mono-tabular font-semibold">
              {referredCount} cuenta(s) distinta(s) (correos protegidos por privacidad)
            </span>
          </div>
        )}
      </section>

      {/* Canjear Código de Fundadores */}
      <div>
        <section className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <KeyRound className="w-5 h-5" />
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Canjear Código de Autor/a Fundador/a
            </h3>
          </div>
          <p className="text-xs text-[#C9BFAF]">
            Si el/la Creador/a de Noctabooks te envió un código (ej. <span className="font-mono-tabular text-[#D4AF37]">NOCTA-FUND-XXXX</span>), ingresalo aquí para activar automáticamente tu insignia dorada y aparecer en Inicio.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!founderCodeInput.trim()) return;
              const result = onRedeemFounderCode(founderCodeInput.trim().toUpperCase());
              setCodeFeedback(result);
              if (result.ok) setFounderCodeInput('');
            }}
            className="flex flex-col sm:flex-row gap-2 pt-1"
          >
            <input
              type="text"
              value={founderCodeInput}
              onChange={(e) => setFounderCodeInput(e.target.value)}
              placeholder="NOCTA-FUND-XXXX"
              className="flex-1 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2 text-xs text-[#F5EFE6] font-mono-tabular uppercase"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] whitespace-nowrap"
            >
              Activar insignia
            </button>
          </form>
          {codeFeedback && (
            <p className={`text-xs ${codeFeedback.ok ? 'text-emerald-300' : 'text-red-300'}`}>
              {codeFeedback.message}
            </p>
          )}
        </section>
      </div>

      {/* Novelas publicadas & Cronograma de Publicación */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-4">
          <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
            Novelas Publicadas y Estudio
          </h3>
          <div className="space-y-3">
            {myNovels.map((novel) => (
              <div
                key={novel.id}
                className="rounded-xl border border-[#2B141A] bg-[#0B090A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                    {novel.title}
                  </h4>
                  <p className="text-xs text-[#C9BFAF]">
                    {novel.category} · {novel.chapters.length} capítulos · {novel.characters.length} personajes
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => onOpenReader(novel.id)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#0B090A]"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Leer</span>
                  </button>
                  <button
                    onClick={() => onOpenCharacterStudio(novel.id)}
                    className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#5C1624] px-3 py-1.5 text-xs font-medium text-[#F5EFE6]"
                  >
                    <GitFork className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Árbol</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <CalendarClock className="w-5 h-5" />
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Cronograma de Publicación
            </h3>
          </div>
          <div className="space-y-3">
            {schedule.map((item) => (
              <div key={item.id} className="rounded-xl border border-[#2B141A] bg-[#0B090A] p-3.5">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-[#D4AF37]">{item.novelTitle}</span>
                  <span className="font-mono-tabular text-[#C9BFAF]">{item.scheduledFor}</span>
                </div>
                <p className="text-xs text-[#F5EFE6]">{item.chapterTitle}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Club de Fans y Club de Lectura */}
      <section className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-6 space-y-5">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
            Comunidad Privada
          </p>
          <h3 className="font-display text-3xl font-semibold text-[#F5EFE6]">
            Club de Fans y Club de Lectura
          </h3>
          <p className="text-xs text-[#C9BFAF] mt-1">
            Muro de debates, encuestas exclusivas y adelantos de capítulos.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPostTitle.trim() || !newPostBody.trim()) return;
            onAddFanClubPost({
              id: `fc_${Date.now()}`,
              type: newPostType,
              authorName: user.name,
              title: newPostTitle.trim(),
              body: newPostBody.trim(),
              createdAt: 'Ahora mismo',
              repliesCount: 0,
            });
            setNewPostTitle('');
            setNewPostBody('');
          }}
          className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <select
            value={newPostType}
            onChange={(e) => setNewPostType(e.target.value as FanClubPost['type'])}
            className="rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-xs text-[#F5EFE6]"
          >
            <option value="debate">Debate</option>
            <option value="adelanto">Adelanto</option>
          </select>
          <input
            type="text"
            value={newPostTitle}
            onChange={(e) => setNewPostTitle(e.target.value)}
            placeholder="Título del tema o adelanto"
            className="rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-xs text-[#F5EFE6]"
          />
          <input
            type="text"
            value={newPostBody}
            onChange={(e) => setNewPostBody(e.target.value)}
            placeholder="Escribí tu mensaje para el club..."
            className="rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-xs text-[#F5EFE6]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A]"
          >
            Publicar en el Club
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {fanClubPosts.map((post) => (
            <article key={post.id} className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#D4AF37]">
                <span className="capitalize">{post.type}</span>
                <span className="text-[#9C8D80]">{post.createdAt}</span>
              </div>
              <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">{post.title}</h4>
              <p className="text-xs leading-relaxed text-[#C9BFAF]">{post.body}</p>

              {post.pollOptions && (
                <div className="space-y-2 pt-1">
                  {post.pollOptions.map((opt) => {
                    const total = post.pollOptions!.reduce((s, o) => s + o.votes, 0);
                    const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                    const voted = post.votedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => onVoteFanClubPoll(post.id, opt.id)}
                        className={`w-full text-left rounded-lg border px-3 py-2 text-xs flex justify-between ${
                          voted ? 'border-[#D4AF37] bg-[#5C1624]/40' : 'border-[#251116]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="font-mono-tabular text-[#D4AF37]">{pct}%</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#251116] text-[11px] text-[#9C8D80]">
                <span>{post.authorName}</span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="w-3 h-3 text-[#D4AF37]" />
                  {post.repliesCount}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Noctabooks Plus */}
      <section className="rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#1B0B10] via-[#140F11] to-[#0B090A] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#D4AF37] text-xs uppercase tracking-widest mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Estética Opcional</span>
            </div>
            <h3 className="font-display text-3xl font-semibold text-[#F5EFE6]">
              Noctabooks Plus
            </h3>
            <p className="text-xs text-[#E3D8CA] mt-1 max-w-2xl">
              La lectura sin internet, los árboles genealógicos, los retratos de personajes y todas las herramientas de escritura son y serán <strong>100 % GRATIS</strong> para todos los usuarios y usuarias. Noctabooks Plus ofrece temas visuales opcionales y acceso anticipado a colecciones de archivo.
            </p>
          </div>

          {user.hasPlus ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37] bg-[#5C1624]/60 px-5 py-2.5 text-xs font-semibold text-[#D4AF37]">
              <Check className="w-4 h-4" />
              <span>Noctabooks Plus Activo</span>
            </div>
          ) : (
            <button
              onClick={() => onUpdateUser({ ...user, plusWaitlistJoined: true })}
              className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold transition-colors ${
                user.plusWaitlistJoined
                  ? 'border border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                  : 'bg-[#D4AF37] text-[#0B090A] hover:bg-[#E0BE4C]'
              }`}
            >
              {user.plusWaitlistJoined ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              <span>
                {user.plusWaitlistJoined ? 'En lista de espera' : 'Unirme a la lista de espera'}
              </span>
            </button>
          )}
        </div>

        <div className="rounded-xl border border-[#3B161E] bg-[#0B090A]/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#E3D8CA]">
              <span className="text-[#D4AF37] font-semibold">Recompensa por invitación:</span>{' '}
              Invitá a 3 personas que se creen cuenta con tu código{' '}
              <span className="font-mono-tabular text-[#D4AF37] font-semibold">{userReferralCode}</span>{' '}
              y desbloqueá <strong>Noctabooks Plus GRATIS</strong>.
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono-tabular text-sm font-bold text-[#D4AF37]">
                {Math.min(3, referredCount)}/3
              </span>
              <button
                type="button"
                onClick={() => copyTextSafe(userReferralCode, 'code')}
                className="rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3 py-1.5 text-xs font-semibold text-[#F5EFE6] hover:bg-[#701B2D]"
              >
                {copiedCode ? 'Código copiado' : 'Copiar mi código'}
              </button>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-[#241015] border border-[#3B161E] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8E2438] via-[#D4AF37] to-[#F3D778] transition-all duration-500"
              style={{ width: `${referralProgressPct}%` }}
            />
          </div>

          {user.hasPlus && referredCount >= 3 && (
            <p className="text-xs text-[#D4AF37] font-medium">
              ¡Felicitaciones! Ya desbloqueaste Noctabooks Plus gratis y tenés tu insignia dorada activa.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {[
            { id: 'obsidiana', name: 'Obsidiana Imperial', desc: 'Negro cálido profundo y oro antiguo' },
            { id: 'burdeos', name: 'Terciopelo Burdeos', desc: 'Acentos de vino tinto oscuro' },
            { id: 'pergamino', name: 'Pergamino Nocturno', desc: 'Calidez editorial de archivo' },
          ].map((theme) => {
            const active = (user.themePreference ?? 'obsidiana') === theme.id;
            return (
              <button
                key={theme.id}
                onClick={() =>
                  onUpdateUser({
                    ...user,
                    themePreference: theme.id as UserAccount['themePreference'],
                  })
                }
                className={`text-left rounded-xl border p-4 transition-colors ${
                  active
                    ? 'border-[#D4AF37] bg-[#5C1624]/40'
                    : 'border-[#3B161E] bg-[#0B090A]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-[#F5EFE6]">{theme.name}</span>
                  <Palette className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <p className="text-xs text-[#C9BFAF]">{theme.desc}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
