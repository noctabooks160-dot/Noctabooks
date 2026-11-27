import React, { useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenText,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  Flag,
  GitFork,
  Headphones,
  MessageSquare,
  Moon,
  Music2,
  NotebookPen,
  Pause,
  Play,
  Share2,
  ShieldCheck,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AUDIOBOOK_ACCENTS, CHAPTER_REACTION_META, SCENE_DIVIDERS } from '../data/seedData';
import type {
  Chapter,
  ChapterReactionKey,
  ChapterReactionsMap,
  HighlightColor,
  Novel,
  NovelGlossaryTerm,
  ReadingBookmark,
  ReadingStreakState,
  TextHighlight,
} from '../types';
import { ambientAudio, type AmbientMode } from '../utils/ambientAudio';

interface ReaderViewProps {
  novel: Novel;
  initialChapterIndex?: number;
  highlights: TextHighlight[];
  chapterReactions: ChapterReactionsMap;
  isOfflineDownloaded: boolean;
  readerName: string;
  isPlusUser: boolean;
  plusWaitlistJoined?: boolean;
  savedBookmark?: ReadingBookmark;
  privateNote: string;
  readingStreak: ReadingStreakState;
  reviewsCount: number;
  onBack: () => void;
  onJoinPlusWaitlist: () => void;
  onGoToReferrals: () => void;
  onChapterProgress: (novelId: string, chapterNumber: number) => void;
  onSaveBookmark: (bookmark: ReadingBookmark) => void;
  onUpdatePrivateNote: (novelId: string, text: string) => void;
  onRecordReadingMinutes: (minutes: number, isMidnight: boolean) => void;
  onOpenReviews: (novel: Novel) => void;
  onToggleChapterReaction: (chapterId: string, reactionKey: ChapterReactionKey) => void;
  onDownloadOffline: (novel: Novel) => void;
  onAddHighlight: (highlight: TextHighlight) => void;
  onAddComment: (
    novelId: string,
    chapterId: string,
    paragraphIndex: number,
    text: string,
    quoteSnippet?: string,
    isSpoilerOrReread?: boolean,
  ) => void;
  onVotePoll: (novelId: string, chapterId: string, optionId: string) => void;
  onOpenCharacterStudio: (novelId: string) => void;
  onReportChapter: (chapterId: string, chapterTitle: string) => void;
}

type PaperTheme = 'dark' | 'burgundy' | 'parchment' | 'ivory';
type FontChoice = 'lora' | 'cormorant' | 'sans';

const HIGHLIGHT_SWATCHES: Array<{ color: HighlightColor; label: string; bg: string; hex: string }> = [
  { color: 'gold', label: 'Dorado', bg: 'bg-[#D4AF37]/30', hex: '#D4AF37' },
  { color: 'burgundy', label: 'Borgoña suave', bg: 'bg-[#9E2A42]/45', hex: '#9E2A42' },
  { color: 'mint', label: 'Verde menta', bg: 'bg-[#6EE7B7]/35', hex: '#6EE7B7' },
  { color: 'sky', label: 'Celeste', bg: 'bg-[#7DD3FC]/35', hex: '#7DD3FC' },
  { color: 'pink', label: 'Rosa pastel', bg: 'bg-[#F9A8D4]/35', hex: '#F9A8D4' },
];

export const ReaderView: React.FC<ReaderViewProps> = ({
  novel,
  initialChapterIndex = 0,
  highlights,
  chapterReactions,
  isOfflineDownloaded,
  readerName,
  isPlusUser,
  plusWaitlistJoined,
  savedBookmark,
  privateNote,
  readingStreak,
  reviewsCount,
  onBack,
  onJoinPlusWaitlist,
  onGoToReferrals,
  onChapterProgress,
  onSaveBookmark,
  onUpdatePrivateNote,
  onRecordReadingMinutes,
  onOpenReviews,
  onToggleChapterReaction,
  onDownloadOffline,
  onAddHighlight,
  onAddComment,
  onVotePoll,
  onOpenCharacterStudio,
  onReportChapter,
}) => {
  const [chapterIndex, setChapterIndex] = useState(
    savedBookmark && savedBookmark.novelId === novel.id
      ? Math.min(savedBookmark.chapterIndex, Math.max(0, novel.chapters.length - 1))
      : initialChapterIndex,
  );
  const [marathonMode, setMarathonMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNotebook, setShowNotebook] = useState(false);
  const [noSpoilersMode, setNoSpoilersMode] = useState(true);
  const [activeGlossaryEntry, setActiveGlossaryEntry] = useState<NovelGlossaryTerm | null>(null);
  const [bookmarkToast, setBookmarkToast] = useState<string | null>(null);
  const [copyGuardToast, setCopyGuardToast] = useState<string | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('dark');
  const [fontChoice, setFontChoice] = useState<FontChoice>('lora');
  const [fontSize, setFontSize] = useState(18);
  const [lineHeight, setLineHeight] = useState(1.85);

  // Ambient Sound state
  const [showAmbientMenu, setShowAmbientMenu] = useState(false);
  const [ambientMode, setAmbientMode] = useState<AmbientMode>('off');
  const [ambientVolume, setAmbientVolume] = useState(0.35);

  // Modo Lectura Nocturna (filtro de luz roja con opacidad ajustable)
  const [showNightLightMenu, setShowNightLightMenu] = useState(false);
  const [nightRedLightEnabled, setNightRedLightEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('noctabooks_night_red_light') === 'true';
    } catch {
      return false;
    }
  });
  const [nightRedLightOpacity, setNightRedLightOpacity] = useState<number>(() => {
    if (typeof window === 'undefined') return 0.35;
    try {
      const parsed = Number(localStorage.getItem('noctabooks_night_red_opacity'));
      if (Number.isFinite(parsed) && parsed >= 0.1 && parsed <= 0.8) {
        return parsed;
      }
      return 0.35;
    } catch {
      return 0.35;
    }
  });

  // Audiobook (Noctabooks Plus exclusive) state
  const [showPlusGateModal, setShowPlusGateModal] = useState(false);
  const [showAudioPlayer, setShowAudioPlayer] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioPaused, setAudioPaused] = useState(false);
  const [audioParagraphIdx, setAudioParagraphIdx] = useState(0);
  const [audioRate, setAudioRate] = useState<0.8 | 1 | 1.25 | 1.5>(1);
  const [audioAccent, setAudioAccent] = useState<'es-AR' | 'es-ES' | 'es-MX' | 'es-CO' | 'es-CL' | 'es-US'>('es-AR');
  const [audioGender, setAudioGender] = useState<'femenina' | 'masculina'>('femenina');
  const [sleepTimerOption, setSleepTimerOption] = useState<'off' | '15' | '30' | '45' | 'chapter'>('off');
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const audioPlayingRef = useRef(false);
  const audioAccentRef = useRef(audioAccent);
  const audioRateRef = useRef(audioRate);
  const audioGenderRef = useRef(audioGender);
  const sleepTimerOptionRef = useRef(sleepTimerOption);
  const availableVoicesRef = useRef(availableVoices);

  // Selection state for fixed top bar
  const [selectedQuote, setSelectedQuote] = useState<{
    text: string;
    chapterId: string;
    paragraphIndex: number;
  } | null>(null);

  // Paragraph comments drawer
  const [activeCommentTarget, setActiveCommentTarget] = useState<{
    chapterId: string;
    paragraphIndex: number;
    quoteSnippet?: string;
  } | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [commentIsSpoiler, setCommentIsSpoiler] = useState(false);

  // Quote Share card modal + html2canvas ref
  const [quoteToShare, setQuoteToShare] = useState<string | null>(null);
  const [quoteImageUrl, setQuoteImageUrl] = useState<string | null>(null);
  const [quoteImageBlob, setQuoteImageBlob] = useState<Blob | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [generatingQuoteImg, setGeneratingQuoteImg] = useState(false);
  const quoteCardRef = useRef<HTMLDivElement>(null);
  const restoredScrollRef = useRef(false);
  const copyToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showCopyGuardNotice = (msg: string) => {
    setCopyGuardToast(msg);
    if (copyToastTimerRef.current) clearTimeout(copyToastTimerRef.current);
    copyToastTimerRef.current = setTimeout(() => setCopyGuardToast(null), 3200);
  };

  const activeChapter = novel.chapters[chapterIndex] ?? novel.chapters[0];
  const activeChapterRef = useRef(activeChapter);

  useEffect(() => {
    audioAccentRef.current = audioAccent;
  }, [audioAccent]);

  useEffect(() => {
    audioRateRef.current = audioRate;
  }, [audioRate]);

  useEffect(() => {
    audioGenderRef.current = audioGender;
  }, [audioGender]);

  useEffect(() => {
    sleepTimerOptionRef.current = sleepTimerOption;
  }, [sleepTimerOption]);

  useEffect(() => {
    availableVoicesRef.current = availableVoices;
  }, [availableVoices]);

  useEffect(() => {
    activeChapterRef.current = activeChapter;
  }, [activeChapter]);

  useEffect(() => {
    try {
      localStorage.setItem('noctabooks_night_red_light', String(nightRedLightEnabled));
    } catch {
      // ignore storage errors
    }
  }, [nightRedLightEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('noctabooks_night_red_opacity', String(nightRedLightOpacity));
    } catch {
      // ignore storage errors
    }
  }, [nightRedLightOpacity]);

  const isDividerParagraph = (text: string) => {
    const trimmed = text.trim();
    return trimmed === '***' || trimmed === '---' || trimmed === '* * *';
  };

  const dividerSymbol =
    SCENE_DIVIDERS.find((d) => d.id === (activeChapter?.sceneDivider || novel.sceneDivider || 'luna'))
      ?.symbol ?? '☾';

  useEffect(() => {
    if (activeChapter) {
      onChapterProgress(novel.id, activeChapter.number);
    }
  }, [novel.id, activeChapter?.number]);

  // Stop audiobook and reset paragraph cursor when switching chapters
  useEffect(() => {
    audioPlayingRef.current = false;
    setAudioPlaying(false);
    setAudioPaused(false);
    setAudioParagraphIdx(0);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [chapterIndex, novel.id]);

  // Ambient sound cleanup on unmount + Ctrl/Cmd+A protection inside reader
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        e.preventDefault();
        showCopyGuardNotice(
          'Selección total deshabilitada para proteger los derechos de autor. Podés seleccionar frases cortas para subrayar o crear tarjetas de cita.',
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (copyToastTimerRef.current) clearTimeout(copyToastTimerRef.current);
      ambientAudio.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Load device SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, []);

  // Sleep timer countdown for Audiobook
  useEffect(() => {
    if (!audioPlaying || sleepRemainingSec === null) return;
    const timer = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          audioPlayingRef.current = false;
          setAudioPlaying(false);
          setAudioPaused(false);
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          setSleepTimerOption('off');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [audioPlaying, sleepRemainingSec]);

  const pickSpanishVoice = (
    voices: SpeechSynthesisVoice[],
    accent: string,
    gender: 'femenina' | 'masculina',
  ): SpeechSynthesisVoice | undefined => {
    const exactLocale = voices.filter((v) => v.lang.toLowerCase() === accent.toLowerCase());
    const anySpanish = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
    const pool = exactLocale.length > 0 ? exactLocale : anySpanish;
    if (pool.length === 0) return undefined;

    const femaleHints = ['female', 'femenina', 'monica', 'mónica', 'paulina', 'elena', 'sofia', 'lucia', 'sabina', 'helena', 'paloma', 'laura', 'conchita', 'camila', 'google español'];
    const maleHints = ['male', 'masculina', 'jorge', 'diego', 'carlos', 'pablo', 'tomas', 'raul', 'enrique', 'miguel', 'alonso'];
    const hints = gender === 'femenina' ? femaleHints : maleHints;

    const matched = pool.find((v) =>
      hints.some((h) => v.name.toLowerCase().includes(h)),
    );
    return matched || pool[0];
  };

  const speakParagraphAt = (
    idx: number,
    overrides?: {
      accent?: typeof audioAccent;
      rate?: typeof audioRate;
      gender?: typeof audioGender;
    },
  ) => {
    const currentChapter = activeChapterRef.current;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !currentChapter) return;
    const paras = currentChapter.paragraphs;
    let cursor = idx;
    while (cursor < paras.length && isDividerParagraph(paras[cursor])) {
      cursor += 1;
    }
    if (cursor >= paras.length) {
      audioPlayingRef.current = false;
      setAudioPlaying(false);
      setAudioPaused(false);
      setAudioParagraphIdx(0);
      if (sleepTimerOptionRef.current === 'chapter') {
        setSleepTimerOption('off');
      }
      return;
    }

    const accent = overrides?.accent ?? audioAccentRef.current;
    const rate = overrides?.rate ?? audioRateRef.current;
    const gender = overrides?.gender ?? audioGenderRef.current;

    window.speechSynthesis.cancel();
    setAudioParagraphIdx(cursor);
    const utterance = new SpeechSynthesisUtterance(paras[cursor]);
    utterance.lang = accent;
    utterance.rate = rate;
    utterance.pitch = gender === 'femenina' ? 1.06 : 0.88;
    const chosenVoice = pickSpanishVoice(availableVoicesRef.current, accent, gender);
    if (chosenVoice) utterance.voice = chosenVoice;

    utterance.onend = () => {
      if (audioPlayingRef.current) {
        speakParagraphAt(cursor + 1);
      }
    };
    utterance.onerror = () => {
      audioPlayingRef.current = false;
      setAudioPlaying(false);
    };

    audioPlayingRef.current = true;
    setAudioPlaying(true);
    setAudioPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleAudiobookPlay = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (audioPlaying && !audioPaused) {
      window.speechSynthesis.pause();
      setAudioPaused(true);
    } else if (audioPlaying && audioPaused) {
      window.speechSynthesis.resume();
      setAudioPaused(false);
    } else {
      speakParagraphAt(audioParagraphIdx);
    }
  };

  const handleStopAudiobook = () => {
    audioPlayingRef.current = false;
    setAudioPlaying(false);
    setAudioPaused(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleSelectAmbient = (mode: AmbientMode) => {
    setAmbientMode(mode);
    if (mode === 'off') {
      ambientAudio.stop();
    } else {
      ambientAudio.start(mode, ambientVolume);
    }
  };

  // Nocturnal reading timer: tracks live reading session & commits every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionSeconds((prev) => {
        const next = prev + 1;
        if (next % 60 === 0) {
          const hour = new Date().getHours();
          const isNightOrMidnight = hour >= 22 || hour < 6;
          onRecordReadingMinutes(1, isNightOrMidnight);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [onRecordReadingMinutes]);

  // Restore exact paragraph / scroll bookmark when opening a novel
  useEffect(() => {
    if (restoredScrollRef.current) return;
    if (!savedBookmark || savedBookmark.novelId !== novel.id) {
      restoredScrollRef.current = true;
      return;
    }
    restoredScrollRef.current = true;
    const timer = setTimeout(() => {
      const targetEl = document.querySelector(
        `[data-chapter-id="${savedBookmark.chapterId}"][data-paragraph-index="${savedBookmark.paragraphIndex}"]`,
      );
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'auto', block: 'center' });
      } else if (savedBookmark.scrollY > 0) {
        window.scrollTo({ top: savedBookmark.scrollY, behavior: 'auto' });
      }
      setBookmarkToast(
        `Retomando donde dejaste · Párrafo ${savedBookmark.paragraphIndex + 1}`,
      );
      setTimeout(() => setBookmarkToast(null), 3200);
    }, 80);
    return () => clearTimeout(timer);
  }, [novel.id, savedBookmark]);

  // Automatic exact line/paragraph bookmarking on scroll & close
  useEffect(() => {
    let throttleTimer: ReturnType<typeof setTimeout> | null = null;

    const captureBookmark = () => {
      const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-paragraph-index]'));
      if (nodes.length === 0) return;

      let chosen = nodes[0];
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (rect.bottom > 85) {
          chosen = node;
          break;
        }
      }

      const pIdx = Number(chosen.getAttribute('data-paragraph-index') ?? '0');
      const cId = chosen.getAttribute('data-chapter-id') ?? activeChapter?.id ?? '';
      const resolvedChapterIndex = Math.max(
        0,
        novel.chapters.findIndex((c) => c.id === cId),
      );
      const excerptText = chosen.querySelector('p')?.textContent?.trim().slice(0, 72) ?? '';

      onSaveBookmark({
        novelId: novel.id,
        chapterIndex: resolvedChapterIndex >= 0 ? resolvedChapterIndex : chapterIndex,
        chapterId: cId,
        paragraphIndex: pIdx,
        scrollY: window.scrollY,
        excerpt: excerptText,
        updatedAt: new Date().toISOString(),
      });
    };

    const onScroll = () => {
      if (throttleTimer) return;
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
        captureBookmark();
      }, 350);
    };

    const onVisibilityOrUnload = () => {
      captureBookmark();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityOrUnload);
    window.addEventListener('beforeunload', onVisibilityOrUnload);

    return () => {
      if (throttleTimer) clearTimeout(throttleTimer);
      captureBookmark();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityOrUnload);
      window.removeEventListener('beforeunload', onVisibilityOrUnload);
    };
  }, [novel.id, novel.chapters, chapterIndex, activeChapter?.id, onSaveBookmark]);

  const handleTextSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (text.length < 3) return;
    if (text.length > 320) {
      sel.removeAllRanges();
      setSelectedQuote(null);
      showCopyGuardNotice(
        'Para proteger los derechos de autor contra copia masiva, seleccioná una frase breve (máx. 320 caracteres) para subrayar o compartir cita.',
      );
      return;
    }

    const anchorNode = sel.anchorNode;
    const el = anchorNode instanceof Element ? anchorNode : anchorNode?.parentElement;
    const paraEl = el?.closest('[data-paragraph-index]');
    const pIdx = Number(paraEl?.getAttribute('data-paragraph-index') ?? '0');
    const cId = paraEl?.getAttribute('data-chapter-id') ?? activeChapter?.id ?? '';

    setSelectedQuote({ text, chapterId: cId, paragraphIndex: pIdx });
  };

  const handleReaderCopy = (e: React.ClipboardEvent<HTMLElement>) => {
    const selText = window.getSelection()?.toString().trim() ?? '';
    if (!selText) return;
    e.preventDefault();
    if (selText.length > 240) {
      showCopyGuardNotice(
        'Copia masiva deshabilitada para proteger la obra. Solo se permiten citas breves (hasta 240 caracteres) con el nombre del autor o autora.',
      );
      return;
    }
    const authorCredit = `${novel.authorName}${novel.coAuthorName ? ` & ${novel.coAuthorName}` : ''}`;
    e.clipboardData.setData(
      'text/plain',
      `“${selText}”\n— ${novel.title}, ${authorCredit} (Noctabooks)`,
    );
    showCopyGuardNotice('Cita breve copiada con atribución oficial de autoría.');
  };

  const applyHighlightColor = (color: HighlightColor) => {
    if (!selectedQuote) return;
    onAddHighlight({
      id: `hl_${Date.now()}`,
      novelId: novel.id,
      chapterId: selectedQuote.chapterId,
      paragraphIndex: selectedQuote.paragraphIndex,
      text: selectedQuote.text,
      color,
      createdAt: new Date().toISOString(),
    });
    window.getSelection()?.removeAllRanges();
    setSelectedQuote(null);
  };

  const handleOpenCommentFromQuote = () => {
    if (!selectedQuote) return;
    setActiveCommentTarget({
      chapterId: selectedQuote.chapterId,
      paragraphIndex: selectedQuote.paragraphIndex,
      quoteSnippet: selectedQuote.text,
    });
    window.getSelection()?.removeAllRanges();
    setSelectedQuote(null);
  };

  const handleGenerateQuoteCard = async () => {
    if (!selectedQuote) return;
    setQuoteToShare(selectedQuote.text);
    setQuoteImageUrl(null);
    setQuoteImageBlob(null);
    setShareFeedback(null);
    setGeneratingQuoteImg(true);
    window.getSelection()?.removeAllRanges();
    setSelectedQuote(null);

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    } catch {
      // ignore font wait fallback
    }

    setTimeout(async () => {
      if (quoteCardRef.current) {
        try {
          const canvas = await html2canvas(quoteCardRef.current, {
            scale: 3,
            backgroundColor: '#0B090A',
            useCORS: true,
            logging: false,
          });
          const dataUrl = canvas.toDataURL('image/png');
          setQuoteImageUrl(dataUrl);
          canvas.toBlob((blob) => {
            if (blob) {
              setQuoteImageBlob(blob);
            } else {
              // Fallback convert dataUrl -> Blob
              fetch(dataUrl)
                .then((r) => r.blob())
                .then((b) => setQuoteImageBlob(b))
                .catch(() => {});
            }
          }, 'image/png');
        } catch (err) {
          console.error('Quote render error:', err);
        } finally {
          setGeneratingQuoteImg(false);
        }
      } else {
        setGeneratingQuoteImg(false);
      }
    }, 180);
  };

  const handleNativeShareStory = async () => {
    if (!quoteImageBlob) return;
    setShareFeedback(null);
    const pngFile = new File([quoteImageBlob], `cita-${novel.id}-historia.png`, {
      type: 'image/png',
    });

    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
      share?: (data: ShareData) => Promise<void>;
    };

    try {
      if (nav.share && (!nav.canShare || nav.canShare({ files: [pngFile] }))) {
        await nav.share({
          files: [pngFile],
        });
        setShareFeedback('Imagen lista para subir directamente a tus Historias o Estado.');
      } else {
        setShareFeedback(
          'Tu navegador de escritorio no permite compartir archivos directos; usá «Descargar imagen» para subirla.',
        );
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setShareFeedback(
        'No se pudo abrir el menú de compartir del dispositivo. Podés usar «Descargar imagen».',
      );
    }
  };

  const renderGlossaryTokens = (plainText: string, keyPrefix: string): React.ReactNode => {
    const terms = novel.glossary ?? [];
    if (terms.length === 0) return plainText;

    const sortedTerms = [...terms].sort((a, b) => b.term.length - a.term.length);
    const escapeReg = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(${sortedTerms.map((t) => escapeReg(t.term)).join('|')})`, 'gi');
    const segments = plainText.split(pattern);

    return segments.map((seg, idx) => {
      const matchedTerm = sortedTerms.find((t) => t.term.toLowerCase() === seg.toLowerCase());
      if (!matchedTerm) return <React.Fragment key={`${keyPrefix}_tx_${idx}`}>{seg}</React.Fragment>;
      return (
        <button
          key={`${keyPrefix}_gl_${idx}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setActiveGlossaryEntry(matchedTerm);
          }}
          className="inline underline decoration-dotted decoration-[#D4AF37] underline-offset-4 font-medium hover:text-[#D4AF37] transition-colors cursor-pointer"
          title={`Ver definición de «${matchedTerm.term}»`}
        >
          {seg}
        </button>
      );
    });
  };

  const renderParagraphWithHighlights = (chapter: Chapter, text: string, pIdx: number) => {
    const matching = highlights.filter(
      (h) => h.novelId === novel.id && h.chapterId === chapter.id && h.paragraphIndex === pIdx,
    );
    if (matching.length === 0) return renderGlossaryTokens(text, `p_${pIdx}`);

    let parts: Array<{ content: string; color?: HighlightColor }> = [{ content: text }];
    for (const hl of matching) {
      const nextParts: Array<{ content: string; color?: HighlightColor }> = [];
      for (const part of parts) {
        if (part.color) {
          nextParts.push(part);
          continue;
        }
        const idx = part.content.indexOf(hl.text);
        if (idx === -1) {
          nextParts.push(part);
        } else {
          if (idx > 0) nextParts.push({ content: part.content.slice(0, idx) });
          nextParts.push({ content: hl.text, color: hl.color });
          if (idx + hl.text.length < part.content.length) {
            nextParts.push({ content: part.content.slice(idx + hl.text.length) });
          }
        }
      }
      parts = nextParts;
    }

    return parts.map((p, i) => {
      if (!p.color) {
        return <React.Fragment key={i}>{renderGlossaryTokens(p.content, `p_${pIdx}_s_${i}`)}</React.Fragment>;
      }
      const swatch = HIGHLIGHT_SWATCHES.find((s) => s.color === p.color);
      return (
        <mark
          key={i}
          className={`${swatch?.bg ?? 'bg-[#D4AF37]/30'} text-inherit rounded px-0.5`}
        >
          {p.content}
        </mark>
      );
    });
  };

  const themeClass =
    paperTheme === 'parchment'
      ? 'paper-texture-parchment'
      : paperTheme === 'ivory'
        ? 'paper-texture-ivory'
        : paperTheme === 'burgundy'
          ? 'paper-texture-burgundy'
          : 'paper-texture-dark';

  const isLightPaper = paperTheme === 'parchment' || paperTheme === 'ivory';
  const fontClass =
    fontChoice === 'cormorant'
      ? 'font-display'
      : fontChoice === 'sans'
        ? 'font-sans'
        : 'font-editorial';

  const chaptersToRender = marathonMode ? novel.chapters : activeChapter ? [activeChapter] : [];

  const commentChapter = activeCommentTarget
    ? novel.chapters.find((c) => c.id === activeCommentTarget.chapterId)
    : null;
  const allParagraphComments =
    commentChapter && activeCommentTarget
      ? commentChapter.comments.filter((c) => c.paragraphIndex === activeCommentTarget.paragraphIndex)
      : [];
  const hiddenSpoilerCommentsCount = allParagraphComments.filter((c) => c.isSpoilerOrReread).length;
  const paragraphComments = noSpoilersMode
    ? allParagraphComments.filter((c) => !c.isSpoilerOrReread)
    : allParagraphComments;

  return (
    <div className={`min-h-screen ${themeClass} transition-colors duration-300 pb-24 relative`}>
      {/* Capa CSS de Filtro de Luz Roja (Modo Lectura Nocturna) */}
      {nightRedLightEnabled && (
        <div
          aria-hidden="true"
          data-testid="night-red-light-overlay"
          className="fixed inset-0 z-[90] pointer-events-none bg-[#DC1414] mix-blend-multiply transition-opacity duration-200"
          style={{ opacity: nightRedLightOpacity }}
        />
      )}

      {/* Sticky Compact Reader Header */}
      <header className="sticky top-0 z-40 border-b border-[#3B161E] bg-[#0B090A]/95 backdrop-blur-md text-[#F5EFE6]">
        <div className="max-w-6xl mx-auto px-4 min-h-14 py-1.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              onClick={onBack}
              className="p-2 rounded-lg text-[#C9BFAF] hover:text-[#D4AF37] min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
              aria-label="Volver"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold truncate text-[#F5EFE6]">
                {novel.title}
              </p>
              <p className="text-[11px] text-[#C9BFAF] truncate flex items-center gap-1.5">
                <span>{marathonMode ? 'Modo Maratón' : activeChapter?.title}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#D4AF37] font-mono-tabular">
                  <Moon className="w-3 h-3" />
                  {String(Math.floor(sessionSeconds / 60)).padStart(2, '0')}:
                  {String(sessionSeconds % 60).padStart(2, '0')} · {readingStreak.consecutiveNights} noches
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap md:flex-nowrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!isPlusUser) {
                  setShowPlusGateModal(true);
                } else {
                  setShowAudioPlayer((prev) => !prev);
                }
              }}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                showAudioPlayer && isPlusUser
                  ? 'bg-[#D4AF37] text-[#0B090A] ring-2 ring-[#D4AF37]/40'
                  : 'bg-[#D4AF37] text-[#0B090A] hover:bg-[#E0BE4C]'
              }`}
              title={
                isPlusUser
                  ? 'Modo Audiolibro Noctabooks Plus'
                  : 'Función exclusiva de Noctabooks Plus'
              }
            >
              <Headphones className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Escuchar Audiolibro 🎧</span>
              <span className="md:hidden">Audiolibro 🎧</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowAmbientMenu((prev) => !prev);
                  setShowNightLightMenu(false);
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                  ambientMode !== 'off'
                    ? 'border-[#D4AF37] bg-[#5C1624] text-[#D4AF37]'
                    : 'border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]'
                }`}
                title="Sonidos ambiente de lectura"
                aria-label="Sonidos ambiente"
              >
                {ambientMode !== 'off' ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span className="hidden lg:inline">
                  {ambientMode === 'off' ? 'Ambiente' : ambientMode}
                </span>
              </button>

              {showAmbientMenu && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#D4AF37]/40 bg-[#140F11] p-4 shadow-2xl z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                      Sonidos Ambiente
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAmbientMenu(false)}
                      className="text-[#9C8D80] hover:text-[#F5EFE6]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {[
                      { id: 'lluvia', label: 'Lluvia nocturna' },
                      { id: 'chimenea', label: 'Chimenea encendida' },
                      { id: 'biblioteca', label: 'Biblioteca silenciosa' },
                      { id: 'piano', label: 'Piano melancólico' },
                      { id: 'off', label: 'Apagar sonido' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectAmbient(opt.id as AmbientMode)}
                        className={`w-full text-left rounded-lg px-3 py-2 text-xs font-medium transition-colors flex items-center justify-between ${
                          ambientMode === opt.id
                            ? 'bg-[#5C1624] text-[#D4AF37] border border-[#D4AF37]/60'
                            : 'bg-[#0B090A] text-[#E3D8CA] border border-[#251116] hover:border-[#D4AF37]/40'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {ambientMode === opt.id && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                  <div className="pt-1 border-t border-[#251116]">
                    <div className="flex justify-between text-[11px] text-[#C9BFAF] mb-1">
                      <span>Volumen suave</span>
                      <span className="font-mono-tabular">{Math.round(ambientVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.05"
                      max="0.85"
                      step="0.05"
                      value={ambientVolume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setAmbientVolume(val);
                        ambientAudio.setVolume(val);
                      }}
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Botón Modo Lectura Nocturna (Filtro de luz roja con opacidad ajustable) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowAmbientMenu(false);
                  if (!nightRedLightEnabled) {
                    setNightRedLightEnabled(true);
                    setShowNightLightMenu(true);
                  } else {
                    setShowNightLightMenu((prev) => !prev);
                  }
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                  nightRedLightEnabled
                    ? 'border-red-400/70 bg-[#5C1624] text-[#F5EFE6] ring-1 ring-red-500/30'
                    : 'border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]'
                }`}
                title="Modo Lectura Nocturna (filtro de luz roja para proteger la vista)"
                aria-label="Modo Lectura Nocturna"
              >
                <span className="relative flex items-center">
                  <Moon className={`w-3.5 h-3.5 ${nightRedLightEnabled ? 'text-red-300' : 'text-[#D4AF37]'}`} />
                  {nightRedLightEnabled && (
                    <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-red-400" />
                  )}
                </span>
                <span className="hidden lg:inline">
                  {nightRedLightEnabled
                    ? `Nocturna · ${Math.round(nightRedLightOpacity * 100)}%`
                    : 'Modo Lectura Nocturna'}
                </span>
              </button>

              {showNightLightMenu && (
                <div className="fixed sm:absolute right-3 sm:right-0 top-24 sm:top-auto sm:mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#D4AF37]/40 bg-[#140F11] p-4 shadow-2xl z-50 space-y-3 text-[#F5EFE6]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                        Modo Lectura Nocturna
                      </span>
                      <p className="text-[11px] text-[#C9BFAF] mt-0.5 leading-snug">
                        Filtro de luz roja suave para cuidar tu vista al leer de noche.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNightLightMenu(false)}
                      className="text-[#9C8D80] hover:text-[#F5EFE6] p-0.5"
                      aria-label="Cerrar panel de luz roja"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setNightRedLightEnabled((prev) => !prev)}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-semibold border transition-colors flex items-center justify-between ${
                      nightRedLightEnabled
                        ? 'border-red-400/60 bg-[#5C1624] text-[#F5EFE6]'
                        : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Moon className={`w-3.5 h-3.5 ${nightRedLightEnabled ? 'text-red-300' : 'text-[#D4AF37]'}`} />
                      <span>{nightRedLightEnabled ? 'Filtro de luz roja activo' : 'Activar filtro de luz roja'}</span>
                    </span>
                    <span
                      className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded ${
                        nightRedLightEnabled
                          ? 'bg-red-500/20 text-red-200 border border-red-400/40'
                          : 'bg-[#1C1417] text-[#9C8D80]'
                      }`}
                    >
                      {nightRedLightEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div className="pt-1 border-t border-[#251116] space-y-2">
                    <div className="flex justify-between text-[11px] text-[#C9BFAF]">
                      <span>Intensidad de luz roja</span>
                      <span className="font-mono-tabular text-[#D4AF37] font-semibold">
                        {Math.round(nightRedLightOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.10"
                      max="0.80"
                      step="0.05"
                      value={nightRedLightOpacity}
                      onChange={(e) => {
                        setNightRedLightOpacity(Number(e.target.value));
                        if (!nightRedLightEnabled) setNightRedLightEnabled(true);
                      }}
                      aria-label="Opacidad del filtro de luz roja"
                      className="w-full accent-[#D4AF37]"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: 'Suave', value: 0.2 },
                        { label: 'Medio', value: 0.4 },
                        { label: 'Intenso', value: 0.65 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setNightRedLightOpacity(preset.value);
                            setNightRedLightEnabled(true);
                          }}
                          className={`rounded-lg py-1 text-[11px] border transition-colors ${
                            nightRedLightEnabled && Math.abs(nightRedLightOpacity - preset.value) < 0.03
                              ? 'border-[#D4AF37] bg-[#5C1624] text-[#D4AF37] font-semibold'
                              : 'border-[#251116] bg-[#0B090A] text-[#C9BFAF] hover:border-[#D4AF37]/50'
                          }`}
                        >
                          {preset.label} ({Math.round(preset.value * 100)}%)
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setNoSpoilersMode((prev) => !prev)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                noSpoilersMode
                  ? 'border-[#D4AF37]/70 bg-[#5C1624] text-[#D4AF37]'
                  : 'border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]'
              }`}
              title="Filtrar comentarios de relectura con pistas del final"
            >
              {noSpoilersMode ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span className="hidden xl:inline">
                {noSpoilersMode ? 'Sin spoilers' : 'Ver spoilers'}
              </span>
            </button>

            <button
              onClick={() => setShowNotebook(true)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                privateNote.trim().length > 0
                  ? 'border-[#D4AF37]/70 bg-[#5C1624] text-[#D4AF37]'
                  : 'border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:border-[#D4AF37]'
              }`}
              title="Libreta privada por novela"
            >
              <NotebookPen className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Libreta</span>
            </button>

            <button
              onClick={() => setMarathonMode(!marathonMode)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                marathonMode
                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                  : 'border-[#3B161E] bg-[#140F11] text-[#C9BFAF]'
              }`}
            >
              Maratón
            </button>

            {novel.characters.length > 0 && (
              <button
                onClick={() => onOpenCharacterStudio(novel.id)}
                className="p-2 rounded-lg border border-[#3B161E] bg-[#140F11] text-[#D4AF37] hover:border-[#D4AF37]"
                title="Árbol Genealógico y Personajes"
                aria-label="Árbol Genealógico y Personajes"
              >
                <GitFork className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={() => onDownloadOffline(novel)}
              className={`p-2 rounded-lg border transition-colors ${
                isOfflineDownloaded
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                  : 'border-[#3B161E] bg-[#140F11] text-[#D4AF37]'
              }`}
              title={isOfflineDownloaded ? 'Guardado sin internet' : 'Descargar para leer sin internet'}
              aria-label="Descargar sin internet"
            >
              {isOfflineDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-lg border border-[#3B161E] bg-[#140F11] text-[#D4AF37] hover:border-[#D4AF37]"
              title="Tipografía y fondo"
              aria-label="Tipografía y fondo"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {activeChapter && (
              <button
                onClick={() => onReportChapter(activeChapter.id, `${novel.title} · ${activeChapter.title}`)}
                className="p-2 rounded-lg border border-[#3B161E] bg-[#140F11] text-[#C9BFAF] hover:text-red-400"
                title="Denunciar capítulo"
                aria-label="Denunciar capítulo"
              >
                <Flag className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Fixed Top Unobstructed Highlight & Quote Bar (anchored right below header, never at bottom or over text) */}
        {selectedQuote && (
          <div className="border-t border-[#D4AF37]/40 bg-[#5C1624] px-4 py-2.5 shadow-lg">
            <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#F5EFE6] mr-1">Subrayar:</span>
                {HIGHLIGHT_SWATCHES.map((sw) => (
                  <button
                    key={sw.color}
                    onClick={() => applyHighlightColor(sw.color)}
                    className="w-7 h-7 rounded-full border-2 border-[#F5EFE6]/80 hover:scale-110 transition-transform"
                    style={{ backgroundColor: sw.hex }}
                    title={sw.label}
                    aria-label={`Subrayar en ${sw.label}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenCommentFromQuote}
                  className="flex items-center gap-1.5 rounded-lg bg-[#0B090A] border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-medium text-[#F5EFE6] hover:border-[#D4AF37]"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Comentar frase</span>
                </button>
                <button
                  onClick={handleGenerateQuoteCard}
                  className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Compartir Cita</span>
                </button>
                <button
                  onClick={() => setSelectedQuote(null)}
                  className="p-1.5 text-[#F5EFE6]/70 hover:text-white"
                  aria-label="Cerrar barra de selección"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Settings Panel */}
        {showSettings && (
          <div className="border-t border-[#3B161E] bg-[#140F11] px-4 py-4">
            <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
              <div>
                <p className="text-[#C9BFAF] mb-2">Tipografía</p>
                <div className="flex gap-1.5">
                  {[
                    { id: 'lora', label: 'Lora' },
                    { id: 'cormorant', label: 'Editorial' },
                    { id: 'sans', label: 'Moderna' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFontChoice(f.id as FontChoice)}
                      className={`flex-1 rounded-lg py-1.5 border ${
                        fontChoice === f.id
                          ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                          : 'border-[#3B161E] text-[#C9BFAF]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[#C9BFAF] mb-2">Tamaño ({fontSize}px)</p>
                <input
                  type="range"
                  min="15"
                  max="23"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full accent-[#D4AF37]"
                />
              </div>

              <div>
                <p className="text-[#C9BFAF] mb-2">Interlineado ({lineHeight})</p>
                <input
                  type="range"
                  min="1.5"
                  max="2.2"
                  step="0.05"
                  value={lineHeight}
                  onChange={(e) => setLineHeight(Number(e.target.value))}
                  className="w-full accent-[#D4AF37]"
                />
              </div>

              <div>
                <p className="text-[#C9BFAF] mb-2">Papel y Fondo</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'dark', label: 'Negro', color: '#0B090A' },
                    { id: 'burgundy', label: 'Vino', color: '#290D14' },
                    { id: 'parchment', label: 'Hoja', color: '#F4ECD8' },
                    { id: 'ivory', label: 'Marfil', color: '#FAF6EE' },
                  ].map((bg) => (
                    <button
                      key={bg.id}
                      onClick={() => setPaperTheme(bg.id as PaperTheme)}
                      className={`rounded-lg py-1.5 text-[11px] font-medium border ${
                        paperTheme === bg.id ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]' : 'border-[#3B161E]'
                      }`}
                      style={{
                        backgroundColor: bg.color,
                        color: bg.id === 'parchment' || bg.id === 'ivory' ? '#231B16' : '#F5EFE6',
                      }}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[#C9BFAF]">Luz roja ({Math.round(nightRedLightOpacity * 100)}%)</span>
                  <button
                    type="button"
                    onClick={() => setNightRedLightEnabled((prev) => !prev)}
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold border ${
                      nightRedLightEnabled
                        ? 'border-red-400/60 bg-[#5C1624] text-red-200'
                        : 'border-[#3B161E] bg-[#0B090A] text-[#9C8D80]'
                    }`}
                  >
                    {nightRedLightEnabled ? 'Activo' : 'Apagado'}
                  </button>
                </div>
                <input
                  type="range"
                  min="0.10"
                  max="0.80"
                  step="0.05"
                  value={nightRedLightOpacity}
                  onChange={(e) => {
                    setNightRedLightOpacity(Number(e.target.value));
                    if (!nightRedLightEnabled) setNightRedLightEnabled(true);
                  }}
                  aria-label="Intensidad de luz roja nocturna"
                  className="w-full accent-[#D4AF37]"
                />
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Auto-bookmark restored notification */}
      {bookmarkToast && (
        <div className="max-w-2xl mx-auto px-5 sm:px-8 pt-5">
          <div className="rounded-xl border border-[#D4AF37]/50 bg-[#140F11] px-4 py-2.5 text-xs text-[#D4AF37] flex items-center gap-2">
            <BookmarkCheck className="w-4 h-4 shrink-0" />
            <span>{bookmarkToast}</span>
          </div>
        </div>
      )}

      {/* Copy / Right-click copyright protection toast */}
      {copyGuardToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-xl border border-[#D4AF37]/60 bg-[#140F11]/95 px-4 py-3 text-xs text-[#F5EFE6] shadow-2xl flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>{copyGuardToast}</span>
        </div>
      )}

      {/* Main Reading Canvas (protected against right-click & bulk copying) */}
      <main
        className="max-w-2xl mx-auto px-5 sm:px-8 pt-10 space-y-14"
        onMouseUp={handleTextSelection}
        onTouchEnd={handleTextSelection}
        onCopy={handleReaderCopy}
        onContextMenu={(e) => {
          e.preventDefault();
          showCopyGuardNotice(
            'Clic derecho deshabilitado para proteger los derechos de autor. Seleccioná frases cortas para subrayar o compartir cita.',
          );
        }}
      >
        {chaptersToRender.map((chapter) => (
          <article key={chapter.id} className="space-y-6">
            <div className="border-b pb-5" style={{ borderColor: isLightPaper ? '#D6CEBE' : '#2E161C' }}>
              <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-2">
                {novel.title} · {novel.authorName}
                {novel.coAuthorName ? ` & ${novel.coAuthorName}` : ''}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold">
                {chapter.title}
              </h1>

              {(novel.tropes?.length || novel.triggerWarnings?.length) ? (
                <div className="mt-2.5 space-y-1 text-[11px]">
                  {novel.tropes && novel.tropes.length > 0 && (
                    <p className="text-[#D4AF37] font-medium">
                      Tropes: {novel.tropes.join(' · ')}
                    </p>
                  )}
                  {novel.triggerWarnings && novel.triggerWarnings.length > 0 && (
                    <p className={isLightPaper ? 'text-amber-800' : 'text-amber-300/90'}>
                      <AlertTriangle className="w-3 h-3 inline mr-1 -mt-0.5" />
                      Advertencias de contenido: {novel.triggerWarnings.join(' · ')}
                    </p>
                  )}
                </div>
              ) : null}

              {chapter.soundtrack && (
                <div
                  className={`mt-3 flex items-center gap-2 text-xs ${
                    isLightPaper ? 'text-stone-700' : 'text-[#E3D8CA]'
                  }`}
                >
                  <Music2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <span>
                    Banda sonora sugerida: <em className="text-[#D4AF37]">{chapter.soundtrack}</em>
                  </span>
                </div>
              )}

              <p className={`text-xs mt-2 ${isLightPaper ? 'text-stone-600' : 'text-[#A89A8E]'}`}>
                Tocá cualquier párrafo para abrir comentarios{novel.glossary && novel.glossary.length > 0 ? ', o tocá las palabras subrayadas para abrir el glosario flotante' : ''}.
              </p>
            </div>

            <div className={`space-y-6 ${fontClass}`} style={{ fontSize: `${fontSize}px`, lineHeight }}>
              {chapter.paragraphs.map((para, pIdx) => {
                if (isDividerParagraph(para)) {
                  const sym =
                    SCENE_DIVIDERS.find((d) => d.id === (chapter.sceneDivider || novel.sceneDivider || 'luna'))
                      ?.symbol ?? '☾';
                  return (
                    <div
                      key={pIdx}
                      data-paragraph-index={pIdx}
                      data-chapter-id={chapter.id}
                      className="py-3 flex items-center justify-center gap-4 select-none"
                      aria-label="Separador de escena"
                    >
                      <span className="h-px w-16 bg-[#D4AF37]/40" />
                      <span className="text-lg text-[#D4AF37]">{sym}</span>
                      <span className="h-px w-16 bg-[#D4AF37]/40" />
                    </div>
                  );
                }

                const visibleComments = noSpoilersMode
                  ? chapter.comments.filter((c) => c.paragraphIndex === pIdx && !c.isSpoilerOrReread)
                  : chapter.comments.filter((c) => c.paragraphIndex === pIdx);
                const paraCommentCount = visibleComments.length;
                const isBeingReadAloud =
                  audioPlaying && activeChapter?.id === chapter.id && audioParagraphIdx === pIdx;
                return (
                  <div
                    key={pIdx}
                    data-paragraph-index={pIdx}
                    data-chapter-id={chapter.id}
                    className={`group relative pr-9 transition-colors rounded-lg ${
                      isBeingReadAloud ? 'bg-[#D4AF37]/10 px-3 py-1.5 -mx-3 border-l-2 border-[#D4AF37]' : ''
                    }`}
                  >
                    <p
                      className={
                        pIdx === 0
                          ? 'first-letter:text-5xl first-letter:font-display first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-[#D4AF37]'
                          : ''
                      }
                    >
                      {renderParagraphWithHighlights(chapter, para, pIdx)}
                    </p>
                    <button
                      onClick={() =>
                        setActiveCommentTarget({
                          chapterId: chapter.id,
                          paragraphIndex: pIdx,
                        })
                      }
                      className={`absolute right-0 top-1 flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] transition-opacity ${
                        paraCommentCount > 0
                          ? 'opacity-100 text-[#D4AF37] bg-[#5C1624]/40'
                          : 'opacity-40 group-hover:opacity-100 text-[#9C8D80] hover:text-[#D4AF37]'
                      }`}
                      title="Comentarios en este párrafo"
                      aria-label={`Comentarios del párrafo ${pIdx + 1}`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {paraCommentCount > 0 && (
                        <span className="font-mono-tabular">{paraCommentCount}</span>
                      )}
                    </button>
                  </div>
                );
              })}

              <div className="pt-2 flex items-center justify-center gap-4 select-none opacity-80">
                <span className="h-px w-12 bg-[#D4AF37]/30" />
                <span className="text-sm text-[#D4AF37]">{dividerSymbol}</span>
                <span className="h-px w-12 bg-[#D4AF37]/30" />
              </div>
            </div>

            {/* Encuesta dentro del capítulo */}
            {chapter.poll && (
              <div
                className={`mt-10 rounded-2xl border p-6 ${
                  isLightPaper
                    ? 'border-[#C9BCAA] bg-[#EBE1CC]'
                    : 'border-[#5C1624] bg-[#140F11]'
                }`}
              >
                <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
                  Encuesta del capítulo
                </p>
                <h3 className="font-display text-2xl font-semibold mb-4">
                  {chapter.poll.question}
                </h3>
                <div className="space-y-2.5">
                  {chapter.poll.options.slice(0, 4).map((opt) => {
                    const total = chapter.poll!.options.reduce((s, o) => s + o.votes, 0);
                    const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                    const voted = chapter.poll!.userVotedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => onVotePoll(novel.id, chapter.id, opt.id)}
                        className={`w-full text-left rounded-xl border p-3.5 relative overflow-hidden transition-colors ${
                          voted
                            ? 'border-[#D4AF37]'
                            : isLightPaper
                              ? 'border-[#C9BCAA]'
                              : 'border-[#3B161E]'
                        }`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-[#D4AF37]/20 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                        <div className="relative flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium">{opt.label}</span>
                          <span className="font-mono-tabular text-xs font-semibold text-[#D4AF37]">
                            {pct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5 Reacciones rápidas al final del capítulo */}
            <div
              className={`mt-8 rounded-2xl border p-5 space-y-3 ${
                isLightPaper
                  ? 'border-[#C9BCAA] bg-[#EBE1CC]'
                  : 'border-[#3B161E] bg-[#140F11]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs uppercase tracking-wider text-[#D4AF37] font-semibold">
                  Reacciones rápidas al terminar este capítulo
                </p>
                <span className={`text-[11px] font-mono-tabular ${isLightPaper ? 'text-stone-600' : 'text-[#9C8D80]'}`}>
                  {Object.values(
                    chapterReactions[chapter.id]?.counts ?? {
                      destroyed: 0,
                      fire: 0,
                      shocked: 0,
                      next_now: 0,
                      love_hate: 0,
                    },
                  ).reduce((acc, n) => acc + n, 0)}{' '}
                  lectores/as reaccionaron
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {CHAPTER_REACTION_META.map((meta) => {
                  const state = chapterReactions[chapter.id];
                  const count = state?.counts[meta.key] ?? 0;
                  const active = state?.userReaction === meta.key;
                  return (
                    <button
                      key={meta.key}
                      type="button"
                      onClick={() => onToggleChapterReaction(chapter.id, meta.key)}
                      className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors min-h-[40px] ${
                        active
                          ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                          : isLightPaper
                            ? 'border-[#C9BCAA] bg-[#FAF6EE] text-[#231B16] hover:border-[#5C1624]'
                            : 'border-[#3B161E] bg-[#0B090A] text-[#E3D8CA] hover:border-[#D4AF37]/60'
                      }`}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.label}</span>
                      <span className="font-mono-tabular font-semibold text-[#D4AF37]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        ))}

        {/* Navegación de capítulos cuando no está en Modo Maratón */}
        {!marathonMode && novel.chapters.length > 1 && (
          <div className="flex items-center justify-between gap-4 pt-6 border-t border-[#3B161E]">
            <button
              disabled={chapterIndex === 0}
              onClick={() => {
                setChapterIndex((i) => Math.max(0, i - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 rounded-xl border border-[#3B161E] bg-[#140F11] px-4 py-2.5 text-xs font-medium text-[#F5EFE6] disabled:opacity-35"
            >
              <ChevronLeft className="w-4 h-4 text-[#D4AF37]" />
              <span>Anterior</span>
            </button>

            <span className="font-mono-tabular text-xs text-[#C9BFAF]">
              Cap. {chapterIndex + 1} / {novel.chapters.length}
            </span>

            <button
              disabled={chapterIndex >= novel.chapters.length - 1}
              onClick={() => {
                setChapterIndex((i) => Math.min(novel.chapters.length - 1, i + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] disabled:opacity-35"
            >
              <span>Siguiente capítulo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Fin de capítulo / obra: Reseña rápida sin spoilers + Vibras */}
        <section
          className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
            isLightPaper
              ? 'border-[#C9BCAA] bg-[#EBE1CC]'
              : 'border-[#5C1624] bg-[#140F11]'
          }`}
        >
          <div>
            <p className="text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
              Al terminar · Opinión y Tropes
            </p>
            <p className="font-display text-xl font-semibold">
              ¿Qué vibras te dejó esta lectura?
            </p>
            <p className={`text-xs mt-0.5 ${isLightPaper ? 'text-stone-700' : 'text-[#C9BFAF]'}`}>
              Etiquetá tropes como Enemies to Lovers o Slow Burn y dejá tu reseña con aviso opcional de spoilers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenReviews(novel)}
            className="flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Reseñar y etiquetar Vibras ({reviewsCount})</span>
          </button>
        </section>
      </main>

      {/* Libreta Privada por Novela (Drawer lateral) */}
      {showNotebook && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md h-full bg-[#120D0F] border-l border-[#5C1624] flex flex-col text-[#F5EFE6]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#3B161E]">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#D4AF37]">
                  Libreta Privada · Solo vos la ves
                </p>
                <h3 className="font-display text-2xl font-semibold truncate max-w-[280px]">
                  {novel.title}
                </h3>
              </div>
              <button
                onClick={() => setShowNotebook(false)}
                className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar libreta privada"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 flex-1 flex flex-col gap-3">
              <p className="text-xs text-[#C9BFAF] leading-relaxed">
                Anotá tus teorías, sospechosos, linajes o frases que quieras recordar mientras leés. Se guarda automáticamente sin conexión.
              </p>
              <textarea
                value={privateNote}
                onChange={(e) => onUpdatePrivateNote(novel.id, e.target.value)}
                placeholder="Escribí aquí tus teorías sobre la trama..."
                className="flex-1 w-full rounded-xl border border-[#3B161E] bg-[#0B090A] p-4 text-sm leading-relaxed text-[#F5EFE6] placeholder-[#6E625B] focus:border-[#D4AF37] focus:outline-none resize-none"
              />
              <div className="flex items-center justify-between text-[11px] text-[#9C8D80]">
                <span>Guardado automático local e offline</span>
                <span className="font-mono-tabular">{privateNote.length} caracteres</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Diccionario / Glosario Flotante sin perder el lugar de lectura */}
      {activeGlossaryEntry && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-2xl border border-[#D4AF37]/60 bg-[#140F11]/98 p-4 shadow-2xl backdrop-blur-md text-[#F5EFE6]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#D4AF37]">
                <BookOpenText className="w-3.5 h-3.5" />
                <span>Glosario de {novel.title} · {activeGlossaryEntry.category}</span>
              </div>
              <h4 className="font-display text-2xl font-semibold text-[#F5EFE6] mt-0.5 capitalize">
                {activeGlossaryEntry.term}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveGlossaryEntry(null)}
              className="p-1.5 text-[#C9BFAF] hover:text-[#F5EFE6]"
              aria-label="Cerrar glosario flotante"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#E3D8CA]">
            {activeGlossaryEntry.definition}
          </p>
        </div>
      )}

      {/* Panel lateral de comentarios por párrafo */}
      {activeCommentTarget && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md h-full bg-[#120D0F] border-l border-[#3B161E] flex flex-col text-[#F5EFE6]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#3B161E]">
              <div>
                <p className="text-xs text-[#D4AF37]">Párrafo {activeCommentTarget.paragraphIndex + 1}</p>
                <h3 className="font-display text-2xl font-semibold">Comentarios</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNoSpoilersMode((prev) => !prev)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    noSpoilersMode
                      ? 'border-[#D4AF37] bg-[#5C1624] text-[#D4AF37]'
                      : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{noSpoilersMode ? 'Sin Spoilers' : 'Todos'}</span>
                </button>
                <button
                  onClick={() => setActiveCommentTarget(null)}
                  className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
                  aria-label="Cerrar panel de comentarios"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {activeCommentTarget.quoteSnippet && (
              <div className="mx-5 mt-4 rounded-xl border border-[#5C1624] bg-[#1A0B0F] p-3 text-xs italic text-[#E3D8CA]">
                «{activeCommentTarget.quoteSnippet}»
              </div>
            )}

            {noSpoilersMode && hiddenSpoilerCommentsCount > 0 && (
              <div className="mx-5 mt-3 rounded-xl border border-[#D4AF37]/30 bg-[#140F11] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] text-[#C9BFAF]">
                <span>
                  {hiddenSpoilerCommentsCount} comentario(s) de relectura oculto(s) por Modo Sin Spoilers.
                </span>
                <button
                  type="button"
                  onClick={() => setNoSpoilersMode(false)}
                  className="text-[#D4AF37] font-semibold whitespace-nowrap hover:underline"
                >
                  Mostrar igual
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {paragraphComments.length === 0 ? (
                <p className="text-xs text-[#9C8D80]">
                  {hiddenSpoilerCommentsCount > 0 && noSpoilersMode
                    ? 'Todos los comentarios de este párrafo contienen pistas de relectura.'
                    : 'Sé la primera persona en dejar una reacción sobre este fragmento.'}
                </p>
              ) : (
                paragraphComments.map((c) => (
                  <div key={c.id} className="rounded-xl border border-[#2B141A] bg-[#0B090A] p-3.5">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#D4AF37]">
                        {c.authorName}
                        {c.isSpoilerOrReread && (
                          <span className="ml-2 text-[10px] font-normal text-amber-300">
                            · Relectura / Spoilers
                          </span>
                        )}
                      </span>
                      <span className="text-[#8D7D72]">{c.createdAt}</span>
                    </div>
                    {c.quoteSnippet && (
                      <p className="text-[11px] italic text-[#A89A8E] mb-1.5">
                        «{c.quoteSnippet}»
                      </p>
                    )}
                    <p className="text-xs leading-relaxed text-[#F5EFE6]">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentInput.trim()) return;
                onAddComment(
                  novel.id,
                  activeCommentTarget.chapterId,
                  activeCommentTarget.paragraphIndex,
                  commentInput.trim(),
                  activeCommentTarget.quoteSnippet,
                  commentIsSpoiler,
                );
                setCommentInput('');
                setCommentIsSpoiler(false);
              }}
              className="p-4 border-t border-[#3B161E] bg-[#0B090A] space-y-2.5"
            >
              <label className="flex items-center gap-2 text-[11px] text-[#C9BFAF] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={commentIsSpoiler}
                  onChange={(e) => setCommentIsSpoiler(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#D4AF37] bg-[#140F11] accent-[#D4AF37]"
                />
                <span>Marcar como comentario de relectura / contiene pistas del final</span>
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder={`Comentar como ${readerName}...`}
                  className="flex-1 rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B090A]"
                >
                  Enviar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reproductor Flotante Minimalista de Audiolibro (Exclusivo Noctabooks Plus) */}
      {isPlusUser && showAudioPlayer && activeChapter && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-2xl rounded-2xl border border-[#D4AF37]/60 bg-[#120B0E]/96 backdrop-blur-md p-4 shadow-2xl text-[#F5EFE6] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/40 bg-[#5C1624] shrink-0">
                <Headphones className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                  Audiolibro Noctabooks Plus · Párrafo {audioParagraphIdx + 1} / {activeChapter.paragraphs.length}
                </p>
                <p className="text-xs text-[#E3D8CA] truncate">{activeChapter.title}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {sleepRemainingSec !== null && (
                <span className="font-mono-tabular text-[11px] text-[#D4AF37] mr-1">
                  {Math.floor(sleepRemainingSec / 60)}:{String(sleepRemainingSec % 60).padStart(2, '0')}
                </span>
              )}
              <button
                type="button"
                onClick={() => speakParagraphAt(Math.max(0, audioParagraphIdx - 1))}
                className="p-2 rounded-lg border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:text-[#D4AF37]"
                title="Párrafo anterior"
                aria-label="Párrafo anterior"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleToggleAudiobookPlay}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D4AF37] text-[#0B090A] hover:bg-[#E0BE4C]"
                title={audioPlaying && !audioPaused ? 'Pausar' : 'Reproducir'}
                aria-label={audioPlaying && !audioPaused ? 'Pausar' : 'Reproducir'}
              >
                {audioPlaying && !audioPaused ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => speakParagraphAt(audioParagraphIdx + 1)}
                className="p-2 rounded-lg border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:text-[#D4AF37]"
                title="Siguiente párrafo"
                aria-label="Siguiente párrafo"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleStopAudiobook}
                className="p-2 rounded-lg border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:text-red-300"
                title="Detener"
                aria-label="Detener audiolibro"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  handleStopAudiobook();
                  setShowAudioPlayer(false);
                }}
                className="p-1.5 text-[#9C8D80] hover:text-[#F5EFE6]"
                aria-label="Cerrar reproductor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#2B141A] text-xs">
            {/* Acento en español */}
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-[#C9BFAF]">Acento en español</span>
              <select
                value={audioAccent}
                onChange={(e) => {
                  const next = e.target.value as typeof audioAccent;
                  setAudioAccent(next);
                  audioAccentRef.current = next;
                  if (audioPlaying && !audioPaused) {
                    speakParagraphAt(audioParagraphIdx, { accent: next });
                  }
                }}
                className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              >
                {AUDIOBOOK_ACCENTS.map((acc) => (
                  <option key={acc.code} value={acc.code}>
                    {acc.label} ({acc.code})
                  </option>
                ))}
              </select>
            </label>

            {/* Voz + Velocidad */}
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#C9BFAF]">Voz</span>
                <select
                  value={audioGender}
                  onChange={(e) => {
                    const next = e.target.value as 'femenina' | 'masculina';
                    setAudioGender(next);
                    audioGenderRef.current = next;
                    if (audioPlaying && !audioPaused) {
                      speakParagraphAt(audioParagraphIdx, { gender: next });
                    }
                  }}
                  className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="femenina">Femenina</option>
                  <option value="masculina">Masculina</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#C9BFAF]">Velocidad</span>
                <select
                  value={audioRate}
                  onChange={(e) => {
                    const next = Number(e.target.value) as 0.8 | 1 | 1.25 | 1.5;
                    setAudioRate(next);
                    audioRateRef.current = next;
                    if (audioPlaying && !audioPaused) {
                      speakParagraphAt(audioParagraphIdx, { rate: next });
                    }
                  }}
                  className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2 py-1.5 text-xs text-[#F5EFE6] font-mono-tabular focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value={0.8}>0.8x</option>
                  <option value={1}>1x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                </select>
              </label>
            </div>

            {/* Temporizador de apagado */}
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-[#C9BFAF] flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#D4AF37]" />
                Temporizador de apagado
              </span>
              <select
                value={sleepTimerOption}
                onChange={(e) => {
                  const val = e.target.value as typeof sleepTimerOption;
                  setSleepTimerOption(val);
                  if (val === '15') setSleepRemainingSec(15 * 60);
                  else if (val === '30') setSleepRemainingSec(30 * 60);
                  else if (val === '45') setSleepRemainingSec(45 * 60);
                  else setSleepRemainingSec(null);
                }}
                className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2.5 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="off">Sin temporizador</option>
                <option value="15">Apagar en 15 min</option>
                <option value="30">Apagar en 30 min</option>
                <option value="45">Apagar en 45 min</option>
                <option value="chapter">Al finalizar el capítulo</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* Modal Invitación Noctabooks Plus cuando una usuaria gratuita toca Audiolibro */}
      {showPlusGateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#140F11] p-6 sm:p-7 shadow-2xl space-y-5 text-[#F5EFE6]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/60 bg-[#5C1624]">
                  <Headphones className="w-5 h-5 text-[#D4AF37]" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-semibold">
                    Exclusivo Noctabooks Plus
                  </p>
                  <h3 className="font-display text-2xl font-semibold">
                    Escuchá tus capítulos en voz alta
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPlusGateModal(false)}
                className="p-1.5 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar aviso Plus"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#E3D8CA]">
              El Modo Audiolibro con selector de acento (Argentina, España, México, Colombia, Chile y EE. UU. Latino) es un beneficio de <strong>Noctabooks Plus</strong>. Podés desbloquearlo <strong>GRATIS</strong> invitando a 3 amigos o amigas con tu código único o anotarte en la lista de espera.
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowPlusGateModal(false);
                  onGoToReferrals();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
              >
                <Users className="w-4 h-4" />
                <span>Desbloquear gratis invitando a 3 amigos o amigas</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onJoinPlusWaitlist();
                }}
                className={`w-full flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-semibold transition-colors ${
                  plusWaitlistJoined
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                    : 'border-[#D4AF37]/50 bg-[#5C1624] text-[#F5EFE6] hover:bg-[#701B2D]'
                }`}
              >
                {plusWaitlistJoined ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4 text-[#D4AF37]" />}
                <span>
                  {plusWaitlistJoined ? 'Ya estás en la lista de espera' : 'Unirme a la lista de espera'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Compartir Cita en formato Vertical Historia 9:16 + Share nativo sin link */}
      {quoteToShare && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/40 bg-[#140F11] p-5 sm:p-6 space-y-4 my-auto text-[#F5EFE6]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#D4AF37]">
                  Formato Historia 9:16 · Sin letras encimadas
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  Compartir Cita en Historias
                </h3>
              </div>
              <button
                onClick={() => setQuoteToShare(null)}
                className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
                aria-label="Cerrar tarjeta de cita"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Vertical 9:16 Canvas Card (360 x 640 CSS pixels -> crisp 1080 x 1920 at scale: 3) */}
            <div className="flex justify-center">
              <div className="overflow-hidden rounded-2xl border border-[#3B161E] shadow-2xl max-h-[60vh] flex items-center justify-center bg-[#0B090A]">
                <div
                  ref={quoteCardRef}
                  style={{
                    width: '360px',
                    height: '640px',
                    backgroundColor: '#0B090A',
                    backgroundImage: 'radial-gradient(circle at 50% 18%, #2E0C15 0%, #0B090A 72%)',
                    color: '#F5EFE6',
                    padding: '38px 28px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    fontFamily: 'Lora, Georgia, serif',
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      border: '1px solid rgba(212, 175, 55, 0.38)',
                      backgroundColor: 'rgba(19, 11, 14, 0.92)',
                      padding: '36px 26px',
                      borderRadius: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxSizing: 'border-box',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          letterSpacing: '0.24em',
                          textTransform: 'uppercase',
                          color: '#D4AF37',
                          fontWeight: 600,
                        }}
                      >
                        NOCTABOOKS
                      </span>
                      <span style={{ color: '#D4AF37', fontSize: '15px' }}>☾</span>
                    </div>

                    <div
                      style={{
                        margin: '20px 0',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        flex: 1,
                        minHeight: 0,
                        overflow: 'hidden',
                      }}
                    >
                      <p
                        style={{
                          fontSize:
                            quoteToShare.length > 420
                              ? '13px'
                              : quoteToShare.length > 280
                                ? '15px'
                                : quoteToShare.length > 170
                                  ? '18px'
                                  : '21px',
                          lineHeight: quoteToShare.length > 360 ? '1.58' : '1.76',
                          fontStyle: 'italic',
                          color: '#F5EFE6',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                          margin: 0,
                          letterSpacing: '0.01em',
                        }}
                      >
                        “{quoteToShare}”
                      </p>
                    </div>

                    <div
                      style={{
                        borderTop: '1px solid rgba(212, 175, 55, 0.28)',
                        paddingTop: '18px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '15px',
                            fontWeight: 600,
                            color: '#F5EFE6',
                            lineHeight: '1.35',
                          }}
                        >
                          {novel.title}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#C9BFAF',
                            marginTop: '4px',
                            lineHeight: '1.35',
                          }}
                        >
                          {novel.authorName}
                          {novel.coAuthorName ? ` & ${novel.coAuthorName}` : ''}
                        </div>
                      </div>
                      <div
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '50%',
                          border: '1px solid #D4AF37',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#D4AF37',
                          fontSize: '14px',
                          flexShrink: 0,
                        }}
                      >
                        {dividerSymbol}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {shareFeedback && (
              <p className="text-xs text-[#D4AF37] text-center">{shareFeedback}</p>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={generatingQuoteImg || !quoteImageBlob}
                onClick={handleNativeShareStory}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C] disabled:opacity-50"
              >
                <Share2 className="w-4 h-4" />
                <span>
                  {generatingQuoteImg ? 'Preparando...' : 'Compartir en Historias'}
                </span>
              </button>

              {quoteImageUrl && (
                <a
                  href={quoteImageUrl}
                  download={`cita-${novel.id}-9x16.png`}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#5C1624] px-4 py-2.5 text-xs font-semibold text-[#F5EFE6] hover:bg-[#701B2D]"
                >
                  <Download className="w-4 h-4 text-[#D4AF37]" />
                  <span>Descargar imagen</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
