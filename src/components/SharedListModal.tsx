import React, { useState } from 'react';
import { BookOpen, Check, Copy, Heart, Library, Share2, X } from 'lucide-react';
import type { Novel, ReadingList } from '../types';
import {
  getLocalCoverFallback,
  handleImgFallback,
  resolveSafeCoverUrl,
} from '../utils/fallbackImages';

interface SharedListModalProps {
  list: ReadingList;
  novels: Novel[];
  onClose: () => void;
  onOpenReader: (novelId: string) => void;
  onToggleLike: (listId: string) => void;
}

export const SharedListModal: React.FC<SharedListModalProps> = ({
  list,
  novels,
  onClose,
  onOpenReader,
  onToggleLike,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSocial, setCopiedSocial] = useState(false);

  const listNovels = novels.filter((n) => list.novelIds.includes(n.id));
  const shareUrl = `${window.location.origin}/?lista=${encodeURIComponent(list.shareSlug)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(true);
    }
  };

  const handleCopySocialCaption = async () => {
    const titles = listNovels.map((n) => `· ${n.title} (${n.authorName})`).join('\n');
    const caption = `Estantería en Noctabooks: "${list.title}"\n${list.description}\n\n${titles}\n\nLeela acá: ${shareUrl} #Noctabooks #BookTok #LecturaNocturna`;
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedSocial(true);
      setTimeout(() => setCopiedSocial(false), 2200);
    } catch {
      setCopiedSocial(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-[#D4AF37]/40 bg-[#0B090A] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#5C1624] bg-[#140F11]">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#D4AF37] mb-1">
              <Library className="w-4 h-4" />
              <span>Estantería Pública · {list.isPublic ? 'Compartible' : 'Privada'}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
              {list.title}
            </h2>
            <p className="text-xs text-[#C9BFAF] mt-1">
              Curada por <span className="text-[#D4AF37] font-medium">{list.curatorName}</span> ·{' '}
              <span className="font-mono-tabular">{listNovels.length} obras</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
            aria-label="Cerrar estantería"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <p className="text-xs leading-relaxed text-[#E3D8CA]">{list.description}</p>

          {/* Share Bar for TikTok / Instagram */}
          <div className="rounded-xl border border-[#5C1624] bg-[#140F11] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#D4AF37] inline-flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5" />
                Compartir estantería en TikTok o Instagram
              </span>
              <button
                type="button"
                onClick={() => onToggleLike(list.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  list.likedByMe
                    ? 'border-[#D4AF37] bg-[#5C1624] text-[#D4AF37]'
                    : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]/50'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${list.likedByMe ? 'fill-[#D4AF37]' : ''}`} />
                <span className="font-mono-tabular">{list.likesCount}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 min-w-[200px] rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-[11px] font-mono-tabular text-[#C9BFAF]"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] whitespace-nowrap"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Link copiado' : 'Copiar link'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopySocialCaption}
                className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3.5 py-2 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D] whitespace-nowrap"
              >
                {copiedSocial ? <Check className="w-3.5 h-3.5 text-[#D4AF37]" /> : <Share2 className="w-3.5 h-3.5 text-[#D4AF37]" />}
                <span>{copiedSocial ? 'Texto listo para TikTok/IG' : 'Copiar para TikTok / IG'}</span>
              </button>
            </div>
          </div>

          {/* Books in the list */}
          <div className="space-y-3">
            {listNovels.length === 0 ? (
              <p className="text-xs text-[#9C8D80]">
                Esta estantería todavía no tiene novelas asignadas.
              </p>
            ) : (
              listNovels.map((novel) => (
                <article
                  key={novel.id}
                  className="rounded-xl border border-[#3B161E] bg-[#140F11] p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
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
                      className="w-12 h-16 rounded-lg object-cover border border-[#3B161E] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#D4AF37]">
                        {novel.category} · ★ {novel.rating.toFixed(1).replace('.', ',')}
                      </p>
                      <h4 className="font-display text-xl font-semibold text-[#F5EFE6] truncate">
                        {novel.title}
                      </h4>
                      <p className="text-xs text-[#C9BFAF] truncate">{novel.authorName}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenReader(novel.id);
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Leer</span>
                  </button>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
