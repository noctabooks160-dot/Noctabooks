import type React from 'react';
import type { CharacterAttributes } from '../types';

export const UNSPLASH_BOOK_COVERS: Record<string, string[]> = {
  'Dark Romance': [
    'https://images.unsplash.com/photo-1636572644856-219441002f7f?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1697029749544-ffa7f15f9dd0?auto=format&fit=crop&w=800&q=80',
  ],
  Romance: [
    'https://images.unsplash.com/photo-1697029749544-ffa7f15f9dd0?auto=format&fit=crop&w=800&q=80',
    'https://plus.unsplash.com/premium_photo-1681825268400-c561bd47d586?auto=format&fit=crop&w=800&q=80',
  ],
  Fantasía: [
    'https://plus.unsplash.com/premium_photo-1681825268400-c561bd47d586?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80',
  ],
  Misterio: [
    'https://plus.unsplash.com/premium_photo-1677567996070-68fa4181775a?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
  ],
  Paranormal: [
    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1636572644856-219441002f7f?auto=format&fit=crop&w=800&q=80',
  ],
  Terror: [
    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80',
    'https://plus.unsplash.com/premium_photo-1677567996070-68fa4181775a?auto=format&fit=crop&w=800&q=80',
  ],
  '+18': [
    'https://images.unsplash.com/photo-1636572644856-219441002f7f?auto=format&fit=crop&w=800&q=80',
    'https://plus.unsplash.com/premium_photo-1681825268400-c561bd47d586?auto=format&fit=crop&w=800&q=80',
  ],
  Poesía: [
    'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1697029749544-ffa7f15f9dd0?auto=format&fit=crop&w=800&q=80',
  ],
};

export interface CuratedPortraitEntry {
  url: string;
  gender: 'woman' | 'man' | 'nonBinary';
  hairColor: 'black' | 'brown' | 'blonde' | 'red' | 'silver';
  hairStyles: Array<'straight' | 'wavy' | 'braid' | 'updo' | 'short' | 'tousled'>;
  skinTone: 'fair' | 'olive' | 'tan' | 'deep';
  eyeColor: 'amber' | 'grey' | 'blue' | 'green' | 'brown';
  lightEyes: boolean;
  beard: boolean;
  curvy: boolean;
  freckles: boolean;
  scar: boolean;
  styles: Array<'dark' | 'modern' | 'fantasy' | 'gala' | 'gothic'>;
  keywords: string[];
}

export const CURATED_PORTRAIT_BANK: CuratedPortraitEntry[] = [
  {
    url: '/src/assets/images/portrait_olive_red_dress_1795770238033.jpg',
    gender: 'woman',
    hairColor: 'black',
    hairStyles: ['straight'],
    skinTone: 'olive',
    eyeColor: 'brown',
    lightEyes: false,
    beard: false,
    curvy: true,
    freckles: false,
    scar: false,
    styles: ['dark', 'gala'],
    keywords: ['vestido rojo', 'red dress', 'terciopelo', 'robusta', 'curvilínea', 'pelo lacio', 'pelo negro', 'piel oliva'],
  },
  {
    url: '/src/assets/images/char_camila_delgado_1795758693849.jpg',
    gender: 'woman',
    hairColor: 'brown',
    hairStyles: ['wavy'],
    skinTone: 'fair',
    eyeColor: 'amber',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: true,
    scar: false,
    styles: ['dark', 'gala'],
    keywords: ['castaño', 'ondas', 'pecas', 'ámbar', 'ojos claros', 'vestido borgoña', 'terciopelo'],
  },
  {
    url: '/src/assets/images/portrait_blonde_woman_1795770222377.jpg',
    gender: 'woman',
    hairColor: 'blonde',
    hairStyles: ['straight'],
    skinTone: 'olive',
    eyeColor: 'blue',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['dark', 'modern', 'gala'],
    keywords: ['rubio', 'rubia', 'blonde', 'lacio', 'ojos claros', 'azul', 'piel oliva', 'blusa borgoña'],
  },
  {
    url: '/src/assets/images/portrait_redhead_woman_1795770224305.jpg',
    gender: 'woman',
    hairColor: 'red',
    hairStyles: ['wavy'],
    skinTone: 'fair',
    eyeColor: 'green',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: true,
    scar: false,
    styles: ['dark', 'gothic'],
    keywords: ['pelirroja', 'pelirrojo', 'cobrizo', 'redhead', 'pecas', 'ojos verdes', 'ojos claros', 'encaje negro', 'gótico'],
  },
  {
    url: '/src/assets/images/portrait_silver_fantasy_1795770223390.jpg',
    gender: 'woman',
    hairColor: 'silver',
    hairStyles: ['wavy', 'straight'],
    skinTone: 'fair',
    eyeColor: 'grey',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['fantasy', 'gothic', 'dark'],
    keywords: ['plata', 'blanco', 'silver', 'white hair', 'violeta', 'gris', 'ojos claros', 'fantasía', 'gótico', 'capa'],
  },
  {
    url: '/src/assets/images/char_lyra_sombra_1795758695715.jpg',
    gender: 'woman',
    hairColor: 'black',
    hairStyles: ['braid'],
    skinTone: 'fair',
    eyeColor: 'grey',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['fantasy', 'gothic', 'dark'],
    keywords: ['trenza', 'pelo negro', 'ojos claros', 'gótico', 'fantasía', 'capa', 'farol'],
  },
  {
    url: '/src/assets/images/portrait_black_woman_1795770238496.jpg',
    gender: 'woman',
    hairColor: 'black',
    hairStyles: ['wavy'],
    skinTone: 'deep',
    eyeColor: 'amber',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['dark', 'gala'],
    keywords: ['morena profunda', 'piel oscura', 'negro', 'ondas', 'ámbar', 'vestido borgoña', 'velas'],
  },
  {
    url: 'https://images.unsplash.com/photo-1561406636-b80293969660?auto=format&fit=crop&w=600&q=80',
    gender: 'woman',
    hairColor: 'black',
    hairStyles: ['short', 'updo'],
    skinTone: 'deep',
    eyeColor: 'brown',
    lightEyes: false,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['modern', 'gala'],
    keywords: ['morena profunda', 'piel oscura', 'moderno', 'estudio'],
  },
  {
    url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=600&q=80',
    gender: 'woman',
    hairColor: 'brown',
    hairStyles: ['updo', 'straight'],
    skinTone: 'tan',
    eyeColor: 'brown',
    lightEyes: false,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['modern', 'dark'],
    keywords: ['trigueña', 'piel oliva', 'castaño', 'moderno'],
  },
  {
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    gender: 'nonBinary',
    hairColor: 'brown',
    hairStyles: ['wavy', 'short'],
    skinTone: 'olive',
    eyeColor: 'brown',
    lightEyes: false,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['modern', 'dark'],
    keywords: ['no binario', 'androgynous', 'moderno'],
  },
  {
    url: '/src/assets/images/char_dante_alvarez_1795758693217.jpg',
    gender: 'man',
    hairColor: 'black',
    hairStyles: ['tousled', 'short'],
    skinTone: 'olive',
    eyeColor: 'grey',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['dark', 'gala', 'modern'],
    keywords: ['pelo negro', 'abrigo negro', 'camisa oscura', 'ojos grises', 'ojos claros', 'piel oliva', 'sin barba'],
  },
  {
    url: '/src/assets/images/char_kael_valkor_1795758695103.jpg',
    gender: 'man',
    hairColor: 'black',
    hairStyles: ['tousled', 'wavy'],
    skinTone: 'tan',
    eyeColor: 'grey',
    lightEyes: true,
    beard: true,
    curvy: false,
    freckles: false,
    scar: true,
    styles: ['fantasy', 'gothic', 'dark'],
    keywords: ['barba', 'beard', 'cicatriz', 'scar', 'fantasía', 'gótico', 'pelo negro', 'armadura'],
  },
  {
    url: '/src/assets/images/portrait_blonde_man_1795770237090.jpg',
    gender: 'man',
    hairColor: 'blonde',
    hairStyles: ['tousled', 'wavy'],
    skinTone: 'fair',
    eyeColor: 'blue',
    lightEyes: true,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['dark', 'modern', 'gala'],
    keywords: ['rubio', 'blonde', 'ojos azules', 'ojos claros', 'camisa blanca', 'abrigo', 'sin barba'],
  },
  {
    url: '/src/assets/images/portrait_black_man_1795770223823.jpg',
    gender: 'man',
    hairColor: 'black',
    hairStyles: ['short'],
    skinTone: 'deep',
    eyeColor: 'amber',
    lightEyes: true,
    beard: true,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['dark', 'gala', 'modern'],
    keywords: ['moreno profundo', 'piel oscura', 'barba', 'abrigo negro', 'ámbar', 'pelo negro'],
  },
  {
    url: 'https://images.unsplash.com/photo-1602425324649-6d129f8a636f?auto=format&fit=crop&w=600&q=80',
    gender: 'man',
    hairColor: 'brown',
    hairStyles: ['short', 'tousled'],
    skinTone: 'fair',
    eyeColor: 'blue',
    lightEyes: true,
    beard: true,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['modern', 'dark'],
    keywords: ['barba', 'ojos azules', 'ojos claros', 'castaño'],
  },
  {
    url: 'https://images.unsplash.com/photo-1644752655562-55bbe863713e?auto=format&fit=crop&w=600&q=80',
    gender: 'man',
    hairColor: 'black',
    hairStyles: ['short'],
    skinTone: 'olive',
    eyeColor: 'brown',
    lightEyes: false,
    beard: true,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['dark', 'gothic'],
    keywords: ['barba', 'pelo negro', 'gótico', 'oscuro'],
  },
  {
    url: 'https://images.unsplash.com/photo-1547729047-a1f1532c9a38?auto=format&fit=crop&w=600&q=80',
    gender: 'man',
    hairColor: 'brown',
    hairStyles: ['short'],
    skinTone: 'tan',
    eyeColor: 'brown',
    lightEyes: false,
    beard: true,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['modern'],
    keywords: ['barba', 'castaño', 'trigueño', 'moderno'],
  },
  {
    url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
    gender: 'man',
    hairColor: 'brown',
    hairStyles: ['short', 'tousled'],
    skinTone: 'olive',
    eyeColor: 'brown',
    lightEyes: false,
    beard: false,
    curvy: false,
    freckles: false,
    scar: false,
    styles: ['modern', 'dark'],
    keywords: ['sin barba', 'castaño', 'piel oliva', 'moderno'],
  },
];

export const UNSPLASH_PORTRAITS = {
  woman: CURATED_PORTRAIT_BANK.filter((p) => p.gender === 'woman').map((p) => p.url),
  man: CURATED_PORTRAIT_BANK.filter((p) => p.gender === 'man').map((p) => p.url),
  nonBinary: CURATED_PORTRAIT_BANK.filter((p) => p.gender === 'nonBinary' || p.hairColor === 'silver').map((p) => p.url),
};

export const LOCAL_COVER_FALLBACK_PRIMARY =
  '/src/assets/images/cover_cenizas_terciopelo_1795758691683.jpg';
export const LOCAL_COVER_FALLBACK_ALT =
  '/src/assets/images/cover_corona_obsidiana_1795758692876.jpg';

export function isPollinationsOrBrokenUrl(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return true;
  return trimmed.includes('pollinations.ai') || trimmed.startsWith('data:image/svg+xml');
}

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function getUnsplashBookCoverUrl(
  title = 'Noctabooks',
  category = 'Dark Romance',
): string {
  const pool =
    UNSPLASH_BOOK_COVERS[category] ?? UNSPLASH_BOOK_COVERS['Dark Romance'];
  const idx = stableHash(`${title}|${category}`) % pool.length;
  return pool[idx];
}

export function getLocalCoverFallback(category = 'Dark Romance'): string {
  const c = category.toLowerCase();
  if (c.includes('fantas') || c.includes('paranormal') || c.includes('terror')) {
    return LOCAL_COVER_FALLBACK_ALT;
  }
  return LOCAL_COVER_FALLBACK_PRIMARY;
}

interface NormalizedPortraitTraits {
  gender: 'woman' | 'man' | 'nonBinary';
  hairColor: 'black' | 'brown' | 'blonde' | 'red' | 'silver' | null;
  hairStyle: 'straight' | 'wavy' | 'braid' | 'updo' | 'short' | 'tousled' | null;
  skinTone: 'fair' | 'olive' | 'tan' | 'deep' | null;
  eyeColor: 'amber' | 'grey' | 'blue' | 'green' | 'brown' | null;
  wantsLightEyes: boolean;
  wantsBeard: boolean | null;
  wantsCurvy: boolean;
  wantsFreckles: boolean;
  wantsScar: boolean;
  style: 'dark' | 'modern' | 'fantasy' | 'gala' | 'gothic' | null;
  extraText: string;
}

export function normalizePortraitTraits(
  attrs: CharacterAttributes,
  customQuery = '',
): NormalizedPortraitTraits {
  const extra = `${customQuery} ${attrs.wardrobe || ''} ${(attrs.specialTraits || []).join(' ')}`.toLowerCase();
  const gRaw = (attrs.gender || '').toLowerCase();
  let gender: 'woman' | 'man' | 'nonBinary' = 'woman';
  if (extra.includes('hombre') || /\bman\b|\bmale\b/.test(extra)) {
    gender = 'man';
  } else if (extra.includes('mujer') || /\bwoman\b|\bfemale\b/.test(extra)) {
    gender = 'woman';
  } else if (gRaw.includes('hombre')) {
    gender = 'man';
  } else if (gRaw.includes('binario')) {
    gender = 'nonBinary';
  } else {
    gender = 'woman';
  }

  const hcRaw = `${attrs.hairColor || ''} ${extra}`.toLowerCase();
  let hairColor: NormalizedPortraitTraits['hairColor'] = null;
  if (/rubi[oa]|blonde?/.test(hcRaw)) hairColor = 'blonde';
  else if (/pelirroj[oa]|cobrizo|redhead|ginger|auburn/.test(hcRaw)) hairColor = 'red';
  else if (/plata|blanco|silver|white hair/.test(hcRaw)) hairColor = 'silver';
  else if (/casta[ñn]o|brown hair|brunette/.test(hcRaw)) hairColor = 'brown';
  else if (/negro|azabache|espresso|black hair/.test(hcRaw)) hairColor = 'black';

  const hsRaw = `${attrs.hairStyle || ''} ${attrs.hairLength || ''} ${extra}`.toLowerCase();
  let hairStyle: NormalizedPortraitTraits['hairStyle'] = null;
  if (/lacio|straight/.test(hsRaw)) hairStyle = 'straight';
  else if (/trenza|braid/.test(hsRaw)) hairStyle = 'braid';
  else if (/recogido|updo/.test(hsRaw)) hairStyle = 'updo';
  else if (/despeinado|tousled/.test(hsRaw)) hairStyle = 'tousled';
  else if (/ondas|wavy/.test(hsRaw)) hairStyle = 'wavy';
  else if (/corto|short/.test(hsRaw)) hairStyle = 'short';

  const skRaw = `${attrs.skinTone || ''} ${extra}`.toLowerCase();
  let skinTone: NormalizedPortraitTraits['skinTone'] = null;
  if (/morena profunda|piel oscura|negra|dark skin|deep brown/.test(skRaw)) skinTone = 'deep';
  else if (/oliva|olive/.test(skRaw)) skinTone = 'olive';
  else if (/trigueñ[oa] cálid|tan skin/.test(skRaw)) skinTone = 'tan';
  else if (/porcelana|clara|pálid|fair|pale/.test(skRaw)) skinTone = 'fair';

  const ecRaw = `${attrs.eyeColor || ''} ${extra}`.toLowerCase();
  let eyeColor: NormalizedPortraitTraits['eyeColor'] = null;
  if (/azul|blue/.test(ecRaw)) eyeColor = 'blue';
  else if (/verde|esmeralda|green/.test(ecRaw)) eyeColor = 'green';
  else if (/gris|tormenta|grey|gray/.test(ecRaw)) eyeColor = 'grey';
  else if (/ámbar|ambar|dorado|amber/.test(ecRaw)) eyeColor = 'amber';
  else if (/violeta/.test(ecRaw)) eyeColor = 'grey';
  else if (/negro|marrón|oscuro|brown/.test(ecRaw)) eyeColor = 'brown';

  const wantsLightEyes =
    /ojos claros|light eyes/.test(extra) ||
    eyeColor === 'blue' ||
    eyeColor === 'green' ||
    eyeColor === 'grey' ||
    eyeColor === 'amber';

  let wantsBeard: boolean | null = null;
  if (/sin barba|afeitado|clean[- ]shaven/.test(extra)) wantsBeard = false;
  else if (/barba|beard|stubble/.test(extra)) wantsBeard = true;

  const wantsCurvy = /robusta|curvil[ií]nea|curvy|plus[- ]size/.test(`${attrs.build || ''} ${extra}`.toLowerCase());
  const wantsFreckles = /pecas|freckles/.test(`${attrs.skinTone || ''} ${extra}`.toLowerCase());
  const wantsScar = /cicatriz|scar/.test(extra);

  const ambRaw = `${attrs.atmosphere || ''} ${extra}`.toLowerCase();
  let style: NormalizedPortraitTraits['style'] = null;
  if (/g[oó]tic|gothic/.test(ambRaw)) style = 'gothic';
  else if (/fantas|epic/.test(ambRaw)) style = 'fantasy';
  else if (/gala/.test(ambRaw)) style = 'gala';
  else if (/modern/.test(ambRaw)) style = 'modern';
  else if (/dark/.test(ambRaw)) style = 'dark';

  return {
    gender,
    hairColor,
    hairStyle,
    skinTone,
    eyeColor,
    wantsLightEyes,
    wantsBeard,
    wantsCurvy,
    wantsFreckles,
    wantsScar,
    style,
    extraText: extra,
  };
}

export function getRankedPortraitCandidates(
  attrs: CharacterAttributes,
  customQuery = '',
): string[] {
  const norm = normalizePortraitTraits(attrs, customQuery);

  const scored = CURATED_PORTRAIT_BANK.map((entry) => {
    let score = 0;

    // 1. Strict gender match
    if (norm.gender === 'nonBinary') {
      if (entry.gender === 'nonBinary') score += 120;
      else if (entry.hairColor === 'silver' || entry.styles.includes('gothic')) score += 60;
      else score += 20;
    } else if (entry.gender === norm.gender) {
      score += 140;
    } else {
      score -= 220;
    }

    // 2. Hair color match (strong weight)
    if (norm.hairColor) {
      if (entry.hairColor === norm.hairColor) score += 90;
      else if (
        (norm.hairColor === 'black' && entry.hairColor === 'brown') ||
        (norm.hairColor === 'brown' && entry.hairColor === 'black')
      ) {
        score += 10;
      } else {
        score -= 55;
      }
    }

    // 3. Skin tone match
    if (norm.skinTone) {
      if (entry.skinTone === norm.skinTone) score += 70;
      else if (
        (norm.skinTone === 'olive' && (entry.skinTone === 'fair' || entry.skinTone === 'tan')) ||
        (norm.skinTone === 'tan' && entry.skinTone === 'olive')
      ) {
        score += 20;
      } else if (norm.skinTone === 'deep' && entry.skinTone !== 'deep') {
        score -= 70;
      } else {
        score -= 25;
      }
    }

    // 4. Eye color / light eyes
    if (norm.eyeColor) {
      if (entry.eyeColor === norm.eyeColor) score += 45;
      else if (norm.wantsLightEyes && entry.lightEyes) score += 25;
    } else if (norm.wantsLightEyes && entry.lightEyes) {
      score += 40;
    }

    // 5. Beard / facial hair
    if (norm.wantsBeard === true) {
      score += entry.beard ? 85 : -75;
    } else if (norm.wantsBeard === false) {
      score += !entry.beard ? 55 : -65;
    }

    // 6. Hair style, build, freckles, scar
    if (norm.hairStyle && entry.hairStyles.includes(norm.hairStyle)) score += 35;
    if (norm.wantsCurvy && entry.curvy) score += 65;
    if (norm.wantsFreckles && entry.freckles) score += 50;
    if (norm.wantsScar && entry.scar) score += 55;

    // 7. Style / Atmosphere
    if (norm.style && entry.styles.includes(norm.style)) score += 35;

    // 8. Keyword overlap from wardrobe / custom query
    for (const kw of entry.keywords) {
      if (norm.extraText.includes(kw.toLowerCase())) {
        score += 45;
      }
    }

    return { url: entry.url, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const sameGender = scored.filter((item) => item.score > 0);
  const finalPool = sameGender.length > 0 ? sameGender : scored;
  return finalPool.map((item) => item.url);
}

export function buildOpenverseSearchQuery(
  attrs: CharacterAttributes,
  customQuery = '',
): string {
  const norm = normalizePortraitTraits(attrs, customQuery);
  const tokens: string[] = [];

  if (norm.gender === 'man') tokens.push('man');
  else if (norm.gender === 'nonBinary') tokens.push('androgynous person');
  else tokens.push('woman');

  if (norm.hairColor === 'blonde') tokens.push('blonde');
  else if (norm.hairColor === 'red') tokens.push('redhead');
  else if (norm.hairColor === 'silver') tokens.push('silver hair');
  else if (norm.hairColor === 'black') tokens.push('black hair');
  else if (norm.hairColor === 'brown') tokens.push('brunette');

  if (norm.wantsBeard === true) tokens.push('beard');
  if (norm.wantsFreckles) tokens.push('freckles');

  if (norm.eyeColor === 'blue') tokens.push('blue eyes');
  else if (norm.eyeColor === 'green') tokens.push('green eyes');

  if (norm.style === 'gothic') tokens.push('gothic');
  else if (norm.style === 'fantasy') tokens.push('fantasy');
  else if (norm.style === 'dark') tokens.push('dark moody');

  if (norm.skinTone === 'deep') tokens.push('black');

  tokens.push('portrait');
  return Array.from(new Set(tokens)).join(' ');
}

export function getUnsplashPortraitUrl(
  attrs: CharacterAttributes,
  _view: 'frontal' | 'perfil' = 'frontal',
  customQuery = '',
  candidateIndex = 0,
): string {
  const candidates = getRankedPortraitCandidates(attrs, customQuery);
  if (candidates.length === 0) return getLocalPortraitFallback(attrs.gender);
  const safeIndex = Math.abs(candidateIndex) % candidates.length;
  return candidates[safeIndex];
}

export function getLocalPortraitFallback(gender?: string): string {
  const g = (gender || '').toLowerCase();
  if (g.includes('hombre')) {
    return '/src/assets/images/char_dante_alvarez_1795758693217.jpg';
  }
  return '/src/assets/images/char_camila_delgado_1795758693849.jpg';
}

export function resolveSafeCoverUrl(
  url?: string | null,
  title = 'Obra de Noctabooks',
  _authorName = 'Noctabooks',
  category = 'Dark Romance',
): string {
  if (isPollinationsOrBrokenUrl(url)) {
    return getUnsplashBookCoverUrl(title, category);
  }
  return url as string;
}

export function resolveSafePortraitUrl(
  url: string | undefined | null,
  attrs: CharacterAttributes,
  view: 'frontal' | 'perfil' = 'frontal',
): string {
  if (isPollinationsOrBrokenUrl(url)) {
    return getUnsplashPortraitUrl(attrs, view);
  }
  return url as string;
}

export function handleImgFallback(
  e: React.SyntheticEvent<HTMLImageElement>,
  fallbackUrl: string,
): void {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = fallbackUrl;
}
