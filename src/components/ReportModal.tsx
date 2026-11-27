import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';

interface ReportModalProps {
  targetType: 'chapter' | 'profile';
  targetId: string;
  targetTitle: string;
  reporterEmail?: string;
  onClose: () => void;
  onSubmitted: (targetTitle: string, reason: string) => void;
}

const REPORT_REASONS = [
  'Infracción de copyright / obra pirateada o copiada sin permiso',
  'Plagio o usurpación de autoría',
  'Incumple Leyes de Tolerancia Cero (contenido prohibido)',
  'Acoso, violencia o suplantación en perfil',
  'Contenido sin etiqueta +18 correspondiente',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  targetType,
  targetId,
  targetTitle,
  reporterEmail,
  onClose,
  onSubmitted,
}) => {
  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isCopyrightReason =
    selectedReason.toLowerCase().includes('copyright') ||
    selectedReason.toLowerCase().includes('plagio');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const fullReason = details.trim() ? `${selectedReason}: ${details.trim()}` : selectedReason;
    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType,
          targetId,
          targetTitle,
          reporterEmail,
          reason: fullReason,
        }),
      });
    } catch {
      // Handled gracefully offline too
    } finally {
      setSubmitting(false);
      onSubmitted(targetTitle, fullReason);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#5C1624] bg-[#140F11] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Flag className="w-5 h-5" />
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Denuncia y Copyright
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
            aria-label="Cerrar denuncia"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#C9BFAF] mb-4">
          Objetivo: <strong className="text-[#F5EFE6]">{targetTitle}</strong>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            {REPORT_REASONS.map((r) => (
              <label
                key={r}
                className={`flex items-start gap-3 rounded-xl border p-3 text-xs cursor-pointer transition-colors ${
                  selectedReason === r
                    ? 'border-[#D4AF37] bg-[#5C1624]/30 text-[#F5EFE6]'
                    : 'border-[#2E161C] bg-[#0B090A] text-[#C9BFAF]'
                }`}
              >
                <input
                  type="radio"
                  name="reportReason"
                  checked={selectedReason === r}
                  onChange={() => setSelectedReason(r)}
                  className="mt-0.5 accent-[#D4AF37]"
                />
                <span>{r}</span>
              </label>
            ))}
          </div>

          {isCopyrightReason && targetType === 'chapter' && (
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#5C1624]/25 p-3 text-[11px] text-[#E3D8CA]">
              Al enviar una denuncia por infracción de copyright o plagio, la obra quedará oculta preventivamente del catálogo hasta que el/la Creador/a de Noctabooks la revise.
            </div>
          )}

          <div>
            <label className="block text-xs text-[#C9BFAF] mb-1.5">
              Detalles adicionales para la administración (opcional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describí el fragmento o conducta observada..."
              className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] p-3 text-xs text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#3B161E] px-4 py-2 text-xs font-medium text-[#C9BFAF] hover:text-[#F5EFE6]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#5C1624] border border-[#D4AF37]/50 px-4 py-2 text-xs font-semibold text-[#F5EFE6] hover:bg-[#731C2D]"
            >
              {submitting ? 'Enviando...' : 'Enviar denuncia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
