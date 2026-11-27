import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Bell,
  Bold,
  BookOpen,
  Check,
  Copy,
  Crown,
  Eye,
  FileWarning,
  Heading2,
  Italic,
  KeyRound,
  List,
  Lock,
  Minus,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { INITIAL_PLATFORM_CONFIG } from '../data/seedData';
import { RichLegalText } from '../utils/richText';
import { CreatorAnalyticsWidget } from './CreatorAnalyticsWidget';
import type {
  AppNotification,
  FounderCode,
  ModerationReport,
  Novel,
  PlatformConfig,
  UserAccount,
} from '../types';

export type ReportQuickAction =
  | 'advertencia'
  | 'eliminar_contenido'
  | 'suspender_usuario'
  | 'resuelta';

interface CreatorPanelModalProps {
  creatorEmail: string;
  isPrimaryCreator: boolean;
  usersDirectory: UserAccount[];
  novels: Novel[];
  reports: ModerationReport[];
  founderCodes: FounderCode[];
  creatorNotifications: AppNotification[];
  platformConfig: PlatformConfig;
  onClose: () => void;
  onUpdateCreatorEmail: (email: string) => void;
  onToggleUserPlus: (userId: string) => void;
  onToggleUserFounder: (userId: string) => void;
  onToggleUserDelegation: (userId: string) => void;
  onToggleUserSuspend: (userId: string) => void;
  onToggleNovelFeatured: (novelId: string) => void;
  onRestoreCopyrightNovel: (novelId: string) => void;
  onDeleteNovel: (novelId: string) => void;
  onReportQuickAction: (reportId: string, action: ReportQuickAction) => void;
  onGenerateFounderCode: () => FounderCode;
  onUpdatePlatformConfig: (next: PlatformConfig, options?: { silent?: boolean }) => void;
  onClearTestData?: () => void;
  onSendGlobalPush?: (
    title: string,
    body: string,
  ) => Promise<{ ok: boolean; sentCount?: number; error?: string }>;
}

type CreatorTab =
  | 'usuarias'
  | 'codigos'
  | 'denuncias'
  | 'moderacion'
  | 'destacadas'
  | 'avisos'
  | 'configuracion';

export const CreatorPanelModal: React.FC<CreatorPanelModalProps> = ({
  creatorEmail,
  isPrimaryCreator,
  usersDirectory,
  novels,
  reports,
  founderCodes,
  creatorNotifications,
  platformConfig,
  onClose,
  onUpdateCreatorEmail,
  onToggleUserPlus,
  onToggleUserFounder,
  onToggleUserDelegation,
  onToggleUserSuspend,
  onToggleNovelFeatured,
  onRestoreCopyrightNovel,
  onDeleteNovel,
  onReportQuickAction,
  onGenerateFounderCode,
  onUpdatePlatformConfig,
  onClearTestData,
  onSendGlobalPush,
}) => {
  const [tab, setTab] = useState<CreatorTab>('usuarias');
  const [reportGroupFilter, setReportGroupFilter] = useState<'all' | 'chapter' | 'profile'>('all');
  const [emailInput, setEmailInput] = useState(creatorEmail);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [savedEmailMsg, setSavedEmailMsg] = useState(false);
  const [confirmClearTest, setConfirmClearTest] = useState(false);
  const [clearedTestMsg, setClearedTestMsg] = useState(false);

  useEffect(() => {
    setEmailInput(creatorEmail);
  }, [creatorEmail]);

  // Web Push broadcast state
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [pushSending, setPushSending] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  // Panel de Configuración de Creadora draft state + rich editor & autosave
  const [lawsTitleDraft, setLawsTitleDraft] = useState(platformConfig.lawsTitle);
  const [lawsTextDraft, setLawsTextDraft] = useState(platformConfig.lawsText);
  const [lawsConfirmDraft, setLawsConfirmDraft] = useState(platformConfig.lawsConfirmationLabel);
  const [maintenanceMsgDraft, setMaintenanceMsgDraft] = useState(platformConfig.maintenanceMessage);
  const [configSavedMsg, setConfigSavedMsg] = useState<string | null>(null);
  const [editorViewMode, setEditorViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastAutosavedAt, setLastAutosavedAt] = useState<string | null>(null);
  const lawsEditorRef = useRef<HTMLTextAreaElement>(null);

  const chapterReports = reports.filter((r) => r.targetType === 'chapter');
  const profileReports = reports.filter((r) => r.targetType === 'profile');
  const pendingReportsCount = reports.filter((r) => r.status === 'Pendiente').length;

  // Debounced autosave for Laws of Noctabooks & creator configuration
  useEffect(() => {
    const cleanTitle = lawsTitleDraft.trim() || INITIAL_PLATFORM_CONFIG.lawsTitle;
    const cleanText = lawsTextDraft.trim();
    const cleanConfirm = lawsConfirmDraft.trim() || INITIAL_PLATFORM_CONFIG.lawsConfirmationLabel;
    const cleanMaint = maintenanceMsgDraft.trim() || INITIAL_PLATFORM_CONFIG.maintenanceMessage;

    if (!cleanText) return;

    const hasChanges =
      cleanTitle !== platformConfig.lawsTitle ||
      cleanText !== platformConfig.lawsText ||
      cleanConfirm !== platformConfig.lawsConfirmationLabel ||
      cleanMaint !== platformConfig.maintenanceMessage;

    if (!hasChanges) return;

    setAutosaveStatus('saving');
    const timer = setTimeout(() => {
      onUpdatePlatformConfig(
        {
          ...platformConfig,
          lawsTitle: cleanTitle,
          lawsText: cleanText,
          lawsConfirmationLabel: cleanConfirm,
          maintenanceMessage: cleanMaint,
        },
        { silent: true },
      );
      setAutosaveStatus('saved');
      setLastAutosavedAt(
        new Date().toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      );
    }, 800);

    return () => clearTimeout(timer);
  }, [
    lawsTitleDraft,
    lawsTextDraft,
    lawsConfirmDraft,
    maintenanceMsgDraft,
    platformConfig,
    onUpdatePlatformConfig,
  ]);

  const applyRichFormat = (
    prefix: string,
    suffix = '',
    fallbackSample = 'texto legal',
    lineMode = false,
  ) => {
    const el = lawsEditorRef.current;
    if (!el) {
      setLawsTextDraft((prev) => `${prev}${prev.endsWith('\n') ? '' : '\n'}${prefix}${fallbackSample}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? lawsTextDraft.length;
    const end = el.selectionEnd ?? lawsTextDraft.length;
    const selected = lawsTextDraft.slice(start, end) || fallbackSample;

    const insertion = lineMode
      ? `${start > 0 && lawsTextDraft[start - 1] !== '\n' ? '\n' : ''}${prefix}${selected}${suffix}`
      : `${prefix}${selected}${suffix}`;

    const next = lawsTextDraft.slice(0, start) + insertion + lawsTextDraft.slice(end);
    setLawsTextDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + insertion.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1500);
    } catch {
      setCopiedCode(code);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-2 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-6xl rounded-2xl border border-[#D4AF37]/40 bg-[#0B090A] shadow-2xl flex flex-col max-h-[94vh] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#5C1624] bg-[#140F11]">
          <div>
            <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-semibold uppercase tracking-widest mb-1">
              <Crown className="w-4 h-4 fill-[#D4AF37]/30" />
              <span>Creador/a de Noctabooks · Panel Exclusivo</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
              Panel de Control de Administración
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {isPrimaryCreator ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!emailInput.trim()) return;
                  onUpdateCreatorEmail(emailInput.trim().toLowerCase());
                  setSavedEmailMsg(true);
                  setTimeout(() => setSavedEmailMsg(false), 1800);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Correo de creador/a"
                  className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none w-52"
                  title="Correo exclusivo del/de la Creador/a de Noctabooks"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3 py-1.5 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D] whitespace-nowrap"
                >
                  {savedEmailMsg ? 'Guardado' : 'Vincular correo'}
                </button>
              </form>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#0B090A] px-3 py-1.5 text-xs text-[#D4AF37]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Permiso delegado por el/la Creador/a
              </span>
            )}

            {isPrimaryCreator && onClearTestData && (
              <div className="flex items-center gap-2">
                {!confirmClearTest ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearTest(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-red-500/60 bg-red-950/70 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-900/80 whitespace-nowrap"
                    title="Eliminar obras, votos, salas y registros de testeo dejando los contadores en cero"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{clearedTestMsg ? 'Datos vaciados ✓' : 'Vaciar datos de prueba'}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 rounded-lg border border-red-500 bg-red-950/90 px-2.5 py-1">
                    <span className="text-[11px] text-red-100 whitespace-nowrap">¿Vaciar todo a 0?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearTestData();
                        setConfirmClearTest(false);
                        setClearedTestMsg(true);
                        setTimeout(() => setClearedTestMsg(false), 3000);
                      }}
                      className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-500 whitespace-nowrap"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearTest(false)}
                      className="rounded border border-red-500/40 px-2 py-1 text-[11px] text-red-200 hover:bg-red-900/40"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={onClose}
              className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
              aria-label="Cerrar panel de creador/a"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-[#3B161E] bg-[#100B0D] overflow-x-auto">
          {[
            { id: 'usuarias', label: `Usuarios/as y Roles (${usersDirectory.length})`, icon: Users, primaryOnly: false },
            { id: 'codigos', label: `Códigos de Autores Fundadores (${founderCodes.length})`, icon: KeyRound, primaryOnly: true },
            {
              id: 'denuncias',
              label: `Gestión de Denuncias (${pendingReportsCount > 0 ? `${pendingReportsCount} pend.` : reports.length})`,
              icon: ShieldAlert,
              primaryOnly: false,
            },
            { id: 'moderacion', label: `Moderar Novelas (${novels.length})`, icon: BookOpen, primaryOnly: false },
            { id: 'destacadas', label: 'Secciones Destacadas', icon: Star, primaryOnly: false },
            { id: 'avisos', label: `Avisos y Push (${creatorNotifications.length})`, icon: Bell, primaryOnly: false },
            { id: 'configuracion', label: 'Configuración de Creador/a', icon: Settings, primaryOnly: true },
          ]
            .filter((item) => isPrimaryCreator || !item.primaryOnly)
            .map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as CreatorTab)}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                      : 'border border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <CreatorAnalyticsWidget novels={novels} />

          {/* Tab 1: Usuarias & Botón Activar/Quitar Noctabooks Plus */}
          {tab === 'usuarias' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                    Gestión de Usuarios, Usuarias y Noctabooks Plus
                  </h3>
                  <p className="text-xs text-[#C9BFAF]">
                    Activá o desactivá Noctabooks Plus gratis con un clic al lado de cada persona, otorgá insignia de Autor/a Fundador/a o moderá cuentas.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] overflow-x-auto">
                <table className="w-full min-w-[780px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#3B161E] bg-[#190D11] text-xs text-[#C9BFAF]">
                      <th className="py-3.5 px-4">Usuario / Usuaria</th>
                      <th className="py-3.5 px-4">Insignias</th>
                      <th className="py-3.5 px-4">Noctabooks Plus</th>
                      <th className="py-3.5 px-4">Acciones de Creador/a</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#251116] text-xs">
                    {usersDirectory.map((u, idx) => (
                      <tr key={`${u.id}_${u.email}_${idx}`} className="hover:bg-[#1B1014]">
                        <td className="py-3.5 px-4">
                          <p className="text-sm font-semibold text-[#F5EFE6]">{u.name}</p>
                          <p className="text-[#9C8D80] font-mono-tabular">{u.email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            {u.isCreator && (
                              <span className="inline-flex items-center gap-1 text-[#D4AF37] font-semibold">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Creador/a de Noctabooks
                              </span>
                            )}
                            {u.hasAdminDelegation && !u.isCreator && (
                              <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                                <UserCheck className="w-3.5 h-3.5" />
                                Moderador/a delegado/a
                              </span>
                            )}
                            {u.isFounder && !u.isCreator && (
                              <span className="inline-flex items-center gap-1 text-[#D4AF37]">
                                <Crown className="w-3.5 h-3.5" />
                                Autor/a Fundador/a
                              </span>
                            )}
                            {!u.isFounder && !u.isCreator && !u.hasAdminDelegation && (
                              <span className="text-[#9C8D80]">Lector/a y Escritor/a</span>
                            )}
                            {u.suspended && (
                              <span className="text-red-400 font-semibold">· Suspendido/a</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {isPrimaryCreator ? (
                            <button
                              onClick={() => onToggleUserPlus(u.id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                                u.hasPlus
                                  ? 'bg-[#D4AF37] text-[#0B090A] hover:bg-[#E0BE4C]'
                                  : 'border border-[#D4AF37]/50 bg-[#5C1624] text-[#F5EFE6] hover:bg-[#701B2D]'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>
                                {u.hasPlus ? 'Quitar Noctabooks Plus' : 'Activar Noctabooks Plus'}
                              </span>
                            </button>
                          ) : (
                            <span className="text-[#C9BFAF]">
                              {u.hasPlus ? 'Plus activo' : 'Gratuito'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            {!u.isCreator && (
                              <>
                                {isPrimaryCreator && (
                                  <>
                                    <button
                                      onClick={() => onToggleUserFounder(u.id)}
                                      className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-xs text-[#C9BFAF] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                                    >
                                      {u.isFounder ? 'Quitar Fundador/a' : 'Hacer Fundador/a'}
                                    </button>
                                    <button
                                      onClick={() => onToggleUserDelegation(u.id)}
                                      className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                                        u.hasAdminDelegation
                                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                                          : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]'
                                      }`}
                                    >
                                      {u.hasAdminDelegation ? 'Quitar permiso moderación' : 'Delegar moderación'}
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => onToggleUserSuspend(u.id)}
                                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs ${
                                    u.suspended
                                      ? 'border-emerald-500/40 text-emerald-300'
                                      : 'border-red-500/40 text-red-300 hover:bg-red-950/30'
                                  }`}
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>{u.suspended ? 'Reactivar' : 'Suspender'}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 2: Generador de Códigos de Fundadores */}
          {tab === 'codigos' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                    Generador de Códigos de Escritores y Escritoras Fundadores
                  </h3>
                  <p className="text-xs text-[#C9BFAF] mt-1">
                    Creá códigos únicos (ej. NOCTA-FUND-XXXX) para enviar por mensaje. Al canjearlo en su perfil, el escritor o escritora recibe automáticamente la insignia dorada y aparece en Inicio.
                  </p>
                </div>
                <button
                  onClick={onGenerateFounderCode}
                  className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Generar código de Autor/a Fundador/a</span>
                </button>
              </div>

              {founderCodes.length === 0 ? (
                <div className="rounded-xl border border-[#3B161E] bg-[#140F11] p-6 text-center text-xs text-[#C9BFAF]">
                  No hay códigos de Autor/a Fundador/a generados todavía. Tocá «Generar código de Autor/a Fundador/a» cuando quieras otorgar una insignia dorada.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {founderCodes.map((fc) => (
                    <div
                      key={fc.id}
                      className="rounded-xl border border-[#3B161E] bg-[#140F11] p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-mono-tabular text-base font-semibold text-[#D4AF37]">
                          {fc.code}
                        </p>
                        <p className="text-[11px] text-[#9C8D80] mt-0.5">
                          Creado: {fc.createdAt}
                        </p>
                        {fc.redeemedByName ? (
                          <p className="text-xs text-emerald-300 mt-1">
                            Canjeado por {fc.redeemedByName} ({fc.redeemedAt})
                          </p>
                        ) : (
                          <p className="text-xs text-[#C9BFAF] mt-1">Disponible para entregar</p>
                        )}
                      </div>
                      <button
                        onClick={() => handleCopy(fc.code)}
                        className="flex items-center gap-1.5 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6] hover:border-[#D4AF37]"
                      >
                        {copiedCode === fc.code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Gestión de Denuncias agrupadas por tipo (Capítulo vs. Perfil) */}
          {tab === 'denuncias' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                    Gestión de Denuncias
                  </h3>
                  <p className="text-xs text-[#C9BFAF] mt-1">
                    Reportes agrupados por tipo (Capítulo vs. Perfil) con acciones rápidas de resolución en un solo clic.
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-[#3B161E] bg-[#140F11] p-1">
                  {[
                    { id: 'all', label: `Todos (${reports.length})` },
                    { id: 'chapter', label: `Capítulos (${chapterReports.length})` },
                    { id: 'profile', label: `Perfiles (${profileReports.length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReportGroupFilter(f.id as 'all' | 'chapter' | 'profile')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        reportGroupFilter === f.id
                          ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                          : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {(reportGroupFilter === 'all' || reportGroupFilter === 'chapter') && (
                  <section className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#251116] pb-3">
                      <div className="flex items-center gap-2 text-[#D4AF37]">
                        <FileWarning className="w-4 h-4" />
                        <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                          Reportes de Capítulos
                        </h4>
                      </div>
                      <span className="font-mono-tabular text-xs text-[#C9BFAF]">
                        {chapterReports.length} reporte(s)
                      </span>
                    </div>

                    {chapterReports.length === 0 ? (
                      <p className="text-xs text-[#9C8D80]">Sin denuncias de capítulos registradas.</p>
                    ) : (
                      <div className="space-y-3">
                        {chapterReports.map((rep) => (
                          <article
                            key={rep.id}
                            className="rounded-xl border border-[#2B141A] bg-[#0B090A] p-4 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2 text-xs">
                              <div>
                                <p className="font-semibold text-[#D4AF37]">{rep.targetTitle}</p>
                                <p className="text-[11px] text-[#9C8D80] font-mono-tabular mt-0.5">
                                  Tipo: Capítulo · {rep.createdAt}
                                </p>
                              </div>
                              <span
                                className={`text-[11px] font-semibold whitespace-nowrap ${
                                  rep.status === 'Pendiente'
                                    ? 'text-amber-300'
                                    : rep.status === 'Usuario suspendido' || rep.status === 'Contenido eliminado'
                                      ? 'text-red-300'
                                      : 'text-emerald-300'
                                }`}
                              >
                                {rep.status}
                              </span>
                            </div>

                            <p className="text-xs leading-relaxed text-[#E3D8CA]">{rep.reason}</p>
                            <p className="text-[11px] text-[#9C8D80]">
                              Denunciante: <span className="font-mono-tabular">{rep.reporterEmail}</span>
                            </p>
                            {rep.actionNote && (
                              <p className="text-[11px] text-[#D4AF37]">{rep.actionNote}</p>
                            )}

                            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#1D0E12]">
                              <button
                                type="button"
                                onClick={() => onReportQuickAction(rep.id, 'advertencia')}
                                className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#140F11] px-2.5 py-1.5 text-[11px] font-medium text-[#D4AF37] hover:bg-[#5C1624]/40"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Advertencia interna</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onReportQuickAction(rep.id, 'eliminar_contenido')}
                                className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-[#5C1624] px-2.5 py-1.5 text-[11px] font-medium text-red-100 hover:bg-[#701B2D]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Eliminar contenido</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onReportQuickAction(rep.id, 'suspender_usuario')}
                                className="flex items-center gap-1.5 rounded-lg border border-red-500/60 bg-red-950/50 px-2.5 py-1.5 text-[11px] font-medium text-red-200 hover:bg-red-900/60"
                              >
                                <UserX className="w-3.5 h-3.5" />
                                <span>Suspender usuario</span>
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {(reportGroupFilter === 'all' || reportGroupFilter === 'profile') && (
                  <section className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#251116] pb-3">
                      <div className="flex items-center gap-2 text-[#D4AF37]">
                        <Users className="w-4 h-4" />
                        <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                          Reportes de Perfiles
                        </h4>
                      </div>
                      <span className="font-mono-tabular text-xs text-[#C9BFAF]">
                        {profileReports.length} reporte(s)
                      </span>
                    </div>

                    {profileReports.length === 0 ? (
                      <p className="text-xs text-[#9C8D80]">Sin denuncias de perfiles registradas.</p>
                    ) : (
                      <div className="space-y-3">
                        {profileReports.map((rep) => (
                          <article
                            key={rep.id}
                            className="rounded-xl border border-[#2B141A] bg-[#0B090A] p-4 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2 text-xs">
                              <div>
                                <p className="font-semibold text-[#D4AF37]">{rep.targetTitle}</p>
                                <p className="text-[11px] text-[#9C8D80] font-mono-tabular mt-0.5">
                                  Tipo: Perfil · {rep.createdAt}
                                </p>
                              </div>
                              <span
                                className={`text-[11px] font-semibold whitespace-nowrap ${
                                  rep.status === 'Pendiente'
                                    ? 'text-amber-300'
                                    : rep.status === 'Usuario suspendido' || rep.status === 'Contenido eliminado'
                                      ? 'text-red-300'
                                      : 'text-emerald-300'
                                }`}
                              >
                                {rep.status}
                              </span>
                            </div>

                            <p className="text-xs leading-relaxed text-[#E3D8CA]">{rep.reason}</p>
                            <p className="text-[11px] text-[#9C8D80]">
                              Denunciante: <span className="font-mono-tabular">{rep.reporterEmail}</span>
                            </p>
                            {rep.actionNote && (
                              <p className="text-[11px] text-[#D4AF37]">{rep.actionNote}</p>
                            )}

                            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#1D0E12]">
                              <button
                                type="button"
                                onClick={() => onReportQuickAction(rep.id, 'advertencia')}
                                className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#140F11] px-2.5 py-1.5 text-[11px] font-medium text-[#D4AF37] hover:bg-[#5C1624]/40"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Advertencia interna</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onReportQuickAction(rep.id, 'eliminar_contenido')}
                                className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-[#5C1624] px-2.5 py-1.5 text-[11px] font-medium text-red-100 hover:bg-[#701B2D]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Eliminar contenido</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onReportQuickAction(rep.id, 'suspender_usuario')}
                                className="flex items-center gap-1.5 rounded-lg border border-red-500/60 bg-red-950/50 px-2.5 py-1.5 text-[11px] font-medium text-red-200 hover:bg-red-900/60"
                              >
                                <UserX className="w-3.5 h-3.5" />
                                <span>Suspender usuario</span>
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>
          )}

          {/* Tab 4: Moderar Novelas Publicadas */}
          {tab === 'moderacion' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  Moderar Novelas Publicadas y Copyright
                </h3>
                <p className="text-xs text-[#C9BFAF]">
                  Las obras denunciadas por infracción de copyright se ocultan preventivamente del catálogo hasta tu revisión. Podés restaurarlas o retirarlas definitivamente.
                </p>
              </div>
              {novels.length === 0 ? (
                <div className="rounded-xl border border-[#3B161E] bg-[#140F11] p-6 text-center text-xs text-[#C9BFAF]">
                  0 novelas publicadas en el catálogo. Cuando los Escritores y Escritoras Fundadores publiquen sus historias aparecerán aquí para moderación.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {novels.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        n.copyrightHidden
                          ? 'border-amber-500/60 bg-amber-950/20'
                          : 'border-[#3B161E] bg-[#140F11]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-display text-xl font-semibold text-[#F5EFE6] truncate">
                          {n.title}
                        </p>
                        <p className="text-xs text-[#C9BFAF]">
                          {n.authorName} · {n.category} · {n.chapters.length} cap.
                        </p>
                        {n.copyrightHidden && (
                          <p className="text-[11px] text-amber-300 font-semibold mt-1">
                            Oculta preventivamente por denuncia de copyright
                            {n.copyrightReportReason ? `: ${n.copyrightReportReason}` : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {n.copyrightHidden && (
                          <button
                            type="button"
                            onClick={() => onRestoreCopyrightNovel(n.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-950/30 px-3 py-1.5 text-xs text-emerald-200 hover:bg-emerald-900/50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restaurar obra</span>
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteNovel(n.id)}
                          className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-[#0B090A] px-3 py-1.5 text-xs text-red-300 hover:bg-red-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar definitivamente</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Editar Secciones Destacadas */}
          {tab === 'destacadas' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  Editar Secciones Destacadas en Inicio
                </h3>
                <p className="text-xs text-[#C9BFAF]">
                  Elegí qué novelas aparecen destacadas prioritariamente en la portada de Explorar.
                </p>
              </div>
              {novels.length === 0 ? (
                <div className="rounded-xl border border-[#3B161E] bg-[#140F11] p-6 text-center text-xs text-[#C9BFAF]">
                  0 novelas disponibles para destacar por el momento.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {novels.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-[#3B161E] bg-[#140F11] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BookOpen className="w-5 h-5 text-[#D4AF37] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F5EFE6] truncate">{n.title}</p>
                          <p className="text-xs text-[#C9BFAF] truncate">{n.authorName}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => onToggleNovelFeatured(n.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                          n.isFeatured
                            ? 'bg-[#D4AF37] text-[#0B090A]'
                            : 'border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                        }`}
                      >
                        {n.isFeatured ? 'Destacada en Inicio' : 'Destacar'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 5: Notificaciones Directas para la Creadora + Envío Web Push Global */}
          {tab === 'avisos' && (
            <div className="space-y-5">
              {onSendGlobalPush && isPrimaryCreator && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!pushTitle.trim() || !pushBody.trim()) return;
                    setPushSending(true);
                    setPushFeedback(null);
                    const res = await onSendGlobalPush(pushTitle.trim(), pushBody.trim());
                    setPushSending(false);
                    if (res.ok) {
                      setPushFeedback(
                        `Notificación Web Push enviada (${res.sentCount ?? 0} dispositivo(s) suscripto(s)).`,
                      );
                      setPushTitle('');
                      setPushBody('');
                    } else {
                      setPushFeedback(res.error || 'No se pudo enviar el aviso Push.');
                    }
                  }}
                  className="rounded-2xl border border-[#D4AF37]/40 bg-[#140F11] p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-[#D4AF37]">
                    <Bell className="w-4 h-4" />
                    <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                      Enviar Aviso Web Push a Usuarios y Usuarias (incluso con la app cerrada)
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={pushTitle}
                      onChange={(e) => setPushTitle(e.target.value)}
                      placeholder="Título del aviso (ej. Nuevo capítulo destacado)"
                      className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
                      required
                    />
                    <input
                      type="text"
                      value={pushBody}
                      onChange={(e) => setPushBody(e.target.value)}
                      placeholder="Mensaje breve para el dispositivo..."
                      className="sm:col-span-2 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
                      required
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#9C8D80]">
                      {pushFeedback || 'Solo el/la Creador/a autorizado/a puede emitir avisos Push globales.'}
                    </span>
                    <button
                      type="submit"
                      disabled={pushSending}
                      className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{pushSending ? 'Enviando Push...' : 'Enviar Web Push'}</span>
                    </button>
                  </div>
                </form>
              )}

              <div>
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  Avisos Directos de Plataforma
                </h3>
                <p className="text-xs text-[#C9BFAF]">
                  Registro en tiempo real de nuevos usuarios y usuarias, capítulos publicados, postulaciones a Autor/a Fundador/a y denuncias.
                </p>
              </div>
              <div className="space-y-2.5">
                {creatorNotifications.length === 0 ? (
                  <div className="rounded-xl border border-[#3B161E] bg-[#140F11] p-6 text-center text-xs text-[#C9BFAF]">
                    Sin avisos registrados todavía. Aquí aparecerán en tiempo real las nuevas cuentas +18, publicaciones y denuncias.
                  </div>
                ) : (
                  creatorNotifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-[#3B161E] bg-[#140F11] p-4 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#D4AF37]">{n.title}</p>
                        <p className="text-xs text-[#F5EFE6] mt-1">{n.detail}</p>
                      </div>
                      <span className="text-[11px] text-[#9C8D80] shrink-0">{n.timeAgo}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tab 6: Panel de Configuración de Creadora (Exclusivo Creadora Principal) */}
          {tab === 'configuracion' && isPrimaryCreator && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  Panel de Configuración de Creador/a
                </h3>
                <p className="text-xs text-[#C9BFAF] mt-1">
                  Controlá el acceso de registro público (Modo mantenimiento) y editá el texto legal obligatorio de las Leyes de Noctabooks.
                </p>
              </div>

              {/* Control de Registro Público / Modo Mantenimiento */}
              <div className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-semibold uppercase tracking-wider mb-1">
                      {platformConfig.publicRegistrationEnabled ? (
                        <Unlock className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                      <span>
                        {platformConfig.publicRegistrationEnabled
                          ? 'Registro Público Activo'
                          : 'Modo Mantenimiento Activado'}
                      </span>
                    </div>
                    <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                      Registro público de nuevos escritores, escritoras y lectores
                    </h4>
                    <p className="text-xs text-[#C9BFAF] mt-0.5">
                      Al activar el Modo Mantenimiento, solo tu cuenta de Creador/a podrá ingresar mientras pausás nuevas altas públicas.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextEnabled = !platformConfig.publicRegistrationEnabled;
                      onUpdatePlatformConfig({
                        ...platformConfig,
                        publicRegistrationEnabled: nextEnabled,
                        maintenanceMessage: maintenanceMsgDraft.trim() || platformConfig.maintenanceMessage,
                      });
                      setConfigSavedMsg(
                        nextEnabled
                          ? 'Registro público activado nuevamente.'
                          : 'Modo mantenimiento activado: registro público pausado.',
                      );
                      setTimeout(() => setConfigSavedMsg(null), 2500);
                    }}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      platformConfig.publicRegistrationEnabled
                        ? 'border border-red-500/50 bg-[#5C1624] text-[#F5EFE6] hover:bg-[#701B2D]'
                        : 'bg-[#D4AF37] text-[#0B090A] hover:bg-[#E0BE4C]'
                    }`}
                  >
                    {platformConfig.publicRegistrationEnabled ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Activar Modo Mantenimiento (Pausar registro)</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4" />
                        <span>Reactivar Registro Público</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Mensaje visible durante el Modo Mantenimiento
                  </label>
                  <input
                    type="text"
                    value={maintenanceMsgDraft}
                    onChange={(e) => setMaintenanceMsgDraft(e.target.value)}
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Editor Rico de Leyes de Noctabooks con Autoguardado */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!lawsTextDraft.trim()) return;
                  onUpdatePlatformConfig({
                    ...platformConfig,
                    lawsTitle: lawsTitleDraft.trim() || INITIAL_PLATFORM_CONFIG.lawsTitle,
                    lawsText: lawsTextDraft.trim(),
                    lawsConfirmationLabel:
                      lawsConfirmDraft.trim() || INITIAL_PLATFORM_CONFIG.lawsConfirmationLabel,
                    maintenanceMessage:
                      maintenanceMsgDraft.trim() || INITIAL_PLATFORM_CONFIG.maintenanceMessage,
                  });
                  setAutosaveStatus('saved');
                  setConfigSavedMsg('Leyes de Noctabooks y configuración guardadas.');
                  setTimeout(() => setConfigSavedMsg(null), 2500);
                }}
                className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[#D4AF37]">
                    <ShieldCheck className="w-5 h-5" />
                    <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                      Editor Rico de las «Leyes de Noctabooks»
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono-tabular text-[#C9BFAF]">
                      {autosaveStatus === 'saving'
                        ? 'Autoguardando...'
                        : autosaveStatus === 'saved' && lastAutosavedAt
                          ? `Autoguardado ✓ · ${lastAutosavedAt}`
                          : 'Autoguardado activo'}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setLawsTitleDraft(INITIAL_PLATFORM_CONFIG.lawsTitle);
                        setLawsTextDraft(INITIAL_PLATFORM_CONFIG.lawsText);
                        setLawsConfirmDraft(INITIAL_PLATFORM_CONFIG.lawsConfirmationLabel);
                        setMaintenanceMsgDraft(INITIAL_PLATFORM_CONFIG.maintenanceMessage);
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-1.5 text-xs text-[#C9BFAF] hover:border-[#D4AF37] hover:text-[#F5EFE6]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restaurar texto base</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Título de la cláusula legal
                  </label>
                  <input
                    type="text"
                    value={lawsTitleDraft}
                    onChange={(e) => setLawsTitleDraft(e.target.value)}
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>

                {/* Rich Text Toolbar + Mode Switcher */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs text-[#C9BFAF]">
                      Texto legal obligatorio que aceptan los usuarios y usuarias al registrarse (autoguardado)
                    </label>
                    <div className="inline-flex rounded-lg border border-[#3B161E] bg-[#0B090A] p-0.5 text-[11px]">
                      {[
                        { id: 'split', label: 'Dividida' },
                        { id: 'edit', label: 'Editar' },
                        { id: 'preview', label: 'Vista previa' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setEditorViewMode(m.id as 'split' | 'edit' | 'preview')}
                          className={`rounded-md px-2.5 py-1 transition-colors ${
                            editorViewMode === m.id
                              ? 'bg-[#5C1624] text-[#D4AF37] font-semibold'
                              : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Formatting Toolbar */}
                  <div className="flex flex-wrap items-center gap-1.5 rounded-t-xl border border-[#3B161E] bg-[#190E12] px-3 py-2">
                    <button
                      type="button"
                      onClick={() => applyRichFormat('**', '**', 'tolerancia cero')}
                      className="flex items-center gap-1 rounded-md border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-[11px] text-[#E3D8CA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                      title="Negrita"
                    >
                      <Bold className="w-3.5 h-3.5" />
                      <span>Negrita</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyRichFormat('*', '*', 'cláusula editorial')}
                      className="flex items-center gap-1 rounded-md border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-[11px] text-[#E3D8CA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                      title="Cursiva"
                    >
                      <Italic className="w-3.5 h-3.5" />
                      <span>Cursiva</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyRichFormat('## ', '', 'Artículo', true)}
                      className="flex items-center gap-1 rounded-md border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-[11px] text-[#E3D8CA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                      title="Subtítulo"
                    >
                      <Heading2 className="w-3.5 h-3.5" />
                      <span>Subtítulo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyRichFormat('- ', '', 'Prohibición expresa...', true)}
                      className="flex items-center gap-1 rounded-md border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-[11px] text-[#E3D8CA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                      title="Viñeta"
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Lista</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applyRichFormat('> ', '', 'Incumplir esta norma implica suspensión inmediata.', true)
                      }
                      className="flex items-center gap-1 rounded-md border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-[11px] text-[#E3D8CA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                      title="Cláusula destacada"
                    >
                      <Quote className="w-3.5 h-3.5" />
                      <span>Cláusula destacada</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyRichFormat('---', '', '', true)}
                      className="flex items-center gap-1 rounded-md border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-[11px] text-[#E3D8CA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                      title="Separador"
                    >
                      <Minus className="w-3.5 h-3.5" />
                      <span>Separador</span>
                    </button>
                  </div>

                  {/* Editor + Live Preview Grid */}
                  <div
                    className={`grid gap-3 ${
                      editorViewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {editorViewMode !== 'preview' && (
                      <textarea
                        ref={lawsEditorRef}
                        rows={7}
                        value={lawsTextDraft}
                        onChange={(e) => setLawsTextDraft(e.target.value)}
                        className="w-full rounded-b-xl lg:rounded-xl border border-[#3B161E] bg-[#0B090A] p-3.5 text-xs leading-relaxed text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                        required
                      />
                    )}

                    {editorViewMode !== 'edit' && (
                      <div className="rounded-xl border border-[#5C1624] bg-[#1C0B10] p-4 space-y-2">
                        <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#D4AF37]">
                          <span className="inline-flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5" />
                            Vista previa en Registro (+18)
                          </span>
                          <span className="font-mono-tabular text-[#9C8D80]">
                            {lawsTextDraft.trim().split(/\s+/).filter(Boolean).length} palabras
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#F5EFE6]">{lawsTitleDraft}</p>
                        <RichLegalText text={lawsTextDraft} />
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Texto de la casilla de aceptación (+18)
                  </label>
                  <input
                    type="text"
                    value={lawsConfirmDraft}
                    onChange={(e) => setLawsConfirmDraft(e.target.value)}
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {configSavedMsg ? (
                    <span className="text-xs text-emerald-300">{configSavedMsg}</span>
                  ) : (
                    <span className="text-[11px] text-[#9C8D80]">
                      Cada cambio en el texto legal se autoguarda y actualiza en vivo el formulario de Registro.
                    </span>
                  )}

                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar y notificar</span>
                  </button>
                </div>
              </form>

              {onClearTestData && (
                <div className="rounded-2xl border border-red-500/45 bg-red-950/20 p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 text-red-300 text-xs font-semibold uppercase tracking-wider mb-1">
                      <Trash2 className="w-4 h-4" />
                      <span>Limpieza de Lanzamiento y Testeo</span>
                    </div>
                    <h4 className="font-display text-xl font-semibold text-[#F5EFE6]">
                      Vaciar datos de prueba
                    </h4>
                    <p className="text-xs text-[#C9BFAF] mt-1">
                      Eliminá todas las novelas, votos, reseñas, listas, denuncias, rachas de prueba y cuentas de testeo para dejar los contadores en 0 (conservando únicamente tu cuenta de Creador/a y la configuración legal).
                    </p>
                  </div>

                  {!confirmClearTest ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearTest(true)}
                      className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-500 whitespace-nowrap"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{clearedTestMsg ? 'Datos de prueba vaciados ✓' : 'Vaciar datos de prueba'}</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-red-200">
                        ¿Confirmás vaciar todos los datos a 0?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearTestData();
                          setConfirmClearTest(false);
                          setClearedTestMsg(true);
                          setTimeout(() => setClearedTestMsg(false), 3000);
                        }}
                        className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
                      >
                        Sí, vaciar todo a 0
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearTest(false)}
                        className="rounded-lg border border-red-500/40 bg-[#0B090A] px-3 py-2 text-xs text-red-200 hover:bg-red-950/40"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
