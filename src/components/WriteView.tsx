import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Check,
  CheckCircle2,
  Eye,
  FileUp,
  History,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Tag,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  BOOK_VIBES_OPTIONS,
  SCENE_DIVIDERS,
  TRIGGER_WARNINGS_OPTIONS,
} from '../data/seedData';
import type {
  BetaInvite,
  GlossaryNote,
  NovelCategory,
  SceneCard,
  SceneDividerStyle,
  ScheduledRelease,
  VersionSnapshot,
  WritingProject,
} from '../types';
import { parseManuscriptFile } from '../utils/fileParser';

interface WriteViewProps {
  project: WritingProject;
  authorName: string;
  authorEmail: string;
  onUpdateProject: (updated: WritingProject) => void;
  onPublishChapter: (
    title: string,
    chapterTitle: string,
    content: string,
    category: Exclude<NovelCategory, 'Todas'>,
    extras?: {
      soundtrack?: string;
      sceneDivider?: SceneDividerStyle;
      tropes?: string[];
      triggerWarnings?: string[];
      coAuthorName?: string;
      coAuthorEmail?: string;
    },
  ) => void;
  onScheduleRelease: (release: ScheduledRelease) => void;
  onAccountSuspended: (law: string, reason: string) => void;
}

type WriteSubTab =
  | 'editor'
  | 'detalles'
  | 'escaleta'
  | 'universo'
  | 'versiones'
  | 'estadisticas'
  | 'beta'
  | 'estreno';

export const WriteView: React.FC<WriteViewProps> = ({
  project,
  authorName,
  authorEmail,
  onUpdateProject,
  onPublishChapter,
  onScheduleRelease,
  onAccountSuspended,
}) => {
  const [subTab, setSubTab] = useState<WriteSubTab>('editor');
  const [activeChapterId, setActiveChapterId] = useState(project.chapters[0]?.id ?? '');
  const [distractionFree, setDistractionFree] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Moderation & Publish state
  const [publishDate, setPublishDate] = useState('2026-12-01T21:00');
  const [moderating, setModerating] = useState(false);
  const [moderationMessage, setModerationMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Scene & Glossary inputs
  const [newSceneTitle, setNewSceneTitle] = useState('');
  const [newSceneSummary, setNewSceneSummary] = useState('');
  const [newGlossaryTerm, setNewGlossaryTerm] = useState('');
  const [newGlossaryDesc, setNewGlossaryDesc] = useState('');
  const [newGlossaryCat, setNewGlossaryCat] = useState<GlossaryNote['category']>('Lugar');
  const [newBetaReader, setNewBetaReader] = useState('');
  const [customTrope, setCustomTrope] = useState('');
  const [customWarning, setCustomWarning] = useState('');
  const [coAuthorFeedback, setCoAuthorFeedback] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importCopyrightConfirmed, setImportCopyrightConfirmed] = useState(false);
  const [publishCopyrightConfirmed, setPublishCopyrightConfirmed] = useState(false);

  const activeChapter =
    project.chapters.find((c) => c.id === activeChapterId) ?? project.chapters[0];

  const currentWordCount = useMemo(() => {
    if (!activeChapter) return 0;
    return activeChapter.content.trim().split(/\s+/).filter(Boolean).length;
  }, [activeChapter?.content]);

  const goalPct = Math.min(100, Math.round((project.todayWordsWritten / Math.max(1, project.dailyWordGoal)) * 100));

  const handleEditorChange = (newText: string) => {
    if (!activeChapter) return;
    const prevWords = activeChapter.content.trim().split(/\s+/).filter(Boolean).length;
    const nextWords = newText.trim().split(/\s+/).filter(Boolean).length;
    const delta = Math.max(0, nextWords - prevWords);

    const updatedChapters = project.chapters.map((c) =>
      c.id === activeChapter.id
        ? {
            ...c,
            content: newText,
            updatedAt: new Date().toLocaleString('es-ES'),
          }
        : c,
    );

    onUpdateProject({
      ...project,
      todayWordsWritten: project.todayWordsWritten + delta,
      chapters: updatedChapters,
    });
  };

  const handleImportBook = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!importCopyrightConfirmed) {
      setImportFeedback(
        'Debés confirmar que el texto es de tu autoría original o autorizado antes de importarlo.',
      );
      return;
    }
    setImporting(true);
    setImportFeedback(null);
    try {
      const parsed = await parseManuscriptFile(file);
      const converted = parsed.chapters.map((ch, i) => ({
        id: `w_imp_${Date.now()}_${i}`,
        number: project.chapters.length + i + 1,
        title: ch.title,
        content: ch.paragraphs.join('\n\n'),
        reads: 0,
        highlightsCount: 0,
        commentsCount: 0,
        updatedAt: new Date().toLocaleString('es-ES'),
      }));
      onUpdateProject({
        ...project,
        title: parsed.title || project.title,
        chapters: [...project.chapters, ...converted],
      });
      setActiveChapterId(converted[0]?.id ?? activeChapterId);
      setImportFeedback(
        `Archivo ${parsed.format} convertido con éxito en ${converted.length} capítulo(s) privados.`,
      );
      setImportCopyrightConfirmed(false);
      setShowImportModal(false);
    } catch (err: unknown) {
      setImportFeedback(err instanceof Error ? err.message : 'Error al convertir el archivo.');
    } finally {
      setImporting(false);
    }
  };

  const handleCreateSnapshot = async () => {
    if (!activeChapter) return;
    const enc = new TextEncoder().encode(`${activeChapter.title}|${activeChapter.content}|${Date.now()}`);
    let hashHex = `SHA256-${Date.now().toString(16).toUpperCase()}`;
    try {
      const digest = await crypto.subtle.digest('SHA-256', enc);
      hashHex =
        'SHA256-' +
        Array.from(new Uint8Array(digest))
          .slice(0, 6)
          .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
          .join('-');
    } catch {
      // Fallback already set
    }
    const snap: VersionSnapshot = {
      id: `ver_${Date.now()}`,
      chapterTitle: activeChapter.title,
      wordCount: currentWordCount,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      authorshipHash: hashHex,
      excerpt: activeChapter.content.slice(0, 120) + '...',
    };
    onUpdateProject({
      ...project,
      versions: [snap, ...project.versions],
    });
  };

  const handleModerateAndPublish = async (mode: 'now' | 'schedule') => {
    if (!activeChapter) return;
    if (!publishCopyrightConfirmed) {
      setModerationMessage({
        type: 'error',
        text: 'Debés confirmar la declaración de autoría original y anti-plagio antes de publicar o programar.',
      });
      return;
    }
    setModerating(true);
    setModerationMessage(null);

    try {
      const res = await fetch('/api/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${project.title} — ${activeChapter.title}`,
          text: activeChapter.content,
          authorEmail,
          declaredOriginality: true,
        }),
      });
      const data = await res.json();

      if (res.status === 403 && data.suspended) {
        setModerationMessage({
          type: 'error',
          text: `Publicación bloqueada: ${data.reason}`,
        });
        onAccountSuspended(data.violatedLaw || 'Leyes de Noctabooks', data.reason);
        return;
      }

      if (!res.ok) {
        setModerationMessage({
          type: 'error',
          text: data.error || 'No se pudo completar la verificación automática.',
        });
        return;
      }

      if (mode === 'now') {
        onPublishChapter(project.title, activeChapter.title, activeChapter.content, project.category, {
          soundtrack: activeChapter.soundtrack,
          sceneDivider: project.sceneDivider || 'luna',
          tropes: project.tropes ?? [],
          triggerWarnings: project.triggerWarnings ?? [],
          coAuthorName: project.coAuthorName?.trim() || undefined,
          coAuthorEmail: project.coAuthorEmail?.trim() || undefined,
        });
        setModerationMessage({
          type: 'ok',
          text: 'Verificado por moderación automática y publicado en Noctabooks al instante.',
        });
      } else {
        onScheduleRelease({
          id: `sch_${Date.now()}`,
          novelTitle: project.title,
          chapterTitle: activeChapter.title,
          scheduledFor: publishDate.replace('T', ' '),
          status: 'Programado',
        });
        setModerationMessage({
          type: 'ok',
          text: `Estreno programado para el ${publishDate.replace('T', ' ')} y sincronizado en tu Cronograma.`,
        });
      }
    } catch {
      setModerationMessage({
        type: 'error',
        text: 'Se requiere conexión a internet para ejecutar la verificación automática previa a publicar.',
      });
    } finally {
      setModerating(false);
    }
  };

  return (
    <div className={distractionFree ? 'fixed inset-0 z-50 bg-[#0B090A] p-4 sm:p-8 overflow-y-auto' : 'space-y-6 pb-8'}>
      {/* Header Bar */}
      <div className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
            Sala de Autor/a · Creación 100 % Gratis · Borradores 100 % privados por defecto
          </p>
          <input
            type="text"
            value={project.title}
            onChange={(e) => onUpdateProject({ ...project, title: e.target.value })}
            className="font-display text-3xl font-semibold text-[#F5EFE6] bg-transparent border-b border-transparent focus:border-[#D4AF37] focus:outline-none"
            aria-label="Título de la novela"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Meta diaria */}
          <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] px-3.5 py-2 min-w-[190px]">
            <div className="flex items-center justify-between text-[11px] text-[#C9BFAF] mb-1">
              <span>Meta diaria</span>
              <span className="font-mono-tabular text-[#D4AF37]">
                {project.todayWordsWritten} / {project.dailyWordGoal}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#241015] overflow-hidden">
              <div
                className="h-full bg-[#D4AF37] transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setImportCopyrightConfirmed(false);
              setShowImportModal(true);
            }}
            className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3.5 py-2 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D] min-h-[40px]"
          >
            <FileUp className="w-4 h-4 text-[#D4AF37]" />
            <span>{importing ? 'Convirtiendo...' : 'Subir PDF/DOCX/TXT'}</span>
          </button>

          <button
            onClick={() => setDistractionFree(!distractionFree)}
            className="p-2.5 rounded-lg border border-[#3B161E] bg-[#0B090A] text-[#D4AF37] hover:border-[#D4AF37]"
            title={distractionFree ? 'Salir de modo sin distracciones' : 'Modo sin distracciones'}
            aria-label="Alternar modo sin distracciones"
          >
            {distractionFree ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="rounded-xl border border-[#D4AF37]/40 bg-[#140F11] px-4 py-2.5 text-xs text-[#D4AF37]">
          {importFeedback}
        </div>
      )}

      {/* Sub-navigation */}
      {!distractionFree && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'editor', label: 'Editor', icon: Sparkles },
            { id: 'detalles', label: 'Tropes, Advertencias y Coautoría', icon: Tag },
            { id: 'escaleta', label: 'Escaleta', icon: Layers },
            { id: 'universo', label: 'Universo / Glosario', icon: Eye },
            { id: 'versiones', label: 'Historial de Versiones', icon: History },
            { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
            { id: 'beta', label: 'Lectores Beta', icon: Users },
            { id: 'estreno', label: 'Publicar / Estreno', icon: CalendarClock },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id as WriteSubTab)}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
                  active
                    ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                    : 'border border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Sub-tab Content */}
      {subTab === 'editor' && activeChapter && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {!distractionFree && (
            <aside className="lg:col-span-3 rounded-2xl border border-[#3B161E] bg-[#140F11] p-4 space-y-3 h-fit">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#D4AF37]">Capítulos</span>
                <button
                  onClick={() => {
                    const num = project.chapters.length + 1;
                    const newCh = {
                      id: `w_ch_${Date.now()}`,
                      number: num,
                      title: `Capítulo ${num}: Nuevo borrador`,
                      content: '',
                      reads: 0,
                      highlightsCount: 0,
                      commentsCount: 0,
                      updatedAt: new Date().toLocaleString('es-ES'),
                    };
                    onUpdateProject({ ...project, chapters: [...project.chapters, newCh] });
                    setActiveChapterId(newCh.id);
                  }}
                  className="flex items-center gap-1 text-xs text-[#D4AF37] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nuevo</span>
                </button>
              </div>
              <div className="space-y-1.5">
                {project.chapters.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() => setActiveChapterId(ch.id)}
                    className={`w-full text-left rounded-xl px-3 py-2.5 text-xs transition-colors ${
                      ch.id === activeChapter.id
                        ? 'bg-[#5C1624] text-[#F5EFE6] border border-[#D4AF37]/50'
                        : 'bg-[#0B090A] text-[#C9BFAF] border border-[#251116]'
                    }`}
                  >
                    <p className="font-medium truncate">{ch.title}</p>
                    <p className="text-[11px] text-[#9C8D80] font-mono-tabular mt-0.5">
                      {ch.content.trim().split(/\s+/).filter(Boolean).length} palabras
                    </p>
                  </button>
                ))}
              </div>
            </aside>
          )}

          <div className={distractionFree ? 'max-w-3xl mx-auto w-full space-y-4' : 'lg:col-span-9 space-y-4'}>
            <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#251116] pb-3">
                <input
                  type="text"
                  value={activeChapter.title}
                  onChange={(e) => {
                    onUpdateProject({
                      ...project,
                      chapters: project.chapters.map((c) =>
                        c.id === activeChapter.id ? { ...c, title: e.target.value } : c,
                      ),
                    });
                  }}
                  className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6] bg-transparent flex-1 focus:outline-none"
                />
                <div className="flex items-center gap-3 text-xs font-mono-tabular text-[#D4AF37]">
                  <span>{currentWordCount} palabras</span>
                  <span className="text-[#9C8D80]">· Guardado {activeChapter.updatedAt}</span>
                </div>
              </div>

              {/* Banda sonora sugerida & Separador dorado de escenas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border border-[#2B141A] bg-[#0B090A] p-3.5">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] text-[#D4AF37] mb-1.5 font-medium">
                    <Music2 className="w-3.5 h-3.5" />
                    <span>Banda sonora sugerida del capítulo</span>
                  </label>
                  <input
                    type="text"
                    value={activeChapter.soundtrack ?? ''}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        chapters: project.chapters.map((c) =>
                          c.id === activeChapter.id ? { ...c, soundtrack: e.target.value } : c,
                        ),
                      })
                    }
                    placeholder="Ej. Agnes Obel — Familiar (Piano oscuro)"
                    className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-xs text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-[#D4AF37] font-medium">
                      Separador dorado de escenas
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleEditorChange(
                          `${activeChapter.content.trimEnd()}\n\n***\n\n`,
                        )
                      }
                      className="text-[11px] text-[#D4AF37] hover:underline font-medium"
                    >
                      + Insertar corte (***)
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SCENE_DIVIDERS.map((div) => {
                      const active = (project.sceneDivider || 'luna') === div.id;
                      return (
                        <button
                          key={div.id}
                          type="button"
                          onClick={() => onUpdateProject({ ...project, sceneDivider: div.id })}
                          className={`rounded-lg border py-1.5 px-2 text-xs flex items-center justify-center gap-1 transition-colors ${
                            active
                              ? 'border-[#D4AF37] bg-[#5C1624] text-[#D4AF37] font-semibold'
                              : 'border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]/40'
                          }`}
                        >
                          <span>{div.symbol}</span>
                          <span className="hidden sm:inline">{div.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <textarea
                rows={distractionFree ? 20 : 15}
                value={activeChapter.content}
                onChange={(e) => handleEditorChange(e.target.value)}
                placeholder="Comenzá a escribir aquí... Cada palabra se guarda automáticamente en tu dispositivo. Usá *** en una línea aparte para insertar tu separador dorado."
                className="w-full bg-transparent font-editorial text-base sm:text-lg leading-relaxed text-[#F5EFE6] placeholder-[#6E625B] focus:outline-none resize-y"
              />
            </div>
          </div>
        </div>
      )}

      {subTab === 'detalles' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tropes / Vibras */}
          <section className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#D4AF37]">
              <Tag className="w-5 h-5" />
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Tropes de la Novela
              </h3>
            </div>
            <p className="text-xs text-[#C9BFAF]">
              Etiquetá los tropos principales para que los lectores y lectoras descubran tu historia en Inicio.
            </p>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...BOOK_VIBES_OPTIONS, ...(project.tropes ?? [])])).map((trope) => {
                const selected = (project.tropes ?? []).includes(trope);
                return (
                  <button
                    key={trope}
                    type="button"
                    onClick={() => {
                      const current = project.tropes ?? [];
                      const next = selected
                        ? current.filter((t) => t !== trope)
                        : [...current, trope];
                      onUpdateProject({ ...project, tropes: next });
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 ${
                      selected
                        ? 'border-[#D4AF37] bg-[#5C1624] text-[#D4AF37]'
                        : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    <span>{trope}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={customTrope}
                onChange={(e) => setCustomTrope(e.target.value)}
                placeholder="Agregar trope personalizado (ej. Grumpy x Sunshine)"
                className="flex-1 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customTrope.trim()) return;
                  const current = project.tropes ?? [];
                  if (!current.includes(customTrope.trim())) {
                    onUpdateProject({ ...project, tropes: [...current, customTrope.trim()] });
                  }
                  setCustomTrope('');
                }}
                className="rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#0B090A]"
              >
                Agregar
              </button>
            </div>
          </section>

          {/* Advertencias de Contenido (Trigger Warnings) */}
          <section className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#D4AF37]">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Advertencias de Contenido
              </h3>
            </div>
            <p className="text-xs text-[#C9BFAF]">
              Avisá con claridad sobre temas sensibles para cuidar la experiencia de tus lectores y lectoras antes de empezar el capítulo.
            </p>
            <div className="flex flex-wrap gap-2">
              {Array.from(
                new Set([...TRIGGER_WARNINGS_OPTIONS, ...(project.triggerWarnings ?? [])]),
              ).map((warning) => {
                const selected = (project.triggerWarnings ?? []).includes(warning);
                return (
                  <button
                    key={warning}
                    type="button"
                    onClick={() => {
                      const current = project.triggerWarnings ?? [];
                      const next = selected
                        ? current.filter((w) => w !== warning)
                        : [...current, warning];
                      onUpdateProject({ ...project, triggerWarnings: next });
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 ${
                      selected
                        ? 'border-amber-400/70 bg-amber-950/40 text-amber-200'
                        : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    <span>{warning}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={customWarning}
                onChange={(e) => setCustomWarning(e.target.value)}
                placeholder="Otra advertencia (ej. Mención de abandono)"
                className="flex-1 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customWarning.trim()) return;
                  const current = project.triggerWarnings ?? [];
                  if (!current.includes(customWarning.trim())) {
                    onUpdateProject({
                      ...project,
                      triggerWarnings: [...current, customWarning.trim()],
                    });
                  }
                  setCustomWarning('');
                }}
                className="rounded-lg bg-[#5C1624] border border-[#D4AF37]/50 px-3.5 py-2 text-xs font-semibold text-[#F5EFE6]"
              >
                Agregar
              </button>
            </div>
          </section>

          {/* Coautoría */}
          <section className="lg:col-span-2 rounded-2xl border border-[#5C1624] bg-[#140F11] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#D4AF37]">
              <UserPlus className="w-5 h-5" />
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Coautoría · Invitar a un/a Segundo/a Escritor/a
              </h3>
            </div>
            <p className="text-xs text-[#C9BFAF]">
              ¿Escribís esta obra a cuatro manos? Sumá el seudónimo y correo de tu coautor o coautora para que ambas firmas aparezcan acreditadas en la portada, fichas y capítulos publicados.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={project.coAuthorName ?? ''}
                onChange={(e) =>
                  onUpdateProject({ ...project, coAuthorName: e.target.value })
                }
                placeholder="Seudónimo del coautor o coautora"
                className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-xs text-[#F5EFE6]"
              />
              <input
                type="email"
                value={project.coAuthorEmail ?? ''}
                onChange={(e) =>
                  onUpdateProject({ ...project, coAuthorEmail: e.target.value })
                }
                placeholder="Correo en Noctabooks"
                className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-xs text-[#F5EFE6]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!project.coAuthorName?.trim()) return;
                  onUpdateProject({
                    ...project,
                    coAuthorName: project.coAuthorName.trim(),
                    coAuthorEmail: project.coAuthorEmail?.trim() || undefined,
                  });
                  setCoAuthorFeedback(
                    `Coautoría vinculada con ${project.coAuthorName.trim()}. Aparecerá junto a tu firma al publicar.`,
                  );
                  setTimeout(() => setCoAuthorFeedback(null), 3500);
                }}
                className="rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
              >
                Confirmar coautor/a
              </button>
            </div>
            {project.coAuthorName?.trim() && (
              <div className="rounded-xl border border-[#D4AF37]/35 bg-[#0B090A] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#E3D8CA]">
                  Coautor/a vinculado/a:{' '}
                  <strong className="text-[#D4AF37]">{project.coAuthorName}</strong>
                  <span className="text-[#9C8D80]"> · Correo protegido por privacidad</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject({
                      ...project,
                      coAuthorName: undefined,
                      coAuthorEmail: undefined,
                    })
                  }
                  className="text-[11px] text-[#C9BFAF] hover:text-red-300"
                >
                  Quitar coautor/a
                </button>
              </div>
            )}
            {coAuthorFeedback && (
              <p className="text-xs text-emerald-300">{coAuthorFeedback}</p>
            )}
          </section>
        </div>
      )}

      {subTab === 'escaleta' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={newSceneTitle}
              onChange={(e) => setNewSceneTitle(e.target.value)}
              placeholder="Escena / Capítulo"
              className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
            />
            <input
              type="text"
              value={newSceneSummary}
              onChange={(e) => setNewSceneSummary(e.target.value)}
              placeholder="Conflicto y objetivo de la escena"
              className="sm:col-span-2 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
            />
            <button
              onClick={() => {
                if (!newSceneTitle.trim()) return;
                const sc: SceneCard = {
                  id: `sc_${Date.now()}`,
                  chapterTitle: newSceneTitle.trim(),
                  summary: newSceneSummary.trim() || 'Escena en planificación.',
                  pov: authorName,
                  tension: 'Alta',
                  done: false,
                };
                onUpdateProject({ ...project, scenes: [...project.scenes, sc] });
                setNewSceneTitle('');
                setNewSceneSummary('');
              }}
              className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A]"
            >
              Agregar escena
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {project.scenes.map((sc) => (
              <div
                key={sc.id}
                className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#D4AF37] mb-1">
                    <span>POV: {sc.pov}</span>
                    <span>Tensión {sc.tension}</span>
                  </div>
                  <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                    {sc.chapterTitle}
                  </h4>
                  <p className="text-xs text-[#C9BFAF] mt-2 leading-relaxed">{sc.summary}</p>
                </div>
                <button
                  onClick={() =>
                    onUpdateProject({
                      ...project,
                      scenes: project.scenes.map((s) =>
                        s.id === sc.id ? { ...s, done: !s.done } : s,
                      ),
                    })
                  }
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium border ${
                    sc.done
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                      : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{sc.done ? 'Escena escrita' : 'Marcar completada'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'universo' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={newGlossaryTerm}
              onChange={(e) => setNewGlossaryTerm(e.target.value)}
              placeholder="Nombre o término"
              className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
            />
            <select
              value={newGlossaryCat}
              onChange={(e) => setNewGlossaryCat(e.target.value as GlossaryNote['category'])}
              className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
            >
              <option value="Lugar">Lugar</option>
              <option value="Linaje">Linaje</option>
              <option value="Magia / Regla">Magia / Regla</option>
              <option value="Objeto">Objeto</option>
            </select>
            <input
              type="text"
              value={newGlossaryDesc}
              onChange={(e) => setNewGlossaryDesc(e.target.value)}
              placeholder="Reglas o historia privada..."
              className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
            />
            <button
              onClick={() => {
                if (!newGlossaryTerm.trim()) return;
                onUpdateProject({
                  ...project,
                  glossary: [
                    ...project.glossary,
                    {
                      id: `gl_${Date.now()}`,
                      term: newGlossaryTerm.trim(),
                      category: newGlossaryCat,
                      description: newGlossaryDesc.trim() || 'Nota privada de universo.',
                    },
                  ],
                });
                setNewGlossaryTerm('');
                setNewGlossaryDesc('');
              }}
              className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A]"
            >
              Guardar nota
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {project.glossary.map((item) => (
              <div key={item.id} className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5">
                <p className="text-xs text-[#D4AF37] mb-1">{item.category}</p>
                <h4 className="font-display text-2xl font-semibold text-[#F5EFE6]">{item.term}</h4>
                <p className="text-xs text-[#C9BFAF] mt-2 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'versiones' && (
        <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Registro de Autoría e Historial de Versiones
              </h3>
              <p className="text-xs text-[#C9BFAF]">
                Cada versión guarda fecha, hora exacta y huella digital criptográfica contra plagios.
              </p>
            </div>
            <button
              onClick={handleCreateSnapshot}
              className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A]"
            >
              Registrar versión actual
            </button>
          </div>

          <div className="space-y-3">
            {project.versions.map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-[#2B141A] bg-[#0B090A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-medium text-[#F5EFE6]">{v.chapterTitle}</p>
                  <p className="text-xs text-[#A89A8E] mt-0.5 italic">«{v.excerpt}»</p>
                </div>
                <div className="text-right shrink-0 font-mono-tabular text-xs">
                  <p className="text-[#D4AF37]">{v.timestamp}</p>
                  <p className="text-[#9C8D80] mt-0.5">
                    {v.wordCount} pal. · {v.authorshipHash}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'estadisticas' && (
        <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] overflow-x-auto">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#3B161E] bg-[#190D11] text-xs text-[#C9BFAF]">
                <th className="py-3.5 px-4">Capítulo</th>
                <th className="py-3.5 px-4">Palabras</th>
                <th className="py-3.5 px-4">Tiempo est.</th>
                <th className="py-3.5 px-4">Lecturas</th>
                <th className="py-3.5 px-4">Subrayados</th>
                <th className="py-3.5 px-4">Comentarios</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#251116] text-sm font-mono-tabular">
              {project.chapters.map((ch) => {
                const words = ch.content.trim().split(/\s+/).filter(Boolean).length;
                const mins = Math.max(1, Math.round(words / 200));
                return (
                  <tr key={ch.id}>
                    <td className="py-3.5 px-4 font-sans text-[#F5EFE6]">{ch.title}</td>
                    <td className="py-3.5 px-4 text-[#C9BFAF]">{words}</td>
                    <td className="py-3.5 px-4 text-[#C9BFAF]">{mins} min</td>
                    <td className="py-3.5 px-4 text-[#D4AF37]">{ch.reads}</td>
                    <td className="py-3.5 px-4 text-[#F5EFE6]">{ch.highlightsCount}</td>
                    <td className="py-3.5 px-4 text-[#F5EFE6]">{ch.commentsCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'beta' && (
        <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-6 space-y-5">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Lectores Beta Privados
            </h3>
            <p className="text-xs text-[#C9BFAF]">
              Generá claves de acceso privado para compartir tu borrador antes del estreno público.
            </p>
          </div>

          <div className="flex gap-2 max-w-md">
            <input
              type="text"
              value={newBetaReader}
              onChange={(e) => setNewBetaReader(e.target.value)}
              placeholder="Nombre de tu lector o lectora beta"
              className="flex-1 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
            />
            <button
              onClick={() => {
                if (!newBetaReader.trim()) return;
                const invite: BetaInvite = {
                  id: `beta_${Date.now()}`,
                  readerName: newBetaReader.trim(),
                  accessCode: `BETA-NOCTA-${Math.floor(1000 + Math.random() * 9000)}`,
                  status: 'Activo',
                };
                onUpdateProject({
                  ...project,
                  betaInvites: [invite, ...project.betaInvites],
                });
                setNewBetaReader('');
              }}
              className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A]"
            >
              Generar acceso
            </button>
          </div>

          <div className="space-y-3">
            {project.betaInvites.map((b) => (
              <div key={b.id} className="rounded-xl border border-[#2B141A] bg-[#0B090A] p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F5EFE6]">{b.readerName}</span>
                  <span className="font-mono-tabular text-[#D4AF37]">{b.accessCode} · {b.status}</span>
                </div>
                {b.feedback && (
                  <p className="text-xs text-[#C9BFAF] italic">«{b.feedback}»</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'estreno' && activeChapter && (
        <div className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-6 space-y-5 max-w-2xl">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Publicación y Verificación Noctabooks
              </h3>
              <p className="text-xs text-[#C9BFAF] mt-1 leading-relaxed">
                Antes de publicar o programar <strong>{activeChapter.title}</strong>, confirmá tu autoría original y el sistema verificará las Leyes de Tolerancia Cero y derechos de autor.
              </p>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-[#D4AF37]/45 bg-[#0B090A] p-4 text-xs text-[#E3D8CA] cursor-pointer">
            <input
              type="checkbox"
              checked={publishCopyrightConfirmed}
              onChange={(e) => setPublishCopyrightConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
            />
            <span className="leading-relaxed">
              Declaro que este texto es de mi autoría original (o cuento con autorización expresa de coautoría), no infringe derechos de autor de terceros y <strong>no corresponde a libros copiados ni pirateados</strong>.
            </span>
          </label>

          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4 space-y-3">
              <p className="text-sm font-semibold text-[#F5EFE6]">Estreno Inmediato</p>
              <p className="text-xs text-[#A89A8E]">
                Se publica al instante en el catálogo de Inicio y notifica a tus seguidores y seguidoras.
              </p>
              <button
                disabled={moderating || !publishCopyrightConfirmed}
                onClick={() => handleModerateAndPublish('now')}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] disabled:opacity-50"
              >
                {moderating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{moderating ? 'Analizando texto...' : 'Publicar ahora'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4 space-y-3">
              <p className="text-sm font-semibold text-[#F5EFE6]">Programar Estreno</p>
              <input
                type="datetime-local"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-xs text-[#F5EFE6] font-mono-tabular"
              />
              <button
                disabled={moderating || !publishCopyrightConfirmed}
                onClick={() => handleModerateAndPublish('schedule')}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#5C1624] border border-[#D4AF37]/50 py-2.5 text-xs font-semibold text-[#F5EFE6] hover:bg-[#701B2D] disabled:opacity-50"
              >
                {moderating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4 text-[#D4AF37]" />}
                <span>Programar en Cronograma</span>
              </button>
            </div>
          </div>

          {moderationMessage && (
            <div
              className={`rounded-xl border p-4 text-xs ${
                moderationMessage.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                  : 'border-red-500/40 bg-red-950/40 text-red-200'
              }`}
            >
              {moderationMessage.text}
            </div>
          )}
        </div>
      )}

      {/* Modal Declaración de Autoría antes de importar PDF/DOCX/TXT */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/40 bg-[#140F11] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Importar Manuscrito Privado
              </h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-[#5C1624] bg-[#0B090A] p-3.5 text-xs text-[#E3D8CA] cursor-pointer">
              <input
                type="checkbox"
                checked={importCopyrightConfirmed}
                onChange={(e) => setImportCopyrightConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
              />
              <span className="leading-relaxed">
                Declaro que este manuscrito es de mi autoría original y <strong>no infringe derechos de autor ni corresponde a libros pirateados o copiados sin permiso</strong>.
              </span>
            </label>

            <label
              className={`flex flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors ${
                importCopyrightConfirmed
                  ? 'border-[#D4AF37]/60 bg-[#0B090A] cursor-pointer hover:bg-[#190D11]'
                  : 'border-[#3B161E] bg-[#0B090A]/50 opacity-55 cursor-not-allowed'
              }`}
            >
              <FileUp className="w-7 h-7 text-[#D4AF37] mb-2" />
              <span className="text-xs font-semibold text-[#F5EFE6]">
                {importing
                  ? 'Convirtiendo capítulos...'
                  : importCopyrightConfirmed
                    ? 'Elegir archivo PDF, DOCX, TXT o MD'
                    : 'Marcá la declaración de autoría arriba para importar'}
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md"
                onChange={handleImportBook}
                className="hidden"
                disabled={importing || !importCopyrightConfirmed}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
