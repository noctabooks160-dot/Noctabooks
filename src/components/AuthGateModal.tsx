import React, { useEffect, useState } from 'react';
import {
  Ban,
  BookOpen,
  Crown,
  Eye,
  EyeOff,
  Feather,
  Gift,
  KeyRound,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { generateReferralCode, INITIAL_PLATFORM_CONFIG } from '../data/seedData';
import type { PlatformConfig, UserAccount } from '../types';
import { RichLegalText } from '../utils/richText';
import { getSuspendedRecordLocal, markSuspendedLocal } from '../utils/storage';

interface AuthGateModalProps {
  suspendedInfo: { reason: string; law: string } | null;
  platformConfig?: PlatformConfig;
  creatorEmail?: string;
  onAuthenticated: (
    user: UserAccount,
    referralCodeUsed?: string,
    verifiedCreatorToken?: string,
  ) => void;
  onClose?: () => void;
  canDismiss?: boolean;
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({
  suspendedInfo,
  platformConfig = INITIAL_PLATFORM_CONFIG,
  creatorEmail = 'evelincazanda@gmail.com',
  onAuthenticated,
  onClose,
  canDismiss = false,
}) => {
  const [authMode, setAuthMode] = useState<'reader' | 'creator'>('reader');

  // Reader / Writer registration fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [referralInput, setReferralInput] = useState(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('ref') || '').trim().toUpperCase();
  });
  const [acceptedLaws, setAcceptedLaws] = useState(false);
  const [acceptedCopyright, setAcceptedCopyright] = useState(false);

  // Creator login / first-run claim fields
  const [creatorEmailInput, setCreatorEmailInput] = useState('');
  const [creatorPasscode, setCreatorPasscode] = useState('');
  const [creatorPasscodeConfirm, setCreatorPasscodeConfirm] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [creatorNeedsSetup, setCreatorNeedsSetup] = useState<boolean | null>(null);
  const [checkingCreatorStatus, setCheckingCreatorStatus] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isAuthorizedCreatorEmail = (candidate: string) => {
    const clean = candidate.trim().toLowerCase();
    return (
      clean === creatorEmail.toLowerCase() ||
      clean === 'evelincazanda@gmail.com' ||
      clean === 'milagrosmarques6@gmail.com'
    );
  };

  useEffect(() => {
    if (authMode !== 'creator') return;
    let active = true;
    setCheckingCreatorStatus(true);
    fetch('/api/auth/creator-status')
      .then((res) => res.json())
      .then((data: { needsSetup?: boolean }) => {
        if (!active) return;
        setCreatorNeedsSetup(Boolean(data.needsSetup));
      })
      .catch(() => {
        if (!active) return;
        setCreatorNeedsSetup(false);
      })
      .finally(() => {
        if (active) setCheckingCreatorStatus(false);
      });
    return () => {
      active = false;
    };
  }, [authMode]);

  const isMaintenanceBlocked = !platformConfig.publicRegistrationEnabled;
  const emailIsReservedForCreator = isAuthorizedCreatorEmail(email);

  if (suspendedInfo) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B090A]/95 backdrop-blur-md p-4">
        <div className="w-full max-w-lg rounded-2xl border border-[#8E2438] bg-[#160B0E] p-8 shadow-2xl text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#5C1624]">
            <Ban className="w-7 h-7 text-[#D4AF37]" />
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#F5EFE6] mb-2">
            Cuenta Cerrada Permanentemente
          </h2>
          <p className="text-sm text-[#D4AF37] font-medium mb-4">
            {suspendedInfo.law}
          </p>
          <p className="text-sm leading-relaxed text-[#C9BFAF] mb-6">
            {suspendedInfo.reason}
          </p>
          <div className="rounded-xl border border-[#5C1624] bg-[#0B090A] p-4 text-xs text-[#A89A8E]">
            El acceso a Noctabooks ha quedado bloqueado de forma definitiva por incumplimiento de las Leyes de Tolerancia Cero.
          </div>
        </div>
      </div>
    );
  }

  const handleReaderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (isAuthorizedCreatorEmail(cleanEmail)) {
      setError(
        'Esta dirección pertenece a la cuenta de Creador/a. Ingresá desde la pestaña «Acceso Creador/a» con tu contraseña o código secreto.',
      );
      return;
    }

    if (!platformConfig.publicRegistrationEnabled) {
      setError(platformConfig.maintenanceMessage);
      return;
    }

    const localSuspended = getSuspendedRecordLocal(email);
    if (localSuspended) {
      setError(`Cuenta bloqueada permanentemente: ${localSuspended.reason}`);
      return;
    }

    if (!name.trim() || !email.trim() || !dob) {
      setError('Completá tu seudónimo, correo y fecha de nacimiento.');
      return;
    }

    const birth = new Date(dob);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
    if (Number.isNaN(age) || age < 18) {
      setError('Debés ser mayor de 18 años para registrarte en Noctabooks.');
      return;
    }

    if (!acceptedLaws) {
      setError('Debés aceptar las Leyes de Noctabooks antes de ingresar.');
      return;
    }

    if (!acceptedCopyright) {
      setError(
        'Debés declarar que tus textos son originales y no infringen derechos de autor (copyright).',
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, dob, acceptedLaws, acceptedCopyright }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.suspended) {
          markSuspendedLocal(email, data.reason || 'Infracción grave', 'Leyes de Noctabooks');
        }
        setError(data.error || 'No se pudo completar el registro.');
        setLoading(false);
        return;
      }

      const cleanReferral = referralInput.trim().toUpperCase() || undefined;
      onAuthenticated(
        {
          ...data.user,
          isCreator: false,
          acceptedCopyrightDeclaration: true,
          bio: 'Lector/a nocturno/a y escritor/a en Noctabooks. Amante del misterio, el terciopelo y los manuscritos sin tregua.',
          themePreference: 'obsidiana',
          referralCode: generateReferralCode(name.trim()),
          referredByCode: cleanReferral,
          referredEmails: [],
        },
        cleanReferral,
      );
    } catch {
      // Offline fallback registration for regular readers/writers ONLY (never Creator)
      if (isAuthorizedCreatorEmail(cleanEmail)) {
        setError('La cuenta de Creador/a requiere conexión con el servidor.');
        setLoading(false);
        return;
      }
      const cleanReferral = referralInput.trim().toUpperCase() || undefined;
      onAuthenticated(
        {
          id: `usr_${Date.now()}`,
          name: name.trim(),
          email: cleanEmail,
          dob,
          acceptedLaws: true,
          acceptedCopyrightDeclaration: true,
          isFounder: false,
          isCreator: false,
          hasAdminDelegation: false,
          bio: 'Lector/a nocturno/a y escritor/a en Noctabooks.',
          role: 'Lector/a y Escritor/a',
          createdAt: new Date().toISOString(),
          themePreference: 'obsidiana',
          referralCode: generateReferralCode(name.trim()),
          referredByCode: cleanReferral,
          referredEmails: [],
        },
        cleanReferral,
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreatorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = creatorEmailInput.trim().toLowerCase();
    const cleanPass = creatorPasscode.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Ingresá tu correo electrónico de Creador/a.');
      return;
    }
    if (!cleanPass) {
      setError('Ingresá tu contraseña o código secreto de Creador/a.');
      return;
    }

    if (creatorNeedsSetup) {
      if (cleanPass.length < 8) {
        setError('Elegí una contraseña o código de Creador/a de al menos 8 caracteres.');
        return;
      }
      if (cleanPass !== creatorPasscodeConfirm.trim()) {
        setError('Las contraseñas o códigos ingresados no coinciden.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = creatorNeedsSetup ? '/api/auth/creator-claim' : '/api/auth/creator-login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, passcode: cleanPass }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        user?: UserAccount;
        needsSetup?: boolean;
        error?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        if (data.needsSetup) {
          setCreatorNeedsSetup(true);
        }
        setError(data.error || 'No se pudo verificar el acceso de Creador/a.');
        setLoading(false);
        return;
      }

      onAuthenticated(
        {
          ...data.user,
          bio:
            data.user.bio ||
            'Creador/a y Administrador/a de Noctabooks. Curador/a del catálogo nocturno y responsable de la comunidad literaria.',
          themePreference: 'obsidiana',
          referralCode: data.user.referralCode || 'NOCTA-EVELIN01',
          referredEmails: data.user.referredEmails ?? [],
        },
        undefined,
        data.token,
      );
    } catch {
      setError('No se pudo conectar con el servidor para validar el acceso de Creador/a.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B090A]/90 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-[#D4AF37]/30 bg-[#140F11] overflow-hidden shadow-2xl my-auto">
        <div className="bg-[#3F141E] border-b border-[#D4AF37]/25 px-4 py-3 flex items-center justify-center">
          <img
            src="/assets/aistudio/image_3abb7d15.png"
            alt="Portada oficial de Noctabooks"
            referrerPolicy="no-referrer"
            className="h-28 sm:h-36 w-auto object-contain"
          />
        </div>
        <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
              Acceso Obligatorio +18 · Lectores y Escritores
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6]">
              Te damos la bienvenida a Noctabooks
            </h2>
          </div>
          {canDismiss && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#3B161E] px-3 py-1.5 text-xs text-[#C9BFAF] hover:border-[#D4AF37] hover:text-[#F5EFE6] whitespace-nowrap shrink-0"
            >
              Explorar como visitante
            </button>
          )}
        </div>

        {/* Mode Switcher: Public Reader/Writer vs Protected Creator Login */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#3B161E] bg-[#0B090A] p-1 mb-5">
          <button
            type="button"
            onClick={() => {
              setAuthMode('reader');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs font-semibold transition-colors ${
              authMode === 'reader'
                ? 'bg-[#D4AF37] text-[#0B090A]'
                : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
            }`}
          >
            <Feather className="w-3.5 h-3.5" />
            <span>Ingresar / Crear cuenta (+18)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('creator');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs font-semibold transition-colors ${
              authMode === 'creator'
                ? 'bg-[#5C1624] text-[#D4AF37] border border-[#D4AF37]/60'
                : 'text-[#C9BFAF] hover:text-[#F5EFE6]'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Acceso Creador/a</span>
          </button>
        </div>

        {authMode === 'reader' ? (
          <>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="rounded-xl border border-[#5C1624] bg-[#0B090A] p-3.5 flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <span className="text-xs text-[#C9BFAF]">Lectura sin conexión y biblioteca privada</span>
              </div>
              <div className="rounded-xl border border-[#5C1624] bg-[#0B090A] p-3.5 flex items-center gap-3">
                <Feather className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <span className="text-xs text-[#C9BFAF]">Suite de escritura y estudio 100 % gratis</span>
              </div>
            </div>

            {!platformConfig.publicRegistrationEnabled && (
              <div className="mb-5 rounded-xl border border-[#D4AF37]/50 bg-[#5C1624]/45 p-4 flex items-start gap-3">
                <Lock className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Modo Mantenimiento · Registro Público Pausado
                  </p>
                  <p className="text-xs text-[#E3D8CA] mt-1 leading-relaxed">
                    {platformConfig.maintenanceMessage}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleReaderSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Nombre de pluma o Seudónimo
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Sofia Montenegro"
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Correo electrónico (100 % privado)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>
              </div>

              {emailIsReservedForCreator && (
                <div className="rounded-lg border border-[#D4AF37]/50 bg-[#5C1624]/40 px-4 py-2.5 text-xs text-[#F5EFE6] flex items-center justify-between gap-3">
                  <span>
                    Este correo pertenece a la cuenta de Creador/a. Requiere tu contraseña o código secreto.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatorEmailInput(email.trim());
                      setAuthMode('creator');
                      setError(null);
                    }}
                    className="rounded-md bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#0B090A] whitespace-nowrap shrink-0"
                  >
                    Ir a Acceso Creador/a
                  </button>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Fecha de nacimiento (Acceso exclusivo +18)
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none font-mono-tabular"
                    required
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs text-[#C9BFAF] mb-1.5">
                    <Gift className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Código de invitación (opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={referralInput}
                    onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                    placeholder="Ej. NOCTA-ANA82"
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none font-mono-tabular uppercase"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#5C1624] bg-[#1C0B10] p-4 space-y-3">
                <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-semibold uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{platformConfig.lawsTitle}</span>
                </div>
                <RichLegalText text={platformConfig.lawsText} />
                <label className="flex items-start gap-3 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={acceptedLaws}
                    onChange={(e) => setAcceptedLaws(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D4AF37] bg-[#0B090A] accent-[#D4AF37]"
                  />
                  <span className="text-xs text-[#F5EFE6]">
                    {platformConfig.lawsConfirmationLabel}
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer select-none pt-1 border-t border-[#3B161E]">
                  <input
                    type="checkbox"
                    checked={acceptedCopyright}
                    onChange={(e) => setAcceptedCopyright(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D4AF37] bg-[#0B090A] accent-[#D4AF37]"
                  />
                  <span className="text-xs text-[#F5EFE6]">
                    Declaro que todo texto que publique o suba será de mi autoría original y no infringe derechos de autor (copyright) de terceros ni incluye libros pirateados o copiados sin permiso.
                  </span>
                </label>
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || isMaintenanceBlocked || emailIsReservedForCreator}
                className="w-full rounded-lg bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B090A] hover:bg-[#E0BE4C] transition-colors disabled:opacity-50 min-h-[44px]"
              >
                {loading
                  ? 'Verificando cuenta...'
                  : isMaintenanceBlocked
                    ? 'Registro público pausado (Modo Mantenimiento)'
                    : 'Ingresar a Noctabooks'}
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={handleCreatorSubmit} className="space-y-4">
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#1C0B10] p-4 flex items-start gap-3">
              <KeyRound className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                  {creatorNeedsSetup
                    ? 'Primera configuración de seguridad de Creador/a'
                    : 'Acceso protegido de Creador/a'}
                </p>
                <p className="text-xs leading-relaxed text-[#E3D8CA]">
                  {creatorNeedsSetup
                    ? 'Definí tu contraseña o código secreto de Creador/a (mínimo 8 caracteres). Quedará protegido en el servidor y solo con él podrás abrir el Panel de Creador/a.'
                    : 'El Panel de Creador/a y edición de la app solo se habilita al iniciar sesión manualmente con tu correo y tu contraseña/código de Creador/a.'}
                </p>
              </div>
            </div>

            {checkingCreatorStatus ? (
              <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-6 text-center text-xs text-[#C9BFAF]">
                Verificando estado de seguridad del servidor...
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    Correo electrónico de Creador/a
                  </label>
                  <input
                    type="email"
                    value={creatorEmailInput}
                    onChange={(e) => setCreatorEmailInput(e.target.value)}
                    placeholder="tu@correo.com"
                    autoComplete="email"
                    className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1.5">
                    {creatorNeedsSetup
                      ? 'Nueva contraseña o código secreto de Creador/a'
                      : 'Contraseña o código de Creador/a'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPasscode ? 'text' : 'password'}
                      value={creatorPasscode}
                      onChange={(e) => setCreatorPasscode(e.target.value)}
                      placeholder={
                        creatorNeedsSetup ? 'Mínimo 8 caracteres' : 'Ingresá tu contraseña o código'
                      }
                      autoComplete={creatorNeedsSetup ? 'new-password' : 'current-password'}
                      className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] pl-3.5 pr-10 py-2.5 text-sm text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#9C8D80] hover:text-[#D4AF37]"
                      aria-label={showPasscode ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {creatorNeedsSetup && (
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1.5">
                      Confirmar contraseña o código de Creador/a
                    </label>
                    <input
                      type={showPasscode ? 'text' : 'password'}
                      value={creatorPasscodeConfirm}
                      onChange={(e) => setCreatorPasscodeConfirm(e.target.value)}
                      placeholder="Repetí tu contraseña o código"
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none"
                      required
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B090A] hover:bg-[#E0BE4C] transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  <Crown className="w-4 h-4" />
                  <span>
                    {loading
                      ? 'Verificando credenciales...'
                      : creatorNeedsSetup
                        ? 'Guardar código y entrar como Creador/a'
                        : 'Iniciar sesión como Creador/a'}
                  </span>
                </button>
              </>
            )}
          </form>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-[#9C8D80] text-center">
          © 2026 Noctabooks. Todos los derechos reservados sobre el diseño, marca y estructura de la plataforma. Cada obra publicada pertenece exclusivamente a su autor/a registrado/a.
        </p>
        </div>
      </div>
    </div>
  );
};
