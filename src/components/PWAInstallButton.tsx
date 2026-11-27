import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3 py-2 text-xs font-medium text-[#F5EFE6] hover:bg-[#6E1B2C] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        title="Instalar Noctabooks como aplicación"
      >
        <Download className="w-4 h-4 text-[#D4AF37]" />
        <span className="hidden sm:inline">Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowGuide(true)}
          className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#181113] px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#5C1624]/40 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Smartphone className="w-4 h-4" />
          <span className="hidden sm:inline">Instalar</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/30 bg-[#140F11] p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  Instalar Noctabooks
                </h3>
                <button
                  onClick={() => setShowGuide(false)}
                  className="p-2 text-[#C9BFAF] hover:text-[#D4AF37]"
                  aria-label="Cerrar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[#C9BFAF]">
                1. Tocá el botón <strong className="text-[#F5EFE6]">Compartir</strong> en la barra inferior de Safari.
                <br />
                2. Deslizá y elegí <strong className="text-[#D4AF37]">Agregar a inicio</strong> para leer tus novelas sin internet.
              </p>
              <button
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#D4AF37] py-2.5 text-sm font-semibold text-[#0B090A] hover:bg-[#E0BE4C] transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
