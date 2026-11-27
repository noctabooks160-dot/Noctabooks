import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  FileUp,
  Globe,
  Heart,
  LayoutGrid,
  Library,
  Lock,
  Plus,
  Search,
  Share2,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import type { LibraryEntry, LibraryStatus, Novel, ReadingList } from '../types';
import {
  getLocalCoverFallback,
  handleImgFallback,
  resolveSafeCoverUrl,
} from '../utils/fallbackImages';
import { parseManuscriptFile } from '../utils/fileParser';

interface LibraryViewProps {
  entries: LibraryEntry[];
  novels: Novel[];
  readingLists: ReadingList[];
  currentUserName: string;
  onAddEntry: (entry: LibraryEntry) => void;
  onUpdateEntry: (entry: LibraryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onOpenEntryInReader: (entry: LibraryEntry) => void;
  onCreateReadingList: (list: Omit<ReadingList, 'id' | 'shareSlug' | 'likesCount' | 'createdAt'>) => void;
  onDeleteReadingList: (listId: string) => void;
  onToggleListPublic: (listId: string) => void;
  onOpenSharedList: (list: ReadingList) => void;
  onToggleLikeReadingList: (listId: string) => void;
}

const STATUS_OPTIONS: LibraryStatus[] = ['Terminado', 'Leyendo', 'Pendiente', 'Abandonado'];
const AUTHOR_COLORS = ['#D4AF37', '#C084FC', '#6EE7B7', '#F9A8D4', '#7DD3FC'];

export const LibraryView: React.FC<LibraryViewProps> = ({
  entries,
  novels,
  readingLists,
  currentUserName,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onOpenEntryInReader,
  onCreateReadingList,
  onDeleteReadingList,
  onToggleListPublic,
  onOpenSharedList,
  onToggleLikeReadingList,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'gallery' | 'lists'>('table');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [addMode, setAddMode] = useState<'file' | 'isbn' | 'manual'>('file');
  const [selectedDetail, setSelectedDetail] = useState<LibraryEntry | null>(null);
  const [copiedListId, setCopiedListId] = useState<string | null>(null);

  // Reading list form states (100% privada por defecto)
  const [listTitle, setListTitle] = useState('');
  const [listDesc, setListDesc] = useState('');
  const [listNovelIds, setListNovelIds] = useState<string[]>([]);
  const [listIsPublic, setListIsPublic] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [status, setStatus] = useState<LibraryStatus>('Pendiente');
  const [rating, setRating] = useState(4.5);
  const [seriesLabel, setSeriesLabel] = useState('Autoconclusivo');
  const [isbnInput, setIsbnInput] = useState('');
  const [isbnLoading, setIsbnLoading] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [uploadCopyrightConfirmed, setUploadCopyrightConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter(
      (e) =>
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.author.toLowerCase().includes(q) ||
        e.seriesLabel.toLowerCase().includes(q),
    );
  }, [entries, search]);

  // Resumen Anual de Lectura
  const summary = useMemo(() => {
    const currentYear = String(new Date().getFullYear());
    const finished = entries.filter((e) => e.status === 'Terminado');
    const reading = entries.filter((e) => e.status === 'Leyendo');
    const avgRating =
      entries.length > 0
        ? entries.reduce((sum, e) => sum + e.rating, 0) / entries.length
        : 0;
    const thisYearCount = entries.filter((e) => e.exactDate.startsWith(currentYear)).length;
    return {
      finishedCount: finished.length,
      readingCount: reading.length,
      avgRating: avgRating.toFixed(1).replace('.', ','),
      thisYearCount,
    };
  }, [entries]);

  const handleLookupIsbn = async () => {
    if (!isbnInput.trim()) return;
    setIsbnLoading(true);
    setFormError(null);
    const clean = isbnInput.replace(/[^0-9Xx]/g, '');
    try {
      const res = await fetch(`https://openlibrary.org/isbn/${clean}.json`);
      if (res.ok) {
        const data = await res.json();
        setTitle(data.title || `Libro ISBN ${clean}`);
        setAuthor('Autor/a registrado/a (ISBN)');
      } else {
        setTitle(`Edición ISBN ${clean}`);
        setAuthor('Autor/a independiente');
      }
    } catch {
      setTitle(`Edición local ISBN ${clean}`);
      setAuthor('Registro sin conexión');
    } finally {
      setIsbnLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!uploadCopyrightConfirmed) {
      setFormError(
        'Debés confirmar la declaración de uso privado autorizado / libre de piratería antes de subir archivos.',
      );
      return;
    }
    setFileLoading(true);
    setFormError(null);
    try {
      const parsed = await parseManuscriptFile(file);
      const entry: LibraryEntry = {
        id: `lib_${Date.now()}`,
        title: parsed.title,
        author: 'Archivo propio privado',
        authorColor: '#D4AF37',
        status: 'Leyendo',
        rating: 4.5,
        exactDate: new Date().toISOString().slice(0, 10),
        seriesLabel: `Importado privado (${parsed.format})`,
        personalNotes: `Documento privado guardado solo en tu biblioteca (${parsed.chapters.length} capítulo(s)).`,
        importedChapters: parsed.chapters,
        sourceFormat: parsed.format,
      };
      onAddEntry(entry);
      setUploadCopyrightConfirmed(false);
      setShowAddModal(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'No se pudo leer el archivo.');
    } finally {
      setFileLoading(false);
    }
  };

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) {
      setFormError('Completá el título y el nombre del autor o autora.');
      return;
    }
    const color = AUTHOR_COLORS[entries.length % AUTHOR_COLORS.length];
    onAddEntry({
      id: `lib_${Date.now()}`,
      title: title.trim(),
      author: author.trim(),
      authorColor: color,
      status,
      rating,
      exactDate: new Date().toISOString().slice(0, 10),
      seriesLabel: seriesLabel.trim() || 'Autoconclusivo',
      personalNotes: '',
      isbn: isbnInput.trim() || undefined,
      sourceFormat: addMode === 'isbn' ? 'ISBN' : 'Manual',
    });
    setTitle('');
    setAuthor('');
    setIsbnInput('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Resumen Anual de Lectura */}
      <section className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
              100 % Privada · Solo vos ves tu biblioteca, PDFs subidos y notas
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
              Mi Biblioteca & Resumen Anual
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setAddMode('file');
                setUploadCopyrightConfirmed(false);
                setFormError(null);
                setShowAddModal(true);
              }}
              className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/60 bg-[#5C1624] px-4 py-2.5 text-xs font-semibold text-[#F5EFE6] hover:bg-[#701B2D] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <FileUp className="w-4 h-4 text-[#D4AF37]" />
              <span>
                {fileLoading ? 'Importando libro...' : 'Subir libro (PDF / TXT / EPUB)'}
              </span>
            </button>

            <button
              onClick={() => {
                setUploadCopyrightConfirmed(false);
                setFormError(null);
                setShowAddModal(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nuevo</span>
            </button>
          </div>
        </div>
        {formError && !showAddModal && (
          <p className="text-xs text-red-400 mb-3">{formError}</p>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4">
            <p className="text-xs text-[#A89A8E]">Libros terminados</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#F5EFE6] mt-1">
              {summary.finishedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4">
            <p className="text-xs text-[#A89A8E]">Leyendo ahora</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#D4AF37] mt-1">
              {summary.readingCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4">
            <p className="text-xs text-[#A89A8E]">Calificación promedio</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#F5EFE6] mt-1">
              {summary.avgRating} / 5,0
            </p>
          </div>
          <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4">
            <p className="text-xs text-[#A89A8E]">Lecturas en 2026</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#F5EFE6] mt-1">
              {summary.thisYearCount}
            </p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por libro, autor/a o saga..."
            className="w-full rounded-xl border border-[#3B161E] bg-[#140F11] pl-10 pr-4 py-2.5 text-sm text-[#F5EFE6] placeholder-[#7B6D64] focus:border-[#D4AF37] focus:outline-none min-h-[44px]"
          />
        </div>

        <div className="inline-flex flex-wrap items-center rounded-xl border border-[#3B161E] bg-[#140F11] p-1 self-start">
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[38px] ${
              viewMode === 'table'
                ? 'bg-[#5C1624] text-[#F5EFE6]'
                : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Vista Tabla</span>
          </button>
          <button
            onClick={() => setViewMode('gallery')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[38px] ${
              viewMode === 'gallery'
                ? 'bg-[#5C1624] text-[#F5EFE6]'
                : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Vista Galería</span>
          </button>
          <button
            onClick={() => setViewMode('lists')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[38px] ${
              viewMode === 'lists'
                ? 'bg-[#5C1624] text-[#F5EFE6]'
                : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
            }`}
          >
            <Library className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Mis Estanterías ({readingLists.length})</span>
          </button>
        </div>
      </div>

      {/* Vista Estanterías Temáticas Compartibles */}
      {viewMode === 'lists' && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Tus Estanterías Temáticas Compartibles
              </h3>
              <p className="text-xs text-[#C9BFAF] mt-1">
                Armá colecciones como «Para llorar a las 3 AM» o «Villanos que no tienen perdón» y compartí el enlace directo en TikTok o Instagram.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setListNovelIds(novels.slice(0, 2).map((n) => n.id));
                setShowNewListModal(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] whitespace-nowrap min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              <span>Crear estantería</span>
            </button>
          </div>

          {readingLists.length === 0 ? (
            <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-8 text-center space-y-2">
              <Library className="w-7 h-7 text-[#D4AF37] mx-auto" />
              <p className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Todavía no creaste estanterías privadas
              </p>
              <p className="text-xs text-[#C9BFAF] max-w-md mx-auto">
                Armá tu primera colección temática o esperá a que los primeros Escritores y Escritoras Fundadores estrenen sus historias para organizarlas aquí.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {readingLists
                .filter(
                  (l) =>
                    !search.trim() ||
                    l.title.toLowerCase().includes(search.toLowerCase()) ||
                    l.description.toLowerCase().includes(search.toLowerCase()),
                )
                .map((list) => {
                  const listNovels = novels.filter((n) => list.novelIds.includes(n.id));
                  const shareUrl = `${window.location.origin}/?lista=${encodeURIComponent(list.shareSlug)}`;
                  return (
                    <article
                      key={list.id}
                      className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 flex flex-col justify-between gap-4 hover:border-[#D4AF37]/40 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] mb-2">
                          <button
                            type="button"
                            onClick={() => onToggleListPublic(list.id)}
                            className="inline-flex items-center gap-1 text-[#D4AF37] hover:underline"
                            title="Cambiar visibilidad"
                          >
                            {list.isPublic ? (
                              <>
                                <Globe className="w-3.5 h-3.5" />
                                <span>Pública · Compartible</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Privada</span>
                              </>
                            )}
                          </button>
                          <span className="font-mono-tabular text-[#9C8D80]">
                            {listNovels.length} libro(s)
                          </span>
                        </div>

                        <h4 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                          {list.title}
                        </h4>
                        <p className="text-[11px] text-[#9C8D80] mt-0.5">
                          Por {list.curatorName}
                        </p>
                        <p className="text-xs text-[#C9BFAF] mt-2 leading-relaxed line-clamp-3">
                          {list.description}
                        </p>

                        {listNovels.length > 0 && (
                          <div className="flex items-center gap-2 mt-3">
                            {listNovels.slice(0, 4).map((n) => (
                              <img
                                key={n.id}
                                src={resolveSafeCoverUrl(
                                  n.coverUrl,
                                  n.title,
                                  n.authorName,
                                  n.category,
                                )}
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

                      <div className="pt-3 border-t border-[#251116] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenSharedList(list)}
                            className="rounded-lg bg-[#5C1624] border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D]"
                          >
                            Abrir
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
                            <span>
                              {copiedListId === list.id ? 'Copiado' : 'Link TikTok/IG'}
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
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
                          {list.curatorName === currentUserName && (
                            <button
                              type="button"
                              onClick={() => onDeleteReadingList(list.id)}
                              className="p-1.5 text-[#8D7D72] hover:text-red-400"
                              aria-label="Eliminar estantería"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {/* Vista Tabla estilo Notion */}
      {viewMode !== 'lists' && filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#140F11] p-10 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-[#D4AF37] mx-auto" />
          <p className="font-mono-tabular text-xs uppercase tracking-widest text-[#D4AF37]">
            {entries.length === 0 ? '0 libros guardados' : 'Sin coincidencias'}
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
            {entries.length === 0
              ? 'Tu biblioteca privada aguarda su primera historia'
              : 'Ningún libro coincide con tu búsqueda'}
          </h3>
          <p className="text-xs leading-relaxed text-[#C9BFAF] max-w-lg mx-auto">
            {entries.length === 0
              ? 'Descubrí las primeras obras de nuestros Escritores y Escritoras Fundadores en Inicio o subí tus manuscritos privados para leerlos sin conexión.'
              : 'Probá con otro título, autor/a o saga.'}
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#3B161E] text-xs font-medium text-[#C9BFAF] bg-[#190D11]">
                <th className="py-3.5 px-4">Libro</th>
                <th className="py-3.5 px-4">Autor</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Calificación</th>
                <th className="py-3.5 px-4">Fecha exacta</th>
                <th className="py-3.5 px-4">Trilogía, saga o bilogía</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#251116] text-sm">
              {filtered.map((entry) => {
                const progressPct = Math.min(100, Math.max(0, (entry.rating / 5) * 100));
                return (
                  <tr key={entry.id} className="hover:bg-[#1D1115] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-[#F5EFE6]">{entry.title}</span>
                        <button
                          onClick={() => setSelectedDetail(entry)}
                          className="rounded-md border border-[#D4AF37]/50 bg-[#0B090A] px-2.5 py-1 text-xs font-medium text-[#D4AF37] hover:bg-[#5C1624] hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0"
                        >
                          Abrir
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className="inline-block rounded-md px-2.5 py-1 text-xs font-medium border"
                        style={{
                          color: entry.authorColor,
                          borderColor: `${entry.authorColor}44`,
                          backgroundColor: `${entry.authorColor}14`,
                        }}
                      >
                        {entry.author}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={entry.status}
                        onChange={(e) =>
                          onUpdateEntry({ ...entry, status: e.target.value as LibraryStatus })
                        }
                        className="rounded-md border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                        aria-label={`Estado de ${entry.title}`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <span className="font-mono-tabular text-xs font-semibold text-[#F5EFE6] w-8">
                          {entry.rating.toFixed(1).replace('.', ',')}
                        </span>
                        <div className="w-24 h-2 rounded-full bg-[#241015] overflow-hidden border border-[#3B161E]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#5C1624] to-[#D4AF37]"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#C9BFAF]">
                      {entry.exactDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block rounded-md border border-[#5C1624] bg-[#5C1624]/30 px-2.5 py-1 text-xs text-[#E8DDD0]">
                        {entry.seriesLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : viewMode === 'gallery' ? (
        /* Vista Galería / Portadas */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-[#3B161E] bg-[#140F11] overflow-hidden flex flex-col justify-between hover:border-[#D4AF37]/40 transition-colors"
            >
              <div className="aspect-[3/4] bg-gradient-to-br from-[#2B0C13] via-[#140F11] to-[#0B090A] relative flex items-center justify-center">
                {entry.coverUrl ? (
                  <img
                    src={resolveSafeCoverUrl(entry.coverUrl, entry.title, entry.author)}
                    alt={entry.title}
                    referrerPolicy="no-referrer"
                    onError={(e) =>
                      handleImgFallback(
                        e,
                        getLocalCoverFallback(),
                      )
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-5 text-center">
                    <BookOpen className="w-8 h-8 text-[#D4AF37] mx-auto mb-3 opacity-80" />
                    <p className="font-display text-xl text-[#F5EFE6]">{entry.title}</p>
                    <p className="text-xs text-[#C9BFAF] mt-1">{entry.author}</p>
                  </div>
                )}
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F5EFE6] truncate">
                    {entry.title}
                  </h3>
                  <p className="text-xs text-[#C9BFAF] mt-0.5">
                    {entry.author} · {entry.status}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#251116]">
                  <span className="font-mono-tabular text-xs text-[#D4AF37]">
                    ★ {entry.rating.toFixed(1).replace('.', ',')}
                  </span>
                  <button
                    onClick={() => setSelectedDetail(entry)}
                    className="rounded-lg bg-[#5C1624] px-3 py-1.5 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D]"
                  >
                    Abrir ficha
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {/* Modal + Nuevo */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/30 bg-[#140F11] p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Agregar a Mi Biblioteca
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-5 p-1 rounded-xl bg-[#0B090A] border border-[#3B161E]">
              <button
                type="button"
                onClick={() => setAddMode('file')}
                className={`rounded-lg py-2 text-xs font-medium transition-colors ${
                  addMode === 'file' ? 'bg-[#5C1624] text-[#F5EFE6]' : 'text-[#C9BFAF]'
                }`}
              >
                PDF / EPUB / TXT
              </button>
              <button
                type="button"
                onClick={() => setAddMode('isbn')}
                className={`rounded-lg py-2 text-xs font-medium transition-colors ${
                  addMode === 'isbn' ? 'bg-[#5C1624] text-[#F5EFE6]' : 'text-[#C9BFAF]'
                }`}
              >
                Por ISBN
              </button>
              <button
                type="button"
                onClick={() => setAddMode('manual')}
                className={`rounded-lg py-2 text-xs font-medium transition-colors ${
                  addMode === 'manual' ? 'bg-[#5C1624] text-[#F5EFE6]' : 'text-[#C9BFAF]'
                }`}
              >
                Manual
              </button>
            </div>

            {addMode === 'file' ? (
              <div className="space-y-4">
                <label className="flex items-start gap-3 rounded-xl border border-[#5C1624] bg-[#0B090A] p-3.5 text-xs text-[#E3D8CA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={uploadCopyrightConfirmed}
                    onChange={(e) => {
                      setUploadCopyrightConfirmed(e.target.checked);
                      setFormError(null);
                    }}
                    className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
                  />
                  <span className="leading-relaxed">
                    Declaro que este archivo (PDF, EPUB, DOCX o TXT) es de mi autoría original, de uso personal autorizado o libre de derechos, y <strong>no infringe copyright ni proviene de piratería</strong>. Permanecerá 100 % privado en mi dispositivo.
                  </span>
                </label>

                <label
                  className={`flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center transition-colors ${
                    uploadCopyrightConfirmed
                      ? 'border-[#D4AF37]/60 bg-[#0B090A] cursor-pointer hover:bg-[#190D11]'
                      : 'border-[#3B161E] bg-[#0B090A]/50 opacity-55 cursor-not-allowed'
                  }`}
                >
                  <FileUp className="w-8 h-8 text-[#D4AF37] mb-3" />
                  <span className="text-sm font-medium text-[#F5EFE6]">
                    {fileLoading
                      ? 'Procesando capítulos...'
                      : uploadCopyrightConfirmed
                        ? 'Subí tu libro en PDF, EPUB, DOCX o TXT'
                        : 'Marcá la declaración de derechos de autor arriba para habilitar la carga'}
                  </span>
                  <span className="text-xs text-[#A89A8E] mt-1">
                    Se guardará de forma 100 % privada en tu dispositivo para leerlo sin conexión dentro del lector Noctabooks.
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.epub,.docx,.txt,.md"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={fileLoading || !uploadCopyrightConfirmed}
                  />
                </label>
                {formError && <p className="text-xs text-red-400">{formError}</p>}
              </div>
            ) : (
              <form onSubmit={handleCreateManual} className="space-y-4">
                {addMode === 'isbn' && (
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1.5">Código ISBN</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={isbnInput}
                        onChange={(e) => setIsbnInput(e.target.value)}
                        placeholder="Ej. 9788490014127"
                        className="flex-1 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-sm text-[#F5EFE6] font-mono-tabular"
                      />
                      <button
                        type="button"
                        onClick={handleLookupIsbn}
                        disabled={isbnLoading}
                        className="rounded-lg bg-[#5C1624] px-3.5 py-2 text-xs font-medium text-[#F5EFE6] border border-[#D4AF37]/40"
                      >
                        {isbnLoading ? 'Buscando...' : 'Buscar'}
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">Título del libro</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ej. El jardín de las velas"
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6]"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1.5">Autor / Autora</label>
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="Nombre del autor o autora"
                      className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1.5">Trilogía / Saga</label>
                    <input
                      type="text"
                      value={seriesLabel}
                      onChange={(e) => setSeriesLabel(e.target.value)}
                      placeholder="Ej. Trilogía #1"
                      className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1.5">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as LibraryStatus)}
                      className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2.5 text-sm text-[#F5EFE6]"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1.5">
                      Calificación ({rating.toFixed(1).replace('.', ',')})
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.1"
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full accent-[#D4AF37] mt-2"
                    />
                  </div>
                </div>

                {formError && <p className="text-xs text-red-400">{formError}</p>}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="rounded-lg border border-[#3B161E] px-4 py-2 text-xs text-[#C9BFAF]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#0B090A]"
                  >
                    Guardar en Biblioteca
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Ficha y Notas Personales del Libro */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/30 bg-[#140F11] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#D4AF37]">{selectedDetail.seriesLabel}</p>
                <h3 className="font-display text-3xl font-semibold text-[#F5EFE6]">
                  {selectedDetail.title}
                </h3>
                <p className="text-xs text-[#C9BFAF] mt-0.5">
                  {selectedDetail.author} · {selectedDetail.exactDate}
                </p>
              </div>
              <button
                onClick={() => setSelectedDetail(null)}
                className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar ficha"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Status</label>
                <select
                  value={selectedDetail.status}
                  onChange={(e) => {
                    const updated = { ...selectedDetail, status: e.target.value as LibraryStatus };
                    setSelectedDetail(updated);
                    onUpdateEntry(updated);
                  }}
                  className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">
                  Calificación ({selectedDetail.rating.toFixed(1).replace('.', ',')})
                </label>
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  value={selectedDetail.rating}
                  onChange={(e) => {
                    const updated = { ...selectedDetail, rating: Number(e.target.value) };
                    setSelectedDetail(updated);
                    onUpdateEntry(updated);
                  }}
                  className="w-full accent-[#D4AF37] mt-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#C9BFAF] mb-1.5">
                Notas personales de lectura (100 % privadas · Solo vos las ves)
              </label>
              <textarea
                rows={4}
                value={selectedDetail.personalNotes}
                onChange={(e) => {
                  const updated = { ...selectedDetail, personalNotes: e.target.value };
                  setSelectedDetail(updated);
                  onUpdateEntry(updated);
                }}
                placeholder="Escribí tus teorías, citas favoritas o impresiones..."
                className="w-full rounded-xl border border-[#3B161E] bg-[#0B090A] p-3 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#251116]">
              <button
                onClick={() => {
                  onDeleteEntry(selectedDetail.id);
                  setSelectedDetail(null);
                }}
                className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Quitar</span>
              </button>

              <div className="flex gap-2">
                {(selectedDetail.novelId || selectedDetail.importedChapters) && (
                  <button
                    onClick={() => {
                      const target = selectedDetail;
                      setSelectedDetail(null);
                      onOpenEntryInReader(target);
                    }}
                    className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Leer en Noctabooks</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Crear Nueva Estantería Temática Compartible */}
      {showNewListModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/40 bg-[#140F11] p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#D4AF37]">
                <Share2 className="w-5 h-5" />
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  Nueva Estantería Compartible
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewListModal(false)}
                className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!listTitle.trim()) return;
                onCreateReadingList({
                  title: listTitle.trim(),
                  description:
                    listDesc.trim() || 'Selección nocturna recomendada en Noctabooks.',
                  curatorName: currentUserName,
                  novelIds: listNovelIds,
                  isPublic: listIsPublic,
                });
                setListTitle('');
                setListDesc('');
                setListNovelIds([]);
                setShowNewListModal(false);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1.5">
                  Nombre de tu lista temática
                </label>
                <input
                  type="text"
                  value={listTitle}
                  onChange={(e) => setListTitle(e.target.value)}
                  placeholder="Ej. Para llorar a las 3 AM"
                  className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1.5">
                  Descripción breve para tus seguidores y seguidoras en TikTok / IG
                </label>
                <textarea
                  rows={2}
                  value={listDesc}
                  onChange={(e) => setListDesc(e.target.value)}
                  placeholder="Historias que te rompen el corazón antes del amanecer..."
                  className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] p-3 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <p className="text-xs text-[#C9BFAF] mb-2">Elegí las novelas de Noctabooks</p>
                <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                  {novels.map((n) => {
                    const checked = listNovelIds.includes(n.id);
                    return (
                      <label
                        key={n.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#3B161E] bg-[#0B090A] px-3 py-2 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setListNovelIds((prev) =>
                                prev.includes(n.id)
                                  ? prev.filter((id) => id !== n.id)
                                  : [...prev, n.id],
                              )
                            }
                            className="h-4 w-4 accent-[#D4AF37]"
                          />
                          <span className="text-xs text-[#F5EFE6] truncate">{n.title}</span>
                        </div>
                        <span className="text-[11px] text-[#9C8D80] shrink-0">{n.category}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#E3D8CA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={listIsPublic}
                  onChange={(e) => setListIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
                <span>Hacer estantería pública (opcional — por defecto es 100 % privada)</span>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewListModal(false)}
                  className="rounded-lg border border-[#3B161E] px-4 py-2 text-xs text-[#C9BFAF]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                >
                  Publicar estantería
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
