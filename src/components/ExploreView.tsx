import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  Copy,
  Crown,
  Download,
  Eye,
  Feather,
  Flag,
  GitFork,
  Heart,
  Library,
  Lock,
  MessageSquareQuote,
  Moon,
  Search,
  Shuffle,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AwardCategory,
  BookReview,
  FounderAuthor,
  Novel,
  NovelCategory,
  ReadingBookmark,
  ReadingList,
  ReadingStreakState,
} from '../types';
import {
  getLocalCoverFallback,
  handleImgFallback,
  resolveSafeCoverUrl,
} from '../utils/fallbackImages';

const CATEGORIES: NovelCategory[] = [
  'Todas',
  'Romance',
  'Dark Romance',
  'Fantasía',
  'Misterio',
  'Paranormal',
  'Terror',
  '+18',
  'Poesía',
];

interface ExploreViewProps {
  novels: Novel[];
  founders: FounderAuthor[];
  awards: AwardCategory[];
  reviews: BookReview[];
  readingStreak: ReadingStreakState;
  bookmarks: Record<string, ReadingBookmark>;
  readingLists: ReadingList[];
  downloadedNovelIds: string[];
  isAuthenticated: boolean;
  canAccessCreatorPanel?: boolean;
  onOpenCreatorPanel?: () => void;
  onRequireAuth: () => void;
  onOpenReader: (novelId: string, chapterIndex?: number) => void;
  onOpenReviews: (novel: Novel) => void;
  onOpenSharedList: (list: ReadingList) => void;
  onToggleLikeReadingList: (listId: string) => void;
  onOpenCharacterStudio: (novelId: string) => void;
  onDownloadOffline: (novel: Novel) => void;
  onToggleFollowFounder: (founderId: string) => void;
  onVoteAward: (categoryId: string, nomineeId: string) => void;
  onReportProfile: (authorId: string, authorName: string) => void;
  onReportNovel: (novelId: string, novelTitle: string) => void;
  onApplyFounder: (pitch: string, sampleTitle: string) => void;
  onGoToWrite?: () => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  novels,
  founders,
  awards,
  reviews,
  readingStreak,
  bookmarks,
  readingLists,
  downloadedNovelIds,
  isAuthenticated,
  canAccessCreatorPanel = false,
  onOpenCreatorPanel,
  onRequireAuth,
  onOpenReader,
  onOpenReviews,
  onOpenSharedList,
  onToggleLikeReadingList,
  onOpenCharacterStudio,
  onDownloadOffline,
  onToggleFollowFounder,
  onVoteAward,
  onReportProfile,
  onReportNovel,
  onApplyFounder,
  onGoToWrite,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<NovelCategory>('Todas');
  const [awardPeriod, setAwardPeriod] = useState<'mensual' | 'anual'>('mensual');
  const [awardGenre, setAwardGenre] = useState<Exclude<NovelCategory, 'Todas'>>('Dark Romance');
  const [showFounderModal, setShowFounderModal] = useState(false);
  const [founderSample, setFounderSample] = useState('');
  const [founderPitch, setFounderPitch] = useState('');
  const [founderSubmitted, setFounderSubmitted] = useState(false);
  const [copiedListId, setCopiedListId] = useState<string | null>(null);
  const [guestPreviewNovel, setGuestPreviewNovel] = useState<Novel | null>(null);

  const visibleNovels = useMemo(
    () => novels.filter((n) => !n.copyrightHidden),
    [novels],
  );

  // Cita sorpresa a ciegas
  const blindQuotePool = useMemo(() => {
    const items: Array<{ novel: Novel; quote: string }> = [];
    for (const n of visibleNovels) {
      for (const ch of n.chapters) {
        for (const p of ch.paragraphs) {
          const clean = p.trim();
          if (clean.length >= 90 && clean !== '***' && clean !== '---') {
            items.push({ novel: n, quote: clean });
          }
        }
      }
    }
    return items;
  }, [visibleNovels]);

  const [blindIdx, setBlindIdx] = useState(() =>
    blindQuotePool.length > 0 ? Math.floor(Math.random() * blindQuotePool.length) : 0,
  );
  const [blindRevealed, setBlindRevealed] = useState(false);

  const activeBlindQuote =
    blindQuotePool.length > 0 ? blindQuotePool[blindIdx % blindQuotePool.length] : null;

  const handleNextBlindQuote = () => {
    if (blindQuotePool.length <= 1) return;
    setBlindRevealed(false);
    setBlindIdx((prev) => {
      let next = Math.floor(Math.random() * blindQuotePool.length);
      if (next === prev % blindQuotePool.length) {
        next = (prev + 1) % blindQuotePool.length;
      }
      return next;
    });
  };

  const handleSelectNovelToRead = (novel: Novel, chapterIdx?: number) => {
    if (!isAuthenticated) {
      setGuestPreviewNovel(novel);
      return;
    }
    onOpenReader(novel.id, chapterIdx ?? 0);
  };

  const filteredNovels = useMemo(() => {
    const list = visibleNovels.filter((n) => {
      const matchesCat =
        selectedCategory === 'Todas' ||
        (selectedCategory === '+18' ? n.isAdult : n.category === selectedCategory);
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.authorName.toLowerCase().includes(q) ||
        (n.coAuthorName?.toLowerCase().includes(q) ?? false) ||
        (n.tropes?.some((t) => t.toLowerCase().includes(q)) ?? false) ||
        n.synopsis.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
    return [...list].sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }, [visibleNovels, selectedCategory, search]);

  const visibleAwards = useMemo(() => {
    return awards.filter((a) => a.period === awardPeriod && a.genre === awardGenre);
  }, [awards, awardPeriod, awardGenre]);

  const handleFounderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!founderSample.trim() || !founderPitch.trim()) return;
    onApplyFounder(founderPitch.trim(), founderSample.trim());
    setFounderSubmitted(true);
    setTimeout(() => {
      setShowFounderModal(false);
      setFounderSubmitted(false);
      setFounderSample('');
      setFounderPitch('');
    }, 1400);
  };

  return (
    <div className="space-y-10 pb-8">
      {/* Portada Oficial de Noctabooks */}
      <section
        aria-label="Portada de Noctabooks"
        className="rounded-2xl border border-[#D4AF37]/35 bg-[#140F11] overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 bg-[#3F141E] flex items-center justify-center p-4 sm:p-6">
            <img
              src="/assets/aistudio/image_3abb7d15.png"
              alt="Portada oficial de Noctabooks: libro abierto con luna creciente y estrella dorada sobre fondo burdeos"
              referrerPolicy="no-referrer"
              className="w-full max-h-[300px] object-contain"
            />
          </div>
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center gap-4 bg-gradient-to-br from-[#1C0B10] via-[#140F11] to-[#0B090A]">
            <div className="space-y-2">
              <p className="text-xs tracking-widest uppercase text-[#D4AF37]">
                Editorial Nocturna · Lectura y Escritura +18
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6] leading-tight text-balance">
                Historias que cobran vida cuando cae la noche
              </h1>
              <p className="text-sm leading-relaxed text-[#C9BFAF] max-w-xl">
                Leé novelas sin conexión, escribí tus propios capítulos gratis y creá fichas visuales de personajes en un espacio cuidado para lectores y escritores.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated ? (
                <>
                  {onGoToWrite && (
                    <button
                      type="button"
                      onClick={onGoToWrite}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] transition-colors whitespace-nowrap min-h-[40px]"
                    >
                      <Feather className="w-4 h-4" />
                      <span>Escribir nueva historia</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('catalog-heading')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#0B090A] px-5 py-2.5 text-xs font-medium text-[#F5EFE6] hover:border-[#D4AF37] transition-colors whitespace-nowrap min-h-[40px]"
                  >
                    <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                    <span>Explorar catálogo</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] transition-colors whitespace-nowrap min-h-[40px]"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Iniciar sesión o crear cuenta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('catalog-heading')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#3B161E] bg-[#0B090A] px-5 py-2.5 text-xs font-medium text-[#C9BFAF] hover:border-[#D4AF37] hover:text-[#F5EFE6] transition-colors whitespace-nowrap min-h-[40px]"
                  >
                    <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                    <span>Explorar catálogo</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Racha de Lectura Nocturna sutil */}
      <div className="rounded-xl border border-[#3B161E] bg-[#140F11] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#E3D8CA]">
          <Moon className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>
            Llevás{' '}
            <strong className="text-[#D4AF37] font-mono-tabular">
              {readingStreak.consecutiveNights} noches seguidas
            </strong>{' '}
            leyendo en Noctabooks
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#C9BFAF]">
          <span className="text-[#D4AF37] font-semibold">
            {readingStreak.unlockedBadges[0] || 'Lector/a Nocturno/a'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {Math.floor(readingStreak.midnightMinutes / 60)} h {readingStreak.midnightMinutes % 60} min de madrugada
          </span>
          {canAccessCreatorPanel && onOpenCreatorPanel && (
            <button
              type="button"
              onClick={onOpenCreatorPanel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/70 bg-[#5C1624] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#701B2D] whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5 fill-[#D4AF37]/25" />
              <span>Panel de Creador/a · Editar app</span>
            </button>
          )}
        </div>
      </div>

      {/* Escritores y Escritoras Fundadores */}
      <section aria-labelledby="founders-heading">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
              Sello Editorial
            </p>
            <h2 id="founders-heading" className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
              Escritores y Escritoras Fundadores
            </h2>
          </div>
          <button
            onClick={() => {
              if (!isAuthenticated) {
                onRequireAuth();
                return;
              }
              setShowFounderModal(true);
            }}
            className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/60 bg-[#5C1624] px-4 py-2 text-xs font-semibold text-[#F5EFE6] hover:bg-[#721C2E] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Crown className="w-4 h-4 text-[#D4AF37]" />
            <span>Postularme como Autor/a Fundador/a</span>
          </button>
        </div>

        {founders.length === 0 ? (
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#140F11] p-7 text-center space-y-3">
            <Crown className="w-7 h-7 text-[#D4AF37] mx-auto" />
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Espacio reservado para nuestros primeros Escritores y Escritoras Fundadores
            </h3>
            <p className="text-xs leading-relaxed text-[#C9BFAF] max-w-xl mx-auto">
              Aún no hay autores ni autoras fundadores registrados en el lanzamiento oficial. Postulate para recibir la insignia dorada y estrenar tu historia en Noctabooks.
            </p>
            <div>
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    onRequireAuth();
                    return;
                  }
                  setShowFounderModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Postularme como Autor/a Fundador/a</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {founders.map((author) => (
              <article
                key={author.id}
                className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 flex flex-col justify-between transition-colors hover:border-[#D4AF37]/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                          {author.name}
                        </h3>
                        <span
                          title="Insignia Autor/a Fundador/a"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37]"
                        >
                          <Crown className="w-3.5 h-3.5 fill-[#D4AF37]/30" />
                          Autor/a Fundador/a
                        </span>
                      </div>
                      <p className="text-xs text-[#C9BFAF] mt-0.5">{author.specialty}</p>
                    </div>
                    <button
                      onClick={() => onReportProfile(author.id, author.name)}
                      className="p-2 text-[#8D7D72] hover:text-red-400 transition-colors"
                      title="Denunciar perfil"
                      aria-label={`Denunciar a ${author.name}`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A89A8E] mt-2 line-clamp-3">
                    {author.bio}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#251116] flex items-center justify-between gap-2">
                  <div className="text-xs text-[#C9BFAF] font-mono-tabular">
                    {author.followers.toLocaleString('es-ES')} seguidores/as · {author.novelsCount} obras
                  </div>
                  <button
                    onClick={() => onToggleFollowFounder(author.id)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                      author.isFollowing
                        ? 'border border-[#D4AF37]/50 bg-[#0B090A] text-[#D4AF37]'
                        : 'bg-[#D4AF37] text-[#0B090A] hover:bg-[#E0BE4C]'
                    }`}
                  >
                    {author.isFollowing ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Siguiendo</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Seguir</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Cita Sorpresa a Ciegas */}
      {activeBlindQuote && (
        <section
          aria-labelledby="blind-quote-heading"
          className="rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#1C0B10] via-[#140F11] to-[#0B090A] p-6 sm:p-7 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
                Descubrimiento a Ciegas
              </p>
              <h2 id="blind-quote-heading" className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
                Cita sorpresa sin portada ni spoiler
              </h2>
            </div>
            <button
              type="button"
              onClick={handleNextBlindQuote}
              className="flex items-center gap-1.5 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs font-medium text-[#C9BFAF] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Otra cita</span>
            </button>
          </div>

          <blockquote className="rounded-xl border border-[#5C1624] bg-[#0B090A]/80 p-5 font-editorial italic text-base sm:text-lg leading-relaxed text-[#F5EFE6]">
            «{activeBlindQuote.quote}»
          </blockquote>

          {!blindRevealed ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#A89A8E]">
                ¿Te atrapó esta voz? Descubrí a qué novela y autor o autora pertenece.
              </p>
              <button
                type="button"
                onClick={() => setBlindRevealed(true)}
                className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
              >
                <Eye className="w-4 h-4" />
                <span>Descubrir historia</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#140F11] p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={resolveSafeCoverUrl(
                    activeBlindQuote.novel.coverUrl,
                    activeBlindQuote.novel.title,
                    activeBlindQuote.novel.authorName,
                    activeBlindQuote.novel.category,
                  )}
                  alt={activeBlindQuote.novel.title}
                  referrerPolicy="no-referrer"
                  onError={(e) =>
                    handleImgFallback(
                      e,
                      getLocalCoverFallback(activeBlindQuote.novel.category),
                    )
                  }
                  className="w-12 h-16 rounded-lg object-cover border border-[#3B161E] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37]">
                    {activeBlindQuote.novel.category}
                  </p>
                  <p className="font-display text-xl font-semibold text-[#F5EFE6] truncate">
                    {activeBlindQuote.novel.title}
                  </p>
                  <p className="text-xs text-[#C9BFAF] truncate">
                    {activeBlindQuote.novel.authorName}
                    {activeBlindQuote.novel.coAuthorName
                      ? ` & ${activeBlindQuote.novel.coAuthorName}`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSelectNovelToRead(activeBlindQuote.novel, 0)}
                className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isAuthenticated ? 'Leer obra' : 'Ver sinopsis'}</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Buscador y Filtros */}
      <section aria-labelledby="catalog-heading" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h2 id="catalog-heading" className="font-display text-3xl font-semibold text-[#F5EFE6]">
            Explorar Novelas
          </h2>
          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar título, autor/a o trama..."
              className="w-full rounded-xl border border-[#3B161E] bg-[#140F11] pl-10 pr-4 py-2.5 text-sm text-[#F5EFE6] placeholder-[#7B6D64] focus:border-[#D4AF37] focus:outline-none min-h-[44px]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  active
                    ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                    : 'border border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]/50 hover:text-[#F5EFE6]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {visibleNovels.length === 0 ? (
          <div className="rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#1C0B10] via-[#140F11] to-[#0B090A] p-10 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#D4AF37] mx-auto" />
            <p className="font-mono-tabular text-xs uppercase tracking-widest text-[#D4AF37]">
              0 novelas en catálogo
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
              Inaugurá el catálogo oficial de Noctabooks
            </h3>
            <p className="text-xs leading-relaxed text-[#C9BFAF] max-w-xl mx-auto">
              Invitamos a los primeros Escritores y Escritoras Fundadores a publicar su historia y abrir las páginas de nuestra comunidad literaria nocturna.
            </p>
            {onGoToWrite && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) {
                      onRequireAuth();
                      return;
                    }
                    onGoToWrite();
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                >
                  <Feather className="w-4 h-4" />
                  <span>Publicar mi historia</span>
                </button>
              </div>
            )}
          </div>
        ) : filteredNovels.length === 0 ? (
          <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-10 text-center">
            <p className="text-sm text-[#C9BFAF]">
              No encontramos obras con ese criterio. Probá otra categoría o búsqueda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredNovels.map((novel) => {
              const isOffline = downloadedNovelIds.includes(novel.id);
              const novelReviews = reviews.filter((r) => r.novelId === novel.id);
              const topVibes = Array.from(
                new Set(novelReviews.flatMap((r) => r.vibes)),
              ).slice(0, 3);
              const savedMark = bookmarks[novel.id];

              return (
                <article
                  key={novel.id}
                  className="rounded-2xl border border-[#3B161E] bg-[#140F11] overflow-hidden flex flex-col sm:flex-row transition-colors hover:border-[#D4AF37]/40"
                >
                  <div className="sm:w-48 shrink-0 bg-[#1B0D12] relative aspect-[3/4] sm:aspect-auto">
                    <img
                      src={resolveSafeCoverUrl(
                        novel.coverUrl,
                        novel.title,
                        novel.authorName,
                        novel.category,
                      )}
                      alt={`Portada de ${novel.title}`}
                      referrerPolicy="no-referrer"
                      onError={(e) =>
                        handleImgFallback(
                          e,
                          getLocalCoverFallback(novel.category),
                        )
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#D4AF37] mb-1.5">
                        {novel.isFeatured && (
                          <>
                            <span className="font-semibold">Destacada</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{novel.category}</span>
                        {novel.isAdult && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>+18</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{novel.chapters.length} capítulos</span>
                      </div>

                      <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6] leading-tight">
                        {novel.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#C9BFAF]">
                        <span>
                          {novel.authorName}
                          {novel.coAuthorName ? ` & ${novel.coAuthorName}` : ''}
                        </span>
                        {novel.authorIsFounder && (
                          <span className="inline-flex items-center gap-1 text-[#D4AF37]">
                            <Crown className="w-3 h-3" />
                            Autor/a Fundador/a
                          </span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          ★ {novel.rating.toFixed(1).replace('.', ',')}
                        </span>
                      </div>

                      {(() => {
                        const mergedTropes = Array.from(
                          new Set([...(novel.tropes ?? []), ...topVibes]),
                        ).slice(0, 4);
                        return mergedTropes.length > 0 ? (
                          <p className="mt-2 text-[11px] font-medium text-[#D4AF37]">
                            Tropes y Vibras: {mergedTropes.join(' · ')}
                          </p>
                        ) : null;
                      })()}

                      {novel.triggerWarnings && novel.triggerWarnings.length > 0 && (
                        <p className="mt-1 text-[11px] text-amber-300/90">
                          <AlertTriangle className="w-3 h-3 inline mr-1 -mt-0.5" />
                          Advertencias: {novel.triggerWarnings.join(' · ')}
                        </p>
                      )}

                      <p className="mt-2.5 text-xs leading-relaxed text-[#A89A8E] line-clamp-3">
                        {novel.synopsis}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#251116]">
                      <button
                        onClick={() =>
                          handleSelectNovelToRead(novel, savedMark?.chapterIndex ?? 0)
                        }
                        className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          {!isAuthenticated
                            ? 'Ver sinopsis y leer'
                            : savedMark
                              ? `Continuar (Cap. ${savedMark.chapterIndex + 1})`
                              : 'Leer obra'}
                        </span>
                      </button>

                      <button
                        onClick={() => onOpenReviews(novel)}
                        className="flex items-center gap-1.5 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs font-medium text-[#F5EFE6] hover:border-[#D4AF37]/50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <MessageSquareQuote className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Reseñas y Vibras ({novelReviews.length})</span>
                      </button>

                      <button
                        onClick={() => onOpenCharacterStudio(novel.id)}
                        className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#5C1624] px-3 py-2 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <GitFork className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Personajes</span>
                      </button>

                      <button
                        onClick={() => onDownloadOffline(novel)}
                        className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                          isOffline
                            ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                            : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]/50'
                        }`}
                        title="Guardar novela completa en el dispositivo para leer sin internet"
                      >
                        {isOffline ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5 text-[#D4AF37]" />}
                        <span>{isOffline ? 'Offline listo' : 'Guardar offline'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onReportNovel(novel.id, novel.title)}
                        className="p-2 rounded-lg border border-[#3B161E] bg-[#0B090A] text-[#9C8D80] hover:text-red-400 hover:border-red-500/40 transition-colors min-h-[40px]"
                        title="Denunciar obra o infracción de copyright"
                        aria-label={`Denunciar ${novel.title}`}
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Estanterías Públicas Compartibles (TikTok / Instagram) */}
      {readingLists.some((l) => l.isPublic) && (
        <section aria-labelledby="shelves-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
                Estanterías Públicas · Listas Temáticas
              </p>
              <h2 id="shelves-heading" className="font-display text-3xl font-semibold text-[#F5EFE6]">
                Listas de lectura de la comunidad
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {readingLists
              .filter((l) => l.isPublic)
              .map((list) => {
                const listNovels = visibleNovels.filter((n) => list.novelIds.includes(n.id));
                const shareUrl = `${window.location.origin}/?lista=${encodeURIComponent(list.shareSlug)}`;
                return (
                  <article
                    key={list.id}
                    className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 flex flex-col justify-between gap-4 hover:border-[#D4AF37]/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#D4AF37] mb-1.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Library className="w-3.5 h-3.5" />
                          <span>Por {list.curatorName}</span>
                        </span>
                        <span className="font-mono-tabular text-[#C9BFAF]">
                          {listNovels.length} obras
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                        {list.title}
                      </h3>
                      <p className="text-xs text-[#A89A8E] mt-1.5 line-clamp-2 leading-relaxed">
                        {list.description}
                      </p>
                      {listNovels.length > 0 && (
                        <div className="flex items-center gap-2 mt-3">
                          {listNovels.slice(0, 3).map((n) => (
                            <img
                              key={n.id}
                              src={resolveSafeCoverUrl(n.coverUrl, n.title, n.authorName, n.category)}
                              alt={n.title}
                              referrerPolicy="no-referrer"
                              onError={(e) =>
                                handleImgFallback(
                                  e,
                                  getLocalCoverFallback(n.category),
                                )
                              }
                              className="w-9 h-12 rounded object-cover border border-[#3B161E]"
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#251116] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenSharedList(list)}
                          className="rounded-lg bg-[#5C1624] border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D]"
                        >
                          Ver lista
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(shareUrl);
                            } catch {
                              // ignore clipboard fallback
                            }
                            setCopiedListId(list.id);
                            setTimeout(() => setCopiedListId(null), 1800);
                          }}
                          className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                        >
                          {copiedListId === list.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedListId === list.id ? 'Copiado' : 'TikTok / IG'}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleLikeReadingList(list.id)}
                        className={`flex items-center gap-1 text-xs ${
                          list.likedByMe ? 'text-[#D4AF37]' : 'text-[#9C8D80] hover:text-[#D4AF37]'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${list.likedByMe ? 'fill-[#D4AF37]' : ''}`} />
                        <span className="font-mono-tabular">{list.likesCount}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      )}

      {/* Premios Noctabooks Mensuales y Anuales */}
      <section aria-labelledby="awards-heading" className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-3 mb-1.5">
              <Award className="w-6 h-6 text-[#D4AF37]" />
              <p className="text-xs tracking-widest uppercase text-[#D4AF37]">
                {awardPeriod === 'mensual'
                  ? 'Edición Mensual · Renovable cada mes'
                  : 'Edición Anual 2026'}
              </p>
            </div>
            <h2 id="awards-heading" className="font-display text-3xl font-semibold text-[#F5EFE6]">
              Premios Noctabooks
            </h2>
          </div>

          {/* Period Switcher: Mensuales / Anuales */}
          <div className="inline-flex rounded-xl border border-[#3B161E] bg-[#0B090A] p-1">
            <button
              type="button"
              onClick={() => setAwardPeriod('mensual')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                awardPeriod === 'mensual'
                  ? 'bg-[#D4AF37] text-[#0B090A]'
                  : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
              }`}
            >
              Premios Mensuales
            </button>
            <button
              type="button"
              onClick={() => setAwardPeriod('anual')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                awardPeriod === 'anual'
                  ? 'bg-[#D4AF37] text-[#0B090A]'
                  : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
              }`}
            >
              Premios Anuales
            </button>
          </div>
        </div>

        <p className="text-xs text-[#C9BFAF] mb-4 max-w-2xl">
          Votá por las mejores novelas, escritores y escritoras dentro de cada género literario por separado, tanto en la terna mensual renovable como en la gala anual.
        </p>

        {/* Tarjeta informativa oficial de Premios Noctabooks */}
        <div className="rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#1C0B10] via-[#140F11] to-[#0B090A] p-5 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#5C1624] bg-[#0B090A]/80 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-semibold uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>Premios Mensuales (por género)</span>
            </div>
            <p className="text-xs leading-relaxed text-[#E3D8CA]">
              La novela ganadora recibe el sello dorado <strong className="text-[#D4AF37]">«Ganadora del Mes»</strong> y lugar destacado en el Inicio durante todo el mes siguiente, y su autor o autora gana <strong className="text-[#F5EFE6]">1 mes de Noctabooks Plus gratis</strong> más difusión en nuestras redes.
            </p>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/40 bg-[#0B090A]/80 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-semibold uppercase tracking-wider">
              <Crown className="w-4 h-4" />
              <span>Premios Anuales (Diciembre)</span>
            </div>
            <p className="text-xs leading-relaxed text-[#E3D8CA]">
              Insignia dorada permanente <strong className="text-[#D4AF37]">«Premio Anual Noctabooks»</strong>, <strong className="text-[#F5EFE6]">1 año de Noctabooks Plus gratis</strong>, lugar histórico en el Salón de la Fama y un <strong className="text-[#F5EFE6]">Vivo exclusivo</strong> presentando su obra.
            </p>
          </div>
        </div>

        {/* Genre Selector for Awards */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 no-scrollbar">
          {(CATEGORIES.filter((c) => c !== 'Todas') as Array<Exclude<NovelCategory, 'Todas'>>).map(
            (genre) => {
              const active = awardGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setAwardGenre(genre)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                    active
                      ? 'bg-[#5C1624] border border-[#D4AF37] text-[#F5EFE6]'
                      : 'border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]/40'
                  }`}
                >
                  {genre}
                </button>
              );
            },
          )}
        </div>

        {visibleAwards.length === 0 ? (
          <div className="rounded-2xl border border-[#3B161E] bg-[#0B090A] p-8 text-center space-y-3">
            <Award className="w-7 h-7 text-[#D4AF37] mx-auto" />
            <p className="font-mono-tabular text-xs uppercase tracking-widest text-[#D4AF37]">
              0 votos · 0 obras nominadas en {awardGenre} ({awardPeriod})
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Las ternas oficiales aguardan a los primeros Escritores y Escritoras Fundadores
            </h3>
            <p className="text-xs leading-relaxed text-[#C9BFAF] max-w-xl mx-auto">
              Cuando los primeros escritores y escritoras publiquen sus historias en Noctabooks, se abrirán aquí las votaciones oficiales de {awardGenre} partiendo desde 0 votos.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleAwards.map((cat) => {
              const totalVotes = cat.nominees.reduce((acc, n) => acc + n.votes, 0);
              return (
                <div key={cat.id} className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                      {cat.title}
                    </h3>
                    <span className="text-[11px] uppercase tracking-wider text-[#D4AF37]">
                      {cat.awardType === 'novela' ? 'Obra' : 'Autor/a'}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {cat.nominees.map((nom) => {
                      const isVoted = cat.votedNomineeId === nom.id;
                      const pct = totalVotes > 0 ? Math.round((nom.votes / totalVotes) * 100) : 0;
                      return (
                        <button
                          key={nom.id}
                          onClick={() => onVoteAward(cat.id, nom.id)}
                          className={`w-full text-left rounded-xl border p-3 transition-colors relative overflow-hidden ${
                            isVoted
                              ? 'border-[#D4AF37] bg-[#5C1624]/35'
                              : 'border-[#251116] bg-[#140F11] hover:border-[#D4AF37]/40'
                          }`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-[#5C1624]/35 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#F5EFE6] truncate">
                                {nom.novelTitle}
                              </p>
                              <p className="text-xs text-[#C9BFAF] truncate">{nom.authorName}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-mono-tabular text-xs font-semibold text-[#D4AF37]">
                                {pct}%
                              </span>
                              <p className="font-mono-tabular text-[11px] text-[#9C8D80]">
                                {nom.votes.toLocaleString('es-ES')} votos
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Postularme como Autor/a Fundador/a */}
      {showFounderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/30 bg-[#140F11] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-[#D4AF37]">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  Postulación a Escritor/a Fundador/a
                </h3>
              </div>
              <button
                onClick={() => setShowFounderModal(false)}
                className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {founderSubmitted ? (
              <div className="py-8 text-center">
                <p className="font-display text-2xl text-[#D4AF37] mb-2">
                  Postulación recibida
                </p>
                <p className="text-xs text-[#C9BFAF]">
                  El consejo editorial evaluará tu manuscrito y recibirás aviso en tu centro de notificaciones.
                </p>
              </div>
            ) : (
              <form onSubmit={handleFounderSubmit} className="space-y-4">
                <p className="text-xs leading-relaxed text-[#C9BFAF]">
                  Los Escritores y Escritoras Fundadores reciben la insignia dorada junto a su nombre, visibilidad destacada en Inicio y salas prioritarias en Vivo.
                </p>
                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Título de tu obra principal
                  </label>
                  <input
                    type="text"
                    value={founderSample}
                    onChange={(e) => setFounderSample(e.target.value)}
                    placeholder="Ej. Sombras de Cristal"
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Propuesta literaria y compromiso con la comunidad
                  </label>
                  <textarea
                    rows={4}
                    value={founderPitch}
                    onChange={(e) => setFounderPitch(e.target.value)}
                    placeholder="Contanos sobre tu voz narrativa, ritmo de publicación y géneros..."
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] p-3 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowFounderModal(false)}
                    className="rounded-lg border border-[#3B161E] px-4 py-2 text-xs text-[#C9BFAF]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                  >
                    Enviar postulación
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal Vista Previa para Visitantes sin Cuenta (Solo Portada y Sinopsis) */}
      {guestPreviewNovel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/45 bg-[#140F11] overflow-hidden shadow-2xl my-auto">
            <div className="flex flex-col sm:flex-row">
              <div className="sm:w-44 aspect-[3/4] sm:aspect-auto shrink-0 bg-[#1B0D12]">
                <img
                  src={resolveSafeCoverUrl(
                    guestPreviewNovel.coverUrl,
                    guestPreviewNovel.title,
                    guestPreviewNovel.authorName,
                    guestPreviewNovel.category,
                  )}
                  alt={`Portada de ${guestPreviewNovel.title}`}
                  referrerPolicy="no-referrer"
                  onError={(e) =>
                    handleImgFallback(
                      e,
                      getLocalCoverFallback(guestPreviewNovel.category),
                    )
                  }
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-semibold">
                      {guestPreviewNovel.category}
                      {guestPreviewNovel.isAdult ? ' · +18' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGuestPreviewNovel(null)}
                      className="p-1 text-[#C9BFAF] hover:text-[#F5EFE6]"
                      aria-label="Cerrar vista previa"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6] mt-1">
                    {guestPreviewNovel.title}
                  </h3>
                  <p className="text-xs text-[#C9BFAF] mt-1">
                    {guestPreviewNovel.authorName}
                    {guestPreviewNovel.coAuthorName ? ` & ${guestPreviewNovel.coAuthorName}` : ''}
                  </p>
                  <p className="text-xs leading-relaxed text-[#E3D8CA] mt-4">
                    {guestPreviewNovel.synopsis}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#251116] space-y-2.5">
                  <p className="text-[11px] text-[#A89A8E] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>
                      Para abrir capítulos completos y proteger los derechos de autor, verificá ser +18 con tu cuenta.
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGuestPreviewNovel(null);
                      onRequireAuth();
                    }}
                    className="w-full rounded-xl bg-[#D4AF37] px-4 py-3 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                  >
                    Iniciá sesión o creá tu cuenta gratis para leer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
