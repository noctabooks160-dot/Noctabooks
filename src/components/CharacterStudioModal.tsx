import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  GitFork,
  Link2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Unlock,
  Upload,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  CharacterAttributes,
  CharacterProfile,
  CharacterRelation,
  Novel,
  RelationType,
} from '../types';
import {
  buildCompositePortraitDataUrl,
  CharacterCompositePortrait,
} from './CharacterCompositePortrait';
import {
  buildOpenverseSearchQuery,
  getLocalPortraitFallback,
  getRankedPortraitCandidates,
  handleImgFallback,
  resolveSafePortraitUrl,
} from '../utils/fallbackImages';

interface CharacterStudioModalProps {
  novel: Novel;
  currentReadingChapter: number;
  onClose: () => void;
  onAddCharacter: (novelId: string, char: CharacterProfile, relation?: CharacterRelation) => void;
  onAddRelation: (novelId: string, rel: CharacterRelation) => void;
  onUpdateCharacterPortraits: (
    novelId: string,
    characterId: string,
    frontalUrl?: string,
    profileUrl?: string,
  ) => void;
}

const RELATION_COLORS: Record<RelationType, string> = {
  Padres: '#93C5FD',
  Hermanos: '#6EE7B7',
  Pareja: '#D4AF37',
  Aliados: '#C084FC',
  Rivales: '#F87171',
};

const STEP_TABS = [
  '1. Género y complexión',
  '2. Edad y piel',
  '3. Rostro y expresión',
  '4. Cabello',
  '5. Ojos',
  '6. Rasgos especiales',
  '7. Vestimenta y ambiente',
];

const INITIAL_ATTRS: CharacterAttributes = {
  gender: 'Mujer',
  build: 'Esbelta',
  ageGroup: '24-27 años',
  skinTone: 'Oliva clara',
  faceShape: 'Ovalada',
  expression: 'Serena y enigmática',
  hairStyle: 'Ondas sueltas',
  hairLength: 'Largo',
  hairColor: 'Negro azabache',
  eyeShape: 'Almendrados',
  eyeColor: 'Ámbar dorado',
  specialTraits: [],
  wardrobe: 'Camisa blanca clásica',
  atmosphere: 'Dark Romance',
};

async function readPortraitFileAsDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('No se pudo leer la imagen.'));
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });

  if (rawDataUrl.length <= 450_000) return rawDataUrl;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 768;
      let width = img.naturalWidth || maxDim;
      let height = img.naturalHeight || maxDim;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export const CharacterStudioModal: React.FC<CharacterStudioModalProps> = ({
  novel,
  currentReadingChapter,
  onClose,
  onAddCharacter,
  onAddRelation,
  onUpdateCharacterPortraits,
}) => {
  const [studioTab, setStudioTab] = useState<'tree' | 'creator'>('tree');
  const [selectedCharId, setSelectedCharId] = useState<string>(novel.characters[0]?.id ?? '');
  const [portraitView, setPortraitView] = useState<'frontal' | 'perfil'>('frontal');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [revealedSpoilerIds, setRevealedSpoilerIds] = useState<string[]>([]);

  // Existing character photo edit controls
  const treeFileInputRef = useRef<HTMLInputElement | null>(null);
  const [treeUrlInput, setTreeUrlInput] = useState('');
  const [treeTraitsInput, setTreeTraitsInput] = useState('');
  const [treeCandidateIdx, setTreeCandidateIdx] = useState(0);

  // Relation builder in tree
  const [relFrom, setRelFrom] = useState(novel.characters[0]?.id ?? '');
  const [relTo, setRelTo] = useState(novel.characters[1]?.id ?? '');
  const [relType, setRelType] = useState<RelationType>('Aliados');
  const [relLabel, setRelLabel] = useState('');

  // 7-step Creator state + Smart Trait Search + Custom Upload/URL
  const creatorFileInputRef = useRef<HTMLInputElement | null>(null);
  const [creatorStep, setCreatorStep] = useState(0);
  const [charName, setCharName] = useState('');
  const [charRole, setCharRole] = useState('Protagonista');
  const [charAge, setCharAge] = useState(26);
  const [charHeight, setCharHeight] = useState('1,72 m');
  const [charPersonality, setCharPersonality] = useState('');
  const [charSecretTitle, setCharSecretTitle] = useState('');
  const [charSecretDesc, setCharSecretDesc] = useState('');
  const [charSecretChapter, setCharSecretChapter] = useState(3);
  const [attrs, setAttrs] = useState<CharacterAttributes>(INITIAL_ATTRS);
  const [customTraitsQuery, setCustomTraitsQuery] = useState('');
  const [creatorUrlInput, setCreatorUrlInput] = useState('');
  const [framing, setFraming] = useState<'medio_cuerpo' | 'cuerpo_entero'>('medio_cuerpo');
  const [genView, setGenView] = useState<'frontal' | 'perfil'>('frontal');
  const [generatedFrontal, setGeneratedFrontal] = useState<string | null>(null);
  const [generatedPerfil, setGeneratedPerfil] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'composite' | 'ai'>('composite');
  const [generatingImg, setGeneratingImg] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [remoteSearchCache, setRemoteSearchCache] = useState<Record<string, string[]>>({});

  const currentAttrsSignature = JSON.stringify({
    attrs,
    traits: [...attrs.specialTraits].sort(),
    framing,
    customTraitsQuery,
  });

  useEffect(() => {
    setPreviewMode('composite');
    setCandidateIndex(0);
  }, [currentAttrsSignature]);

  useEffect(() => {
    setTreeCandidateIdx(0);
    setTreeTraitsInput('');
    setTreeUrlInput('');
    setGenError(null);
  }, [selectedCharId]);

  const selectedChar = novel.characters.find((c) => c.id === selectedCharId) ?? novel.characters[0];

  const STRICT_GENDER_EN: Record<string, string> = {
    Mujer: 'woman, female',
    Hombre: 'man, male',
    'No binario': 'non-binary person, androgynous',
  };

  const STRICT_BUILD_EN: Record<string, string> = {
    Esbelta: 'slim slender body build',
    'Atlética y estilizada': 'athletic toned body build',
    Musculosa: 'muscular strong body build',
    'Curvilínea / Robusta': 'curvy, plus-size body build',
  };

  const STRICT_AGE_EN: Record<string, string> = {
    '19-23 años': '21 years old young adult',
    '24-27 años': '25 years old adult',
    '28-32 años': '30 years old adult',
    '28-35 años': '31 years old adult',
    '36-50 años': '42 years old adult',
  };

  const STRICT_SKIN_EN: Record<string, string> = {
    'Porcelana fría': 'fair porcelain skin',
    'Oliva clara': 'light olive skin',
    'Trigueña cálida': 'warm tan skin',
    'Trigueño pálido': 'pale warm olive skin',
    'Morena profunda': 'deep dark brown skin',
    'Clara cálida con pecas suaves': 'fair warm skin with soft freckles',
  };

  const STRICT_FACE_EN: Record<string, string> = {
    Ovalada: 'oval face shape',
    'Ovalada delicada': 'delicate oval face shape',
    'Angulosa y marcada': 'sharp angular defined face shape',
    'Angulosa y delicada': 'delicate angular face shape',
    'Mandíbula marcada y angulosa': 'defined angular jawline face',
    Corazón: 'heart-shaped face',
    'Cuadrada firme': 'firm square jawline face',
  };

  const STRICT_EXPRESSION_EN: Record<string, string> = {
    'Serena y enigmática': 'calm enigmatic expression',
    'Mirada enigmática y segura': 'calm confident enigmatic expression',
    'Intensa y severa': 'intense serious expression',
    'Seria, intensa y contenida': 'serious intense restrained expression',
    'Sonrisa sutil': 'subtle gentle smile',
    Melancólica: 'melancholic thoughtful expression',
    'Mirada desafiante y cálida': 'confident warm gaze',
  };

  const STRICT_HAIR_STYLE_EN: Record<string, string> = {
    'Ondas sueltas': 'loose wavy hair',
    'Ondas largas sueltas': 'loose wavy hair',
    'Ondas sueltas naturales': 'natural loose wavy hair',
    'Lacio pulcro': 'straight hair',
    'Trenza lateral': 'side braided hair',
    'Recogido clásico': 'classic updo hairstyle',
    'Despeinado elegante': 'elegantly tousled hair',
  };

  const STRICT_HAIR_LENGTH_EN: Record<string, string> = {
    Corto: 'short',
    'Corto con volumen': 'short voluminous',
    Medio: 'medium-length',
    Largo: 'long',
    'Largo sobre los hombros': 'long shoulder-length',
    'Muy largo': 'very long',
  };

  const STRICT_HAIR_COLOR_EN: Record<string, string> = {
    'Negro azabache': 'jet black',
    'Negro espresso': 'espresso black',
    'Castaño oscuro': 'dark brown',
    'Rubio ceniza': 'ash blonde',
    'Plata / Blanco': 'silver white',
    'Cobrizo oscuro': 'dark auburn copper',
  };

  const STRICT_EYE_SHAPE_EN: Record<string, string> = {
    Almendrados: 'almond-shaped',
    'Almendrados profundos': 'deep almond-shaped',
    'Almendrados expresivos': 'expressive almond-shaped',
    'Rasgados felinos': 'cat-like slanted',
    'Rasgados profundos': 'deep slanted',
    'Grandes profundos': 'large deep-set',
    Hundidos: 'deep-set',
  };

  const STRICT_EYE_COLOR_EN: Record<string, string> = {
    'Ámbar dorado': 'golden amber eyes',
    'Gris tormenta': 'storm grey eyes',
    'Azul acero': 'steel blue eyes',
    'Verde esmeralda': 'emerald green eyes',
    'Violeta plateado': 'silver-violet eyes',
    'Negro profundo': 'deep black eyes',
  };

  const STRICT_SPECIAL_TRAIT_EN: Record<string, string> = {
    'Cicatriz en ceja o mejilla': 'subtle scar on eyebrow or cheek',
    'Tatuajes sutiles en cuello': 'subtle neck tattoo',
    'Pecas sutiles': 'light freckles',
    'Gafas de montura fina': 'thin-rimmed eyeglasses',
    'Ojeras marcadas': 'prominent dark under-eye circles',
    'Ojeras sutiles': 'soft under-eye shadows',
    'Lunar bajo el ojo': 'small beauty mark under eye',
    'Barba cuidada': 'neat trimmed beard',
    'Barba espesa': 'full dark beard',
    'Anillo de sello dorado': 'gold signet ring',
    'Pendientes de oro antiguo': 'vintage gold earrings',
  };

  const STRICT_ATMOSPHERE_EN: Record<string, string> = {
    'Dark Romance': 'romantic moody studio lighting',
    Moderno: 'modern contemporary studio lighting',
    'Fantasía épica': 'epic fantasy dramatic lighting',
    Gala: 'warm golden evening gala lighting',
    Gótico: 'gothic atmospheric lighting',
  };

  const translateWardrobeToEn = (raw: string): string => {
    const cleaned = raw.replace(/[#/?&%]+/g, ' ').trim();
    if (!cleaned) return 'wearing a casual outfit';

    const garmentTranslations: Array<[RegExp, string]> = [
      [/\bvestido\b/gi, 'dress'],
      [/\bfalda\b/gi, 'skirt'],
      [/\bblusa\b/gi, 'blouse'],
      [/\bcamisa\b/gi, 'shirt'],
      [/\bcamiseta\b|\bremera\b/gi, 't-shirt'],
      [/\bpantal[oó]n(?:es)?\b/gi, 'trousers'],
      [/\btraje\b/gi, 'suit'],
      [/\babrigo\b|\btapado\b/gi, 'coat'],
      [/\bchaqueta\b|\bcampera\b/gi, 'jacket'],
      [/\bcors[eé]\b/gi, 'corset'],
      [/\bcapa\b/gi, 'cloak'],
      [/\bsu[eé]ter\b|\bbuzo\b/gi, 'sweater'],
      [/\bt[uú]nica\b/gi, 'tunic'],
    ];

    const adjectiveTranslations: Array<[RegExp, string]> = [
      [/\brojo\b|\broja\b/gi, 'red'],
      [/\bcarmes[ií]\b/gi, 'crimson'],
      [/\bborgo[ñn]a\b/gi, 'burgundy'],
      [/\bnegro\b|\bnegra\b/gi, 'black'],
      [/\bblanco\b|\bblanca\b/gi, 'white'],
      [/\bmarfil\b/gi, 'ivory'],
      [/\bazul\b/gi, 'blue'],
      [/\bverde\b/gi, 'green'],
      [/\bamarillo\b|\bamarilla\b/gi, 'yellow'],
      [/\brosa\b|\brosado\b|\brosada\b/gi, 'pink'],
      [/\bmorado\b|\bmorada\b|\bp[uú]rpura\b|\bvioleta\b/gi, 'purple'],
      [/\bnaranja\b/gi, 'orange'],
      [/\bgris\b/gi, 'grey'],
      [/\bmarr[oó]n\b|\bcaf[eé]\b/gi, 'brown'],
      [/\bdorado\b|\bdorada\b/gi, 'gold'],
      [/\bplateado\b|\bplateada\b/gi, 'silver'],
      [/\boscuro\b|\boscura\b/gi, 'dark'],
      [/\bclaro\b|\bclara\b/gi, 'light'],
      [/\bterciopelo\b/gi, 'velvet'],
      [/\bseda\b/gi, 'silk'],
      [/\bcuero\b/gi, 'leather'],
      [/\bencaje\b/gi, 'lace'],
      [/\balgod[oó]n\b/gi, 'cotton'],
      [/\blana\b/gi, 'wool'],
      [/\bmezclilla\b|\bjean\b/gi, 'denim'],
      [/\belegante\b/gi, 'elegant'],
      [/\bcl[aá]sico\b|\bcl[aá]sica\b/gi, 'classic'],
      [/\bestructurado\b|\bestructurada\b/gi, 'tailored'],
      [/\blargo\b|\blarga\b/gi, 'long'],
      [/\bcorto\b|\bcorta\b/gi, 'short'],
      [/\bescotado\b|\bescotada\b/gi, 'v-neck'],
      [/\bde corte cl[aá]sico\b/gi, 'classic cut'],
      [/\bde\b|\bcon\b|\bsobre\b|\by\b/gi, ' '],
    ];

    let text = cleaned;
    const foundGarments: string[] = [];
    const foundModifiers: string[] = [];

    for (const [pattern, enWord] of garmentTranslations) {
      if (pattern.test(text)) {
        foundGarments.push(enWord);
        text = text.replace(pattern, ' ');
      }
    }

    for (const [pattern, enWord] of adjectiveTranslations) {
      if (pattern.test(text)) {
        if (enWord.trim()) foundModifiers.push(enWord.trim());
        text = text.replace(pattern, ' ');
      }
    }

    const leftover = text.replace(/\s+/g, ' ').trim();
    const parts = [...foundModifiers, ...foundGarments, leftover].filter(Boolean);
    const phrase = parts.join(' ').replace(/\s+/g, ' ').trim() || 'casual outfit';
    const singularArticle = foundGarments.includes('trousers') ? '' : 'a ';
    return `wearing ${singularArticle}${phrase}`.replace(/\s+/g, ' ').trim();
  };

  const fetchSmartPortraitPool = async (
    targetAttrs: CharacterAttributes,
    extraTraits: string,
  ): Promise<string[]> => {
    const localRanked = getRankedPortraitCandidates(targetAttrs, extraTraits);
    const openverseQuery = buildOpenverseSearchQuery(targetAttrs, extraTraits);
    let remoteCandidates = remoteSearchCache[openverseQuery];

    if (!remoteCandidates) {
      try {
        const res = await fetch('/api/characters/portrait-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: openverseQuery }),
        });
        if (res.ok) {
          const data = (await res.json()) as { candidates?: string[] };
          remoteCandidates = Array.isArray(data.candidates) ? data.candidates : [];
          setRemoteSearchCache((prev) => ({ ...prev, [openverseQuery]: remoteCandidates || [] }));
        } else {
          remoteCandidates = [];
        }
      } catch {
        remoteCandidates = [];
      }
    }

    const merged = Array.from(new Set([...localRanked, ...(remoteCandidates || [])]));
    return merged.length > 0 ? merged : [getLocalPortraitFallback(targetAttrs.gender)];
  };

  const buildSpanishTraitsSummary = (
    targetAttrs: CharacterAttributes,
    targetView: 'frontal' | 'perfil',
    targetFraming: 'medio_cuerpo' | 'cuerpo_entero',
    extraQuery = '',
  ): string => {
    const traitsText =
      targetAttrs.specialTraits.length > 0
        ? targetAttrs.specialTraits.join(', ')
        : 'sin rasgos especiales';
    const wardrobeText = targetAttrs.wardrobe.trim() || 'vestimenta casual';
    const viewText = targetView === 'perfil' ? 'Perfil lateral' : 'Frontal';
    const framingText = targetFraming === 'cuerpo_entero' ? 'Cuerpo entero' : 'Medio cuerpo';

    return [
      targetAttrs.gender,
      `complexión ${targetAttrs.build}`,
      targetAttrs.ageGroup,
      `piel ${targetAttrs.skinTone}`,
      `rostro ${targetAttrs.faceShape}`,
      `expresión ${targetAttrs.expression}`,
      `cabello ${targetAttrs.hairStyle} (${targetAttrs.hairLength}, ${targetAttrs.hairColor})`,
      `ojos ${targetAttrs.eyeShape} (${targetAttrs.eyeColor})`,
      `rasgos: ${traitsText}`,
      `vestimenta: ${wardrobeText}`,
      `ambiente ${targetAttrs.atmosphere}`,
      extraQuery.trim() ? `búsqueda extra: ${extraQuery.trim()}` : '',
      `${viewText} · ${framingText}`,
    ]
      .filter(Boolean)
      .join(', ');
  };

  const handleGeneratePortrait = async (
    targetView: 'frontal' | 'perfil',
    existingChar?: CharacterProfile,
    regenerate = false,
  ) => {
    if (generatingImg) return;
    setGeneratingImg(true);
    setGenError(null);
    const targetAttrs = existingChar ? existingChar.attributes : attrs;
    const extraTraits = existingChar ? treeTraitsInput : customTraitsQuery;

    try {
      const pool = await fetchSmartPortraitPool(targetAttrs, extraTraits);
      const currentIdx = existingChar ? treeCandidateIdx : candidateIndex;
      const nextIdx = regenerate ? (currentIdx + 1) % pool.length : currentIdx % pool.length;
      const imageUrl = pool[nextIdx] || buildCompositePortraitDataUrl(targetAttrs, targetView, framing, extraTraits, nextIdx);

      if (existingChar) {
        setTreeCandidateIdx(nextIdx);
        onUpdateCharacterPortraits(
          novel.id,
          existingChar.id,
          targetView === 'frontal' ? imageUrl : undefined,
          targetView === 'perfil' ? imageUrl : undefined,
        );
      } else {
        setCandidateIndex(nextIdx);
        if (targetView === 'frontal') {
          setGeneratedFrontal(imageUrl);
        } else {
          setGeneratedPerfil(imageUrl);
        }
        setPreviewMode('ai');
      }
    } finally {
      setGeneratingImg(false);
    }
  };

  const handleCreatorFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setGenError('Seleccioná un archivo de imagen válido (JPG, PNG o WEBP).');
      return;
    }
    setGenError(null);
    try {
      const dataUrl = await readPortraitFileAsDataUrl(file);
      if (genView === 'frontal') {
        setGeneratedFrontal(dataUrl);
      } else {
        setGeneratedPerfil(dataUrl);
      }
      setPreviewMode('ai');
    } catch {
      setGenError('No se pudo cargar la imagen seleccionada.');
    }
  };

  const handleApplyCreatorImageUrl = () => {
    const clean = creatorUrlInput.trim();
    if (!clean) return;
    if (!/^https?:\/\/|^data:image\/|^\/src\/assets\//i.test(clean)) {
      setGenError('Pegá un enlace válido que empiece con https://.');
      return;
    }
    setGenError(null);
    if (genView === 'frontal') {
      setGeneratedFrontal(clean);
    } else {
      setGeneratedPerfil(clean);
    }
    setPreviewMode('ai');
    setCreatorUrlInput('');
  };

  const handleTreeFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedChar) return;
    if (!file.type.startsWith('image/')) {
      setGenError('Seleccioná un archivo de imagen válido (JPG, PNG o WEBP).');
      return;
    }
    setGenError(null);
    try {
      const dataUrl = await readPortraitFileAsDataUrl(file);
      onUpdateCharacterPortraits(
        novel.id,
        selectedChar.id,
        portraitView === 'frontal' ? dataUrl : undefined,
        portraitView === 'perfil' ? dataUrl : undefined,
      );
    } catch {
      setGenError('No se pudo cargar la imagen desde tu dispositivo.');
    }
  };

  const handleApplyTreeImageUrl = () => {
    if (!selectedChar) return;
    const clean = treeUrlInput.trim();
    if (!clean) return;
    if (!/^https?:\/\/|^data:image\/|^\/src\/assets\//i.test(clean)) {
      setGenError('Pegá un enlace válido que empiece con https://.');
      return;
    }
    setGenError(null);
    onUpdateCharacterPortraits(
      novel.id,
      selectedChar.id,
      portraitView === 'frontal' ? clean : undefined,
      portraitView === 'perfil' ? clean : undefined,
    );
    setTreeUrlInput('');
  };

  const handleSaveNewCharacter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!charName.trim()) {
      setGenError('Asignale un nombre al personaje antes de guardarlo.');
      return;
    }
    const idx = novel.characters.length;
    const newChar: CharacterProfile = {
      id: `char_${Date.now()}`,
      novelId: novel.id,
      name: charName.trim(),
      role: charRole.trim() || 'Personaje',
      age: charAge,
      height: charHeight,
      personality: charPersonality.trim() || 'Carácter complejo forjado en las sombras de la historia.',
      portraitUrl:
        generatedFrontal ||
        generatedPerfil ||
        buildCompositePortraitDataUrl(attrs, 'frontal', framing, customTraitsQuery, candidateIndex),
      profilePortraitUrl:
        generatedPerfil ||
        generatedFrontal ||
        buildCompositePortraitDataUrl(attrs, 'perfil', framing, customTraitsQuery, candidateIndex),
      attributes: attrs,
      secrets: charSecretTitle.trim()
        ? [
            {
              id: `sec_${Date.now()}`,
              unlockChapter: charSecretChapter,
              title: charSecretTitle.trim(),
              description: charSecretDesc.trim() || 'Secreto clave de la trama.',
            },
          ]
        : [],
      position: {
        x: 160 + (idx % 3) * 230,
        y: 120 + Math.floor(idx / 3) * 190,
      },
    };
    const defaultRel: CharacterRelation | undefined = novel.characters[0]
      ? {
          id: `rel_${Date.now()}`,
          fromId: novel.characters[0].id,
          toId: newChar.id,
          type: 'Aliados',
          label: 'Vínculo en la trama',
        }
      : undefined;

    onAddCharacter(novel.id, newChar, defaultRel);
    setSelectedCharId(newChar.id);
    setStudioTab('tree');
    setCharName('');
    setCharPersonality('');
    setCharSecretTitle('');
    setCharSecretDesc('');
    setGeneratedFrontal(null);
    setGeneratedPerfil(null);
  };

  const toggleTrait = (trait: string) => {
    setAttrs((prev) => ({
      ...prev,
      specialTraits: prev.specialTraits.includes(trait)
        ? prev.specialTraits.filter((t) => t !== trait)
        : [...prev.specialTraits, trait],
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-2 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-6xl rounded-2xl border border-[#D4AF37]/30 bg-[#0B090A] shadow-2xl flex flex-col max-h-[94vh] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#3B161E] bg-[#140F11]">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#D4AF37]">
              Estudio Interno Noctabooks · 100 % Gratis e Ilimitado · {novel.title}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
              Personajes y Árbol Genealógico
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-[#3B161E] bg-[#0B090A] p-1">
              <button
                onClick={() => setStudioTab('tree')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  studioTab === 'tree' ? 'bg-[#5C1624] text-[#F5EFE6]' : 'text-[#C9BFAF]'
                }`}
              >
                <GitFork className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Árbol Genealógico</span>
              </button>
              <button
                onClick={() => setStudioTab('creator')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  studioTab === 'creator' ? 'bg-[#5C1624] text-[#F5EFE6]' : 'text-[#C9BFAF]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Creador 7 Pasos</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-[#C9BFAF] hover:text-[#F5EFE6]"
              aria-label="Cerrar estudio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {studioTab === 'tree' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Interactive Family Tree Map */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    {(Object.keys(RELATION_COLORS) as RelationType[]).map((type) => (
                      <span key={type} className="inline-flex items-center gap-1.5 text-[#C9BFAF]">
                        <span
                          className="w-3 h-0.5 inline-block"
                          style={{ backgroundColor: RELATION_COLORS[type] }}
                        />
                        {type}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs text-[#D4AF37] font-mono-tabular">
                    Progreso actual: Cap. {currentReadingChapter}
                  </span>
                </div>

                <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] relative overflow-x-auto">
                  <svg viewBox="0 0 800 430" className="w-full min-w-[600px] h-[390px]">
                    <defs>
                      <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#5C1624" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#0B090A" stopOpacity="0" />
                      </radialGradient>
                    </defs>

                    {/* Relationship Lines */}
                    {novel.relations.map((rel) => {
                      const from = novel.characters.find((c) => c.id === rel.fromId);
                      const to = novel.characters.find((c) => c.id === rel.toId);
                      if (!from || !to) return null;
                      const mx = (from.position.x + to.position.x) / 2;
                      const my = (from.position.y + to.position.y) / 2 - 22;
                      const color = RELATION_COLORS[rel.type];
                      return (
                        <g key={rel.id}>
                          <path
                            d={`M ${from.position.x} ${from.position.y} Q ${mx} ${my} ${to.position.x} ${to.position.y}`}
                            fill="none"
                            stroke={color}
                            strokeWidth="2"
                            strokeDasharray={rel.type === 'Rivales' ? '5 4' : undefined}
                            opacity="0.78"
                          />
                          <rect
                            x={mx - 36}
                            y={my - 10}
                            width="72"
                            height="18"
                            rx="4"
                            fill="#0B090A"
                            stroke={color}
                            strokeOpacity="0.5"
                          />
                          <text
                            x={mx}
                            y={my + 3}
                            textAnchor="middle"
                            fill={color}
                            fontSize="10"
                            fontWeight="600"
                          >
                            {rel.type}
                          </text>
                        </g>
                      );
                    })}

                    {/* Character Nodes */}
                    {novel.characters.map((char) => {
                      const isSel = selectedChar?.id === char.id;
                      return (
                        <g
                          key={char.id}
                          onClick={() => {
                            setSelectedCharId(char.id);
                            setZoomLevel(1);
                          }}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={char.position.x}
                            cy={char.position.y}
                            r="52"
                            fill="url(#nodeGlow)"
                          />
                          <clipPath id={`clip-${char.id}`}>
                            <circle cx={char.position.x} cy={char.position.y} r="34" />
                          </clipPath>
                          <circle
                            cx={char.position.x}
                            cy={char.position.y}
                            r="37"
                            fill="#0B090A"
                            stroke={isSel ? '#D4AF37' : '#5C1624'}
                            strokeWidth={isSel ? '3' : '2'}
                          />
                          <image
                            href={resolveSafePortraitUrl(char.portraitUrl, char.attributes, 'frontal')}
                            x={char.position.x - 34}
                            y={char.position.y - 34}
                            width="68"
                            height="68"
                            preserveAspectRatio="xMidYMin slice"
                            clipPath={`url(#clip-${char.id})`}
                          />
                          <rect
                            x={char.position.x - 68}
                            y={char.position.y + 42}
                            width="136"
                            height="22"
                            rx="6"
                            fill="#0B090A"
                            stroke={isSel ? '#D4AF37' : '#3B161E'}
                          />
                          <text
                            x={char.position.x}
                            y={char.position.y + 57}
                            textAnchor="middle"
                            fill="#F5EFE6"
                            fontSize="11"
                            fontWeight="600"
                          >
                            {char.name}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Add Relationship Connector */}
                {novel.characters.length >= 2 && (
                  <div className="rounded-xl border border-[#3B161E] bg-[#140F11] p-4">
                    <p className="text-xs font-medium text-[#D4AF37] mb-2.5">
                      Conectar relación en el árbol
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <select
                        value={relFrom}
                        onChange={(e) => setRelFrom(e.target.value)}
                        className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2.5 py-2 text-xs text-[#F5EFE6]"
                      >
                        {novel.characters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={relType}
                        onChange={(e) => setRelType(e.target.value as RelationType)}
                        className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2.5 py-2 text-xs text-[#F5EFE6]"
                      >
                        {(Object.keys(RELATION_COLORS) as RelationType[]).map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <select
                        value={relTo}
                        onChange={(e) => setRelTo(e.target.value)}
                        className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-2.5 py-2 text-xs text-[#F5EFE6]"
                      >
                        {novel.characters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!relFrom || !relTo || relFrom === relTo) return;
                          onAddRelation(novel.id, {
                            id: `rel_${Date.now()}`,
                            fromId: relFrom,
                            toId: relTo,
                            type: relType,
                            label: relLabel || relType,
                          });
                          setRelLabel('');
                        }}
                        className="rounded-lg bg-[#5C1624] border border-[#D4AF37]/40 px-3 py-2 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D]"
                      >
                        Conectar
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Character Sheet with Zoomable Realistic Portrait & Spoiler-Locked Secrets */}
              <div className="lg:col-span-5">
                {selectedChar ? (
                  <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#D4AF37]">{selectedChar.role}</p>
                        <h3 className="font-display text-3xl font-semibold text-[#F5EFE6]">
                          {selectedChar.name}
                        </h3>
                        <p className="text-xs text-[#C9BFAF] font-mono-tabular mt-0.5">
                          {selectedChar.age} años · Estatura {selectedChar.height}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                          className="p-2 rounded-lg border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:text-[#D4AF37]"
                          title="Alejar retrato"
                          aria-label="Alejar retrato"
                        >
                          <ZoomOut className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setZoomLevel((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                          className="p-2 rounded-lg border border-[#3B161E] bg-[#0B090A] text-[#C9BFAF] hover:text-[#D4AF37]"
                          title="Acercar retrato"
                          aria-label="Acercar retrato"
                        >
                          <ZoomIn className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Interactive Zoom Portrait Frame */}
                    <div className="relative aspect-[3/4] max-h-80 w-full rounded-xl overflow-hidden border border-[#5C1624] bg-[#0B090A]">
                      <img
                        src={
                          portraitView === 'perfil'
                            ? resolveSafePortraitUrl(
                                selectedChar.profilePortraitUrl,
                                selectedChar.attributes,
                                'perfil',
                              )
                            : resolveSafePortraitUrl(
                                selectedChar.portraitUrl,
                                selectedChar.attributes,
                                'frontal',
                              )
                        }
                        alt={selectedChar.name}
                        referrerPolicy="no-referrer"
                        onError={(e) =>
                          handleImgFallback(
                            e,
                            getLocalPortraitFallback(selectedChar.attributes.gender),
                          )
                        }
                        className="w-full h-full object-cover transition-transform duration-200"
                        style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center top' }}
                      />
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                        <div className="flex gap-1 bg-[#0B090A]/85 backdrop-blur-sm p-1 rounded-lg border border-[#3B161E]">
                          <button
                            onClick={() => setPortraitView('frontal')}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                              portraitView === 'frontal'
                                ? 'bg-[#D4AF37] text-[#0B090A]'
                                : 'text-[#C9BFAF]'
                            }`}
                          >
                            Frontal
                          </button>
                          <button
                            onClick={() => setPortraitView('perfil')}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                              portraitView === 'perfil'
                                ? 'bg-[#D4AF37] text-[#0B090A]'
                                : 'text-[#C9BFAF]'
                            }`}
                          >
                            Perfil
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={generatingImg}
                          onClick={() => handleGeneratePortrait(portraitView, selectedChar, true)}
                          className="flex items-center gap-1.5 rounded-lg bg-[#5C1624] border border-[#D4AF37]/60 px-2.5 py-1.5 text-[11px] font-medium text-[#F5EFE6] hover:bg-[#701B2D] disabled:opacity-60"
                        >
                          {generatingImg ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4AF37]" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
                          )}
                          <span>{generatingImg ? 'Buscando...' : 'Regenerar foto'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Editar / Subir Foto o Buscar por Rasgos en Personaje Existente */}
                    <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-3.5 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                        Personalizar retrato ({portraitView === 'frontal' ? 'Frontal' : 'Perfil'})
                      </p>

                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={treeFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleTreeFileUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => treeFileInputRef.current?.click()}
                          className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3 py-1.5 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D]"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>Subir foto propia</span>
                        </button>
                        <button
                          type="button"
                          disabled={generatingImg}
                          onClick={() => handleGeneratePortrait(portraitView, selectedChar, true)}
                          className="flex items-center gap-1.5 rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-1.5 text-xs font-medium text-[#E3D8CA] hover:border-[#D4AF37]"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>Otra coincidencia</span>
                        </button>
                      </div>

                      <div className="flex gap-1.5">
                        <div className="relative flex-1">
                          <Link2 className="w-3.5 h-3.5 text-[#9C8D80] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="url"
                            value={treeUrlInput}
                            onChange={(e) => setTreeUrlInput(e.target.value)}
                            placeholder="Pegar enlace de imagen (https://...)"
                            className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] pl-8 pr-2.5 py-1.5 text-xs text-[#F5EFE6] placeholder-[#6E625B]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleApplyTreeImageUrl}
                          className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                        >
                          Aplicar
                        </button>
                      </div>

                      <div className="flex gap-1.5">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 text-[#9C8D80] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={treeTraitsInput}
                            onChange={(e) => setTreeTraitsInput(e.target.value)}
                            placeholder="Buscar por rasgos (ej. pelo negro, barba, ojos claros, gótico)"
                            className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] pl-8 pr-2.5 py-1.5 text-xs text-[#F5EFE6] placeholder-[#6E625B]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={generatingImg}
                          onClick={() => handleGeneratePortrait(portraitView, selectedChar, false)}
                          className="rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-3 py-1.5 text-xs font-medium text-[#F5EFE6] hover:bg-[#701B2D]"
                        >
                          Buscar
                        </button>
                      </div>
                    </div>

                    {genError && (
                      <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-lg p-2.5">
                        {genError}
                      </p>
                    )}

                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                        Personalidad
                      </p>
                      <p className="text-xs leading-relaxed text-[#E3D8CA]">
                        {selectedChar.personality}
                      </p>
                    </div>

                    {/* Spoiler-Protected Secrets */}
                    <div className="space-y-2.5 pt-2 border-t border-[#251116]">
                      <p className="text-xs uppercase tracking-wider text-[#D4AF37]">
                        Secretos de la trama (sin spoilers)
                      </p>
                      {selectedChar.secrets.length === 0 ? (
                        <p className="text-xs text-[#9C8D80]">Sin secretos ocultos registrados.</p>
                      ) : (
                        selectedChar.secrets.map((sec) => {
                          const unlocked =
                            currentReadingChapter >= sec.unlockChapter ||
                            revealedSpoilerIds.includes(sec.id);
                          return (
                            <div
                              key={sec.id}
                              className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-3.5"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="text-xs font-semibold text-[#F5EFE6] flex items-center gap-1.5">
                                  {unlocked ? (
                                    <Unlock className="w-3.5 h-3.5 text-[#D4AF37]" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5 text-[#9C8D80]" />
                                  )}
                                  {unlocked ? sec.title : `Bloqueado hasta el Capítulo ${sec.unlockChapter}`}
                                </span>
                                {!unlocked && (
                                  <button
                                    onClick={() =>
                                      setRevealedSpoilerIds((prev) => [...prev, sec.id])
                                    }
                                    className="flex items-center gap-1 text-[11px] text-[#D4AF37] hover:underline"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Ver igual</span>
                                  </button>
                                )}
                              </div>
                              {unlocked ? (
                                <p className="text-xs leading-relaxed text-[#C9BFAF]">
                                  {sec.description}
                                </p>
                              ) : (
                                <p className="text-[11px] text-[#7B6D64]">
                                  Se desbloquea automáticamente al avanzar al capítulo {sec.unlockChapter}.
                                </p>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            /* 7-Step Internal Character Studio (Zero External URLs or Photo Uploads) */
            <form onSubmit={handleSaveNewCharacter} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1">Nombre del personaje</label>
                    <input
                      type="text"
                      value={charName}
                      onChange={(e) => setCharName(e.target.value)}
                      placeholder="Ej. Valeria Thorne"
                      className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-sm text-[#F5EFE6]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1">Rol</label>
                    <input
                      type="text"
                      value={charRole}
                      onChange={(e) => setCharRole(e.target.value)}
                      className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] px-3 py-2 text-sm text-[#F5EFE6]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-[#C9BFAF] mb-1">Edad</label>
                      <input
                        type="number"
                        min={18}
                        max={900}
                        value={charAge}
                        onChange={(e) => setCharAge(Number(e.target.value))}
                        className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] px-2.5 py-2 text-sm text-[#F5EFE6] font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C9BFAF] mb-1">Estatura</label>
                      <input
                        type="text"
                        value={charHeight}
                        onChange={(e) => setCharHeight(e.target.value)}
                        className="w-full rounded-lg border border-[#3B161E] bg-[#140F11] px-2.5 py-2 text-sm text-[#F5EFE6]"
                      />
                    </div>
                  </div>
                </div>

                {/* 7 Visual Step Tabs */}
                <div className="flex flex-wrap gap-1.5">
                  {STEP_TABS.map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setCreatorStep(idx)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        creatorStep === idx
                          ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                          : 'border border-[#3B161E] bg-[#140F11] text-[#C9BFAF]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-5 space-y-4">
                  {creatorStep === 0 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Género</p>
                        <div className="grid grid-cols-3 gap-2">
                          {['Mujer', 'Hombre', 'No binario'].map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, gender: g })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.gender === g
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Complexión</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['Esbelta', 'Atlética y estilizada', 'Musculosa', 'Curvilínea / Robusta'].map((b) => (
                            <button
                              key={b}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, build: b })}
                              className={`rounded-lg py-2 px-2 text-xs border ${
                                attrs.build === b
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {b}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {creatorStep === 1 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Edad aparente</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['19-23 años', '24-27 años', '28-35 años', '36-50 años'].map((ag) => (
                            <button
                              key={ag}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, ageGroup: ag })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.ageGroup === ag
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {ag}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Tono de piel</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['Porcelana fría', 'Oliva clara', 'Trigueña cálida', 'Morena profunda'].map((sk) => (
                            <button
                              key={sk}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, skinTone: sk })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.skinTone === sk
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {sk}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {creatorStep === 2 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Forma de rostro</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['Ovalada', 'Angulosa y marcada', 'Corazón', 'Cuadrada firme'].map((fs) => (
                            <button
                              key={fs}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, faceShape: fs })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.faceShape === fs
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {fs}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Expresión</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['Serena y enigmática', 'Intensa y severa', 'Sonrisa sutil', 'Melancólica'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, expression: ex })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.expression === ex
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {creatorStep === 3 && (
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Peinado</p>
                        {['Ondas sueltas', 'Lacio pulcro', 'Trenza lateral', 'Recogido clásico'].map((hs) => (
                          <button
                            key={hs}
                            type="button"
                            onClick={() => setAttrs({ ...attrs, hairStyle: hs })}
                            className={`w-full mb-1.5 rounded-lg py-1.5 text-xs border ${
                              attrs.hairStyle === hs
                                ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                            }`}
                          >
                            {hs}
                          </button>
                        ))}
                      </div>
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Largo</p>
                        {['Corto', 'Medio', 'Largo', 'Muy largo'].map((hl) => (
                          <button
                            key={hl}
                            type="button"
                            onClick={() => setAttrs({ ...attrs, hairLength: hl })}
                            className={`w-full mb-1.5 rounded-lg py-1.5 text-xs border ${
                              attrs.hairLength === hl
                                ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                            }`}
                          >
                            {hl}
                          </button>
                        ))}
                      </div>
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Color</p>
                        {['Negro azabache', 'Castaño oscuro', 'Rubio ceniza', 'Plata / Blanco', 'Cobrizo oscuro'].map((hc) => (
                          <button
                            key={hc}
                            type="button"
                            onClick={() => setAttrs({ ...attrs, hairColor: hc })}
                            className={`w-full mb-1.5 rounded-lg py-1.5 text-xs border ${
                              attrs.hairColor === hc
                                ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                            }`}
                          >
                            {hc}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {creatorStep === 4 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Forma de ojos</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['Almendrados', 'Rasgados felinos', 'Grandes profundos', 'Hundidos'].map((es) => (
                            <button
                              key={es}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, eyeShape: es })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.eyeShape === es
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {es}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Color de ojos</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['Ámbar dorado', 'Gris tormenta', 'Azul acero', 'Verde esmeralda', 'Violeta plateado', 'Negro profundo'].map((ec) => (
                            <button
                              key={ec}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, eyeColor: ec })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.eyeColor === ec
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {ec}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {creatorStep === 5 && (
                    <div>
                      <p className="text-xs text-[#D4AF37] mb-2">
                        Rasgos especiales y vello facial (podés combinar varios)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {[
                          'Cicatriz en ceja o mejilla',
                          'Tatuajes sutiles en cuello',
                          'Pecas sutiles',
                          'Gafas de montura fina',
                          'Ojeras marcadas',
                          'Lunar bajo el ojo',
                          'Barba cuidada',
                          'Barba espesa',
                        ].map((tr) => {
                          const active = attrs.specialTraits.includes(tr);
                          return (
                            <button
                              key={tr}
                              type="button"
                              onClick={() => toggleTrait(tr)}
                              className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs border ${
                                active
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              <span>{tr}</span>
                              {active && <Check className="w-3.5 h-3.5 text-[#D4AF37]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {creatorStep === 6 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Ambiente estético</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['Dark Romance', 'Moderno', 'Fantasía épica', 'Gala', 'Gótico'].map((amb) => (
                            <button
                              key={amb}
                              type="button"
                              onClick={() => setAttrs({ ...attrs, atmosphere: amb })}
                              className={`rounded-lg py-2 text-xs border ${
                                attrs.atmosphere === amb
                                  ? 'border-[#D4AF37] bg-[#5C1624] text-[#F5EFE6]'
                                  : 'border-[#3B161E] bg-[#0B090A] text-[#C9BFAF]'
                              }`}
                            >
                              {amb}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-[#D4AF37] mb-2">Vestimenta</p>
                        <input
                          type="text"
                          value={attrs.wardrobe}
                          onChange={(e) => setAttrs({ ...attrs, wardrobe: e.target.value })}
                          className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
                        />
                        <p className="text-xs text-[#D4AF37] mt-3 mb-1.5">Encuadre del retrato</p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setFraming('medio_cuerpo')}
                            className={`rounded-lg py-1.5 text-xs border ${
                              framing === 'medio_cuerpo'
                                ? 'border-[#D4AF37] bg-[#5C1624]'
                                : 'border-[#3B161E] bg-[#0B090A]'
                            }`}
                          >
                            Medio cuerpo
                          </button>
                          <button
                            type="button"
                            onClick={() => setFraming('cuerpo_entero')}
                            className={`rounded-lg py-1.5 text-xs border ${
                              framing === 'cuerpo_entero'
                                ? 'border-[#D4AF37] bg-[#5C1624]'
                                : 'border-[#3B161E] bg-[#0B090A]'
                            }`}
                          >
                            Cuerpo entero
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Buscador Inteligente de Rasgos + Personalidad y Secreto */}
                <div className="rounded-2xl border border-[#3B161E] bg-[#140F11] p-4 space-y-3">
                  <div>
                    <label className="block text-xs text-[#D4AF37] mb-1 font-medium">
                      Buscador inteligente por rasgos (opcional)
                    </label>
                    <input
                      type="text"
                      value={customTraitsQuery}
                      onChange={(e) => setCustomTraitsQuery(e.target.value)}
                      placeholder="Ej. pelo negro, piel oliva, barba, ojos claros, vestido rojo, estilo gótico/fantasía..."
                      className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6] placeholder-[#7B6D64] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C9BFAF] mb-1">Personalidad</label>
                    <input
                      type="text"
                      value={charPersonality}
                      onChange={(e) => setCharPersonality(e.target.value)}
                      placeholder="Ej. Reservada, estratégica, leal solo a su familia..."
                      className="w-full rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={charSecretTitle}
                      onChange={(e) => setCharSecretTitle(e.target.value)}
                      placeholder="Título del secreto (opcional)"
                      className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
                    />
                    <input
                      type="text"
                      value={charSecretDesc}
                      onChange={(e) => setCharSecretDesc(e.target.value)}
                      placeholder="Revelación secreta..."
                      className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={charSecretChapter}
                      onChange={(e) => setCharSecretChapter(Number(e.target.value))}
                      title="Capítulo en que se desbloquea"
                      className="rounded-lg border border-[#3B161E] bg-[#0B090A] px-3 py-2 text-xs text-[#F5EFE6] font-mono-tabular"
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: Instant Live Trait-Matched Portrait + Search/Regenerate + Upload/URL */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                      Vista del Personaje
                    </h3>
                    <div className="flex rounded-lg border border-[#3B161E] bg-[#0B090A] p-1">
                      <button
                        type="button"
                        onClick={() => setGenView('frontal')}
                        className={`px-2.5 py-1 rounded text-[11px] ${
                          genView === 'frontal' ? 'bg-[#D4AF37] text-[#0B090A] font-semibold' : 'text-[#C9BFAF]'
                        }`}
                      >
                        Frontal
                      </button>
                      <button
                        type="button"
                        onClick={() => setGenView('perfil')}
                        className={`px-2.5 py-1 rounded text-[11px] ${
                          genView === 'perfil' ? 'bg-[#D4AF37] text-[#0B090A] font-semibold' : 'text-[#C9BFAF]'
                        }`}
                      >
                        Perfil
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const activeAiUrl = genView === 'frontal' ? generatedFrontal : generatedPerfil;
                    const showAiImage = Boolean(activeAiUrl && previewMode === 'ai');

                    return (
                      <div className="space-y-2.5">
                        <div className="relative aspect-[3/4] max-h-80 w-full rounded-xl border border-[#3B161E] bg-[#0B090A] overflow-hidden flex items-center justify-center">
                          {showAiImage && activeAiUrl ? (
                            <img
                              src={resolveSafePortraitUrl(activeAiUrl, attrs, genView)}
                              alt="Retrato fotográfico artístico del personaje"
                              referrerPolicy="no-referrer"
                              onError={(e) =>
                                handleImgFallback(
                                  e,
                                  getLocalPortraitFallback(attrs.gender),
                                )
                              }
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <CharacterCompositePortrait
                              attrs={attrs}
                              view={genView}
                              framing={framing}
                              customQuery={customTraitsQuery}
                              candidateIndex={candidateIndex}
                            />
                          )}

                          {generatingImg && (
                            <div className="absolute inset-0 bg-[#0B090A]/75 backdrop-blur-xs flex flex-col items-center justify-center gap-2 p-4 text-center">
                              <Loader2 className="w-7 h-7 animate-spin text-[#D4AF37]" />
                              <p className="text-xs font-medium text-[#F5EFE6]">
                                Buscando retrato coincidente con tus rasgos...
                              </p>
                            </div>
                          )}

                          {activeAiUrl && (
                            <div className="absolute top-2.5 right-2.5 flex rounded-lg border border-[#3B161E] bg-[#0B090A]/90 p-0.5 text-[10px]">
                              <button
                                type="button"
                                onClick={() => setPreviewMode('composite')}
                                className={`rounded px-2 py-1 ${
                                  !showAiImage
                                    ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                                    : 'text-[#C9BFAF]'
                                }`}
                              >
                                Vista por rasgos
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewMode('ai')}
                                className={`rounded px-2 py-1 ${
                                  showAiImage
                                    ? 'bg-[#D4AF37] text-[#0B090A] font-semibold'
                                    : 'text-[#C9BFAF]'
                                }`}
                              >
                                Foto elegida
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="text-[11px] text-[#C9BFAF] leading-relaxed">
                          Retrato seleccionado automáticamente según género, color de cabello, tono de piel, ojos, barba y estilo.
                        </p>
                      </div>
                    );
                  })()}

                  {genError && (
                    <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200">
                      {genError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={generatingImg}
                      onClick={() => handleGeneratePortrait(genView, undefined, false)}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-[#5C1624] border border-[#D4AF37]/60 py-2.5 px-2 text-xs font-semibold text-[#F5EFE6] hover:bg-[#701B2D] disabled:opacity-55"
                    >
                      {generatingImg ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                      )}
                      <span>{generatingImg ? 'Buscando...' : 'Generar Retrato'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={generatingImg}
                      onClick={() => handleGeneratePortrait(genView, undefined, true)}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#0B090A] py-2.5 px-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#5C1624] disabled:opacity-55"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Regenerar foto</span>
                    </button>
                  </div>

                  {/* Subir foto propia o pegar enlace */}
                  <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#D4AF37]">
                        Subir foto propia o enlace ({genView === 'frontal' ? 'Frontal' : 'Perfil'})
                      </span>
                      <input
                        ref={creatorFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleCreatorFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => creatorFileInputRef.current?.click()}
                        className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#5C1624] px-2.5 py-1.5 text-[11px] font-medium text-[#F5EFE6] hover:bg-[#701B2D]"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Subir desde PC/Celular</span>
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={creatorUrlInput}
                        onChange={(e) => setCreatorUrlInput(e.target.value)}
                        placeholder="O pegá un enlace de foto (https://...)"
                        className="flex-1 rounded-lg border border-[#3B161E] bg-[#140F11] px-2.5 py-1.5 text-xs text-[#F5EFE6] placeholder-[#6E625B]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCreatorImageUrl}
                        className="rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B090A]"
                      >
                        Usar
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Guardar Personaje al Árbol</span>
                  </button>

                  <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-3 space-y-1">
                    <p className="text-[11px] font-semibold text-[#D4AF37]">
                      Rasgos seleccionados para el retrato:
                    </p>
                    <p className="text-xs leading-relaxed text-[#E3D8CA]">
                      {buildSpanishTraitsSummary(attrs, genView, framing, customTraitsQuery)}
                    </p>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
