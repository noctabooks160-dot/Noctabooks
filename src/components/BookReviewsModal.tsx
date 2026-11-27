import React, { useState } from 'react';
import { Eye, EyeOff, MessageSquareQuote, ShieldAlert, Sparkles, Star, X } from 'lucide-react';
import { BOOK_VIBES_OPTIONS } from '../data/seedData';
import type { BookReview, Novel } from '../types';

interface BookReviewsModalProps {
  novel: Novel;
  reviews: BookReview[];
  readerName: string;
  onClose: () => void;
  onAddReview: (review: Omit<BookReview, 'id' | 'createdAt'>) => void;
}

export const BookReviewsModal: React.FC<BookReviewsModalProps> = ({
  novel,
  reviews,
  readerName,
  onClose,
  onAddReview,
}) => {
  const [rating, setRating] = useState(4.8);
  const [selectedVibes, setSelectedVibes] = useState<string[]>(['Slow Burn']);
  const [comment, setComment] = useState('');
  const [containsSpoilers, setContainsSpoilers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const novelReviews = reviews.filter((r) => r.novelId === novel.id);

  const toggleVibe = (vibe: string) => {
    setSelectedVibes((prev) =>
      prev.includes(vibe) ? prev.filter((v) => v !== vibe) : [...prev, vibe],
    );
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() && selectedVibes.length === 0) return;

    onAddReview({
      novelId: novel.id,
      authorName: readerName,
      rating,
      comment: comment.trim() || 'Lectura marcada con vibras de la comunidad.',
      vibes: selectedVibes,
      containsSpoilers,
    });

    setComment('');
    setContainsSpoilers(false);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl border border-[#D4AF37]/40 bg-[#0B090A] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#5C1624] bg-[#140F11]">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
              Reseñas Rápidas & Vibras del Libro
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
              {novel.title}
            </h2>
            <p className="text-xs text-[#C9BFAF] mt-0.5">
              {novel.authorName} · {novelReviews.length} reseña(s) verificada(s)
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
            aria-label="Cerrar reseñas"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Form: Calificar, elegir Vibras y marcar Spoilers */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#D4AF37]">
                <Sparkles className="w-4 h-4" />
                <h3 className="font-display text-xl font-semibold text-[#F5EFE6]">
                  Dejá tu reseña y etiquetá las «Vibras»
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#F5EFE6]">
                <Star className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />
                <span className="font-mono-tabular font-semibold">
                  {rating.toFixed(1).replace('.', ',')} / 5,0
                </span>
              </div>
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
                className="w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <p className="text-xs text-[#C9BFAF] mb-2">
                Vibras reales de la historia (Tropes)
              </p>
              <div className="flex flex-wrap gap-2">
                {BOOK_VIBES_OPTIONS.map((vibe) => {
                  const active = selectedVibes.includes(vibe);
                  return (
                    <button
                      key={vibe}
                      type="button"
                      onClick={() => toggleVibe(vibe)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                          : 'border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      {vibe}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#C9BFAF] mb-1.5">
                Tu reseña rápida
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="¿Qué te hizo sentir esta historia? Podés escribir sin spoilers o activar el aviso automático abajo..."
                className="w-full rounded-xl border border-[#3B161E] bg-[#0B090A] p-3 text-xs leading-relaxed text-[#F5EFE6] placeholder-[#7B6D64] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs text-[#E3D8CA]">
                <input
                  type="checkbox"
                  checked={containsSpoilers}
                  onChange={(e) => setContainsSpoilers(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D4AF37] bg-[#0B090A] accent-[#D4AF37]"
                />
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Marcar aviso automático de «Contiene spoilers»
                </span>
              </label>

              <button
                type="submit"
                className="rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
              >
                Publicar reseña
              </button>
            </div>

            {submittedNotice && (
              <p className="text-xs text-emerald-300">
                Tu reseña y vibras quedaron publicadas en la ficha del libro.
              </p>
            )}
          </form>

          {/* Existing Reviews List */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#D4AF37]">
              <MessageSquareQuote className="w-4 h-4" />
              <span>Opiniones de la comunidad</span>
            </div>

            {novelReviews.length === 0 ? (
              <p className="text-xs text-[#9C8D80]">
                Todavía no hay reseñas para esta obra. Sé la primera persona en etiquetar sus vibras.
              </p>
            ) : (
              novelReviews.map((rev) => {
                const isRevealed = !rev.containsSpoilers || revealedIds.includes(rev.id);
                return (
                  <article
                    key={rev.id}
                    className="rounded-xl border border-[#3B161E] bg-[#140F11] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#F5EFE6]">{rev.authorName}</span>
                        <span className="font-mono-tabular text-[#D4AF37]">
                          ★ {rev.rating.toFixed(1).replace('.', ',')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#9C8D80] font-mono-tabular">
                        {rev.containsSpoilers && (
                          <span className="text-amber-300 font-semibold">
                            Contiene spoilers ·
                          </span>
                        )}
                        <span>{rev.createdAt}</span>
                      </div>
                    </div>

                    {rev.vibes.length > 0 && (
                      <p className="text-xs text-[#D4AF37]">
                        {rev.vibes.join(' · ')}
                      </p>
                    )}

                    {isRevealed ? (
                      <div className="space-y-1.5">
                        <p className="text-xs leading-relaxed text-[#E3D8CA]">{rev.comment}</p>
                        {rev.containsSpoilers && (
                          <button
                            type="button"
                            onClick={() => toggleReveal(rev.id)}
                            className="inline-flex items-center gap-1 text-[11px] text-[#9C8D80] hover:text-[#D4AF37]"
                          >
                            <EyeOff className="w-3 h-3" />
                            <span>Ocultar spoilers</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleReveal(rev.id)}
                        className="w-full rounded-lg border border-amber-400/35 bg-[#1B0D12] px-3.5 py-2.5 text-left text-xs text-amber-200 hover:border-[#D4AF37] flex items-center justify-between gap-2"
                      >
                        <span className="inline-flex items-center gap-2">
                          <ShieldAlert className="w-4 h-4 text-[#D4AF37]" />
                          <span>Aviso automático: Contiene spoilers de la trama</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#D4AF37] shrink-0">
                          <Eye className="w-3.5 h-3.5" />
                          <span>Revelar</span>
                        </span>
                      </button>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
