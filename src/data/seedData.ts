import type {
  AppNotification,
  AwardCategory,
  BookReview,
  ChapterReactionKey,
  ChapterReactionsMap,
  FanClubPost,
  FounderAuthor,
  FounderCode,
  LibraryEntry,
  LiveMessage,
  LiveRoom,
  ModerationReport,
  Novel,
  NovelCategory,
  PlatformConfig,
  ReadingList,
  ReadingStreakState,
  SceneDividerStyle,
  ScheduledRelease,
  UserAccount,
  WritingProject,
} from '../types';

export function generateReferralCode(name: string, seedSuffix?: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 6);
  const tag = clean || 'NOCTA';
  if (seedSuffix) return `NOCTA-${tag}${seedSuffix}`;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 90;
  }
  const num = String(10 + Math.abs(hash)).slice(0, 2);
  return `NOCTA-${tag}${num}`;
}

export const FOUNDER_AUTHORS: FounderAuthor[] = [];

export const INITIAL_NOVELS: Novel[] = [
  {
    id: 'novel_cenizas',
    title: 'Cenizas de Terciopelo',
    authorId: 'usr_creator_evelin',
    authorName: 'Evelin Cazanda',
    authorIsFounder: true,
    category: 'Dark Romance',
    isAdult: true,
    tropes: ['Enemies to Lovers', 'Slow Burn', 'Tensión gótica'],
    triggerWarnings: ['Chantaje emocional', 'Duelo familiar'],
    sceneDivider: 'luna',
    synopsis:
      'Tras heredar la galería de antigüedades de su familia en Madrid, Camila Delgado descubre una deuda de sangre que la ata a Dante Álvarez, el heredero más temido del círculo privado de coleccionistas. Entre salones de mármol negro y cartas cifradas, nadie revela sus verdaderas cartas hasta el último baile.',
    coverUrl: '/src/assets/images/cover_cenizas_terciopelo_1795758691683.jpg',
    seriesName: 'Obra de muestra editorial',
    rating: 0,
    readsCount: 0,
    publishedAt: '2026-11-26',
    chapters: [
      {
        id: 'cenizas_cap_1',
        number: 1,
        title: 'Capítulo 1: El inventario de la madrugada',
        publishedAt: '2026-11-26',
        wordCount: 342,
        reads: 0,
        soundtrack: 'Max Richter — On the Nature of Daylight (Lluvia nocturna)',
        paragraphs: [
          'La lluvia golpeaba los vitrales de la galería Delgado con la cadencia de un reloj que llevaba diez años detenido. Camila pasó los dedos por el lomo de terciopelo borgoña del libro de cuentas que su padre había escondido detrás del retrato de su madre, sintiendo el polvo fino adherirse a su piel como una advertencia tardía.',
          'Cada página contenía fechas escritas con tinta ferrogálica y una única firma repetida en el margen inferior: D. Álvarez. No era un acreedor común; era el hombre cuyos apellidos aparecían en voz baja en cada subasta cerrada de Europa.',
          '***',
          'Cuando la campana de bronce de la entrada sonó a la una y cuarto de la madrugada, Camila no necesitó encender la lámpara de araña para saber quién había cruzado el umbral. El aroma a cedro húmedo, tabaco oscuro y lluvia fría lo precedía como una sentencia.',
          '«Llegas tres días tarde para saldar el último pagaré, Camila», murmuró Dante desde la penumbra del vestíbulo, sin quitarse los guantes de cuero negro. «Y sin embargo, elegiste encender las velas en lugar de huir. Eso dice mucho más de ti que los papeles de tu padre».',
        ],
        comments: [],
      },
    ],
    characters: [
      {
        id: 'char_dante',
        novelId: 'novel_cenizas',
        name: 'Dante Álvarez',
        role: 'Protagonista · Coleccionista',
        age: 29,
        height: '1,87 m',
        personality: 'Calculador, protector obsesivo, elegante y silencioso. Oculta una lealtad feroz tras su frialdad diplomática.',
        portraitUrl: '/src/assets/images/char_dante_alvarez_1795758693217.jpg',
        attributes: {
          gender: 'Hombre',
          build: 'Atlética y estilizada',
          ageGroup: '28-32 años',
          skinTone: 'Trigueño pálido',
          faceShape: 'Mandíbula marcada y angulosa',
          expression: 'Seria, intensa y contenida',
          hairStyle: 'Despeinado elegante',
          hairLength: 'Corto con volumen',
          hairColor: 'Negro espresso',
          eyeShape: 'Rasgados profundos',
          eyeColor: 'Gris tormenta',
          specialTraits: ['Ojeras sutiles', 'Anillo de sello dorado'],
          wardrobe: 'Abrigo negro de lana sobre camisa de seda oscura',
          atmosphere: 'Dark romance con luz dorada de velas',
        },
        secrets: [
          {
            id: 'sec_dante_1',
            unlockChapter: 1,
            title: 'Deuda heredada',
            description: 'Compró las deudas de la familia Delgado en secreto para evitar que cayeran en manos de un sindicato rival.',
          },
        ],
        position: { x: 240, y: 120 },
      },
      {
        id: 'char_camila',
        novelId: 'novel_cenizas',
        name: 'Camila Delgado',
        role: 'Protagonista · Restauradora',
        age: 25,
        height: '1,68 m',
        personality: 'Observadora, audaz, brillante descifrando manuscritos antiguos y reacia a ceder el control.',
        portraitUrl: '/src/assets/images/char_camila_delgado_1795758693849.jpg',
        attributes: {
          gender: 'Mujer',
          build: 'Esbelta',
          ageGroup: '24-27 años',
          skinTone: 'Clara cálida con pecas suaves',
          faceShape: 'Ovalada delicada',
          expression: 'Mirada desafiante y cálida',
          hairStyle: 'Ondas sueltas naturales',
          hairLength: 'Largo sobre los hombros',
          hairColor: 'Castaño oscuro',
          eyeShape: 'Almendrados expresivos',
          eyeColor: 'Ámbar dorado',
          specialTraits: ['Pecas sutiles', 'Pendientes de oro antiguo'],
          wardrobe: 'Vestido de terciopelo borgoña de corte clásico',
          atmosphere: 'Salón iluminado por candelabros',
        },
        secrets: [],
        position: { x: 560, y: 120 },
      },
    ],
    relations: [
      { id: 'rel_c_1', fromId: 'char_dante', toId: 'char_camila', type: 'Pareja', label: 'Pacto y tensión romántica' },
    ],
    glossary: [
      {
        id: 'gl_cen_1',
        term: 'tinta ferrogálica',
        category: 'Término histórico',
        definition: 'Tinta ácida utilizada en contratos antiguos de casas privadas; oscurece con los siglos hasta volverse casi indeleble.',
      },
    ],
  },
];

export const INITIAL_LIBRARY: LibraryEntry[] = [];

export const INITIAL_WRITING_PROJECT: WritingProject = {
  id: 'proj_1',
  title: 'Mi Nueva Historia',
  category: 'Dark Romance',
  tropes: [],
  triggerWarnings: [],
  sceneDivider: 'luna',
  dailyWordGoal: 1000,
  todayWordsWritten: 0,
  chapters: [
    {
      id: 'w_ch_1',
      number: 1,
      title: 'Capítulo 1',
      content: '',
      reads: 0,
      highlightsCount: 0,
      commentsCount: 0,
      updatedAt: '',
    },
  ],
  scenes: [],
  glossary: [],
  versions: [],
  betaInvites: [],
};

export const INITIAL_SCHEDULE: ScheduledRelease[] = [];

export const INITIAL_LIVE_ROOMS: LiveRoom[] = [];

export const INITIAL_LIVE_MESSAGES: LiveMessage[] = [];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [];

export const INITIAL_AWARDS: AwardCategory[] = [];

export const INITIAL_USERS_DIRECTORY: UserAccount[] = [
  {
    id: 'usr_creator_evelin',
    name: 'Evelin Cazanda',
    email: 'evelincazanda@gmail.com',
    dob: '1995-05-12',
    acceptedLaws: true,
    acceptedCopyrightDeclaration: true,
    isFounder: true,
    isCreator: true,
    hasPlus: true,
    bio: 'Creador/a y Administrador/a de Noctabooks. Curador/a del catálogo nocturno y responsable de la comunidad literaria.',
    role: 'Creador/a de Noctabooks',
    createdAt: '2026-01-01T10:00:00.000Z',
    themePreference: 'obsidiana',
    referralCode: 'NOCTA-EVELIN01',
    referredEmails: [],
  },
];

export const INITIAL_FOUNDER_CODES: FounderCode[] = [];

export const INITIAL_REPORTS: ModerationReport[] = [];

export const INITIAL_FAN_CLUB_POSTS: FanClubPost[] = [];

export const INITIAL_PLATFORM_CONFIG: PlatformConfig = {
  lawsTitle: 'Leyes de Noctabooks (Tolerancia Cero y Derechos de Autor)',
  lawsText:
    'Noctabooks mantiene tolerancia cero contra zoofilia, incesto y abuso o explotación sexual infantil. Si una obra dramática o de denuncia menciona abuso de menores, jamás puede mostrarse como consensuado, romantizado ni bien visto. Toda infracción bloquea el capítulo y cierra la cuenta de forma automática e irreversible.\n\n**Propiedad intelectual y anti-plagio:** Está terminantemente prohibido subir libros pirateados, escaneados o copiados sin autorización de su autor o autora.\n\n© 2026 Noctabooks. Todos los derechos reservados sobre el diseño, marca y estructura de la plataforma. Cada obra publicada pertenece exclusivamente a su autor/a registrado/a.',
  lawsConfirmationLabel:
    'Confirmo que soy mayor de 18 años y acepto cumplir estrictamente las Leyes de Noctabooks y el respeto por los derechos de autor.',
  publicRegistrationEnabled: true,
  maintenanceMessage:
    'El registro público de nuevos escritores, escritoras y lectores está temporalmente pausado por mantenimiento editorial. Volvé a intentarlo pronto.',
};

export const BOOK_VIBES_OPTIONS: string[] = [
  'Enemies to Lovers',
  'Slow Burn',
  'Plot Twist',
  'Plot Twist brutal',
  'Me hizo llorar',
  'Final abierto',
  'Tensión gótica',
  'Found Family',
  'Amor prohibido',
];

export const INITIAL_REVIEWS: BookReview[] = [];

export const INITIAL_READING_STREAK: ReadingStreakState = {
  consecutiveNights: 0,
  lastReadDate: '',
  midnightMinutes: 0,
  totalReadingMinutes: 0,
  unlockedBadges: [],
};

export const CHAPTER_REACTION_META: Array<{
  key: ChapterReactionKey;
  label: string;
  emoji: string;
}> = [
  { key: 'destroyed', label: 'Me destruyó', emoji: '😭' },
  { key: 'fire', label: 'Grité de emoción', emoji: '🔥' },
  { key: 'shocked', label: 'No lo vi venir', emoji: '😱' },
  { key: 'next_now', label: 'Necesito el siguiente', emoji: '⚡' },
  { key: 'love_hate', label: 'Lo amo/odio', emoji: '🖤' },
];

export const INITIAL_CHAPTER_REACTIONS: ChapterReactionsMap = {};

export const INITIAL_READING_LISTS: ReadingList[] = [];

export const TRIGGER_WARNINGS_OPTIONS: string[] = [
  'Contenido explícito +18',
  'Chantaje emocional',
  'Duelo familiar',
  'Violencia fantástica',
  'Obsesión y posesión',
  'Ansiedad / Pánico',
  'Traición y engaño',
  'Mención de sangre',
];

export const SCENE_DIVIDERS: Array<{
  id: SceneDividerStyle;
  label: string;
  symbol: string;
}> = [
  { id: 'luna', label: 'Luna', symbol: '☾' },
  { id: 'daga', label: 'Daga', symbol: '†' },
  { id: 'rosa', label: 'Rosa', symbol: '❀' },
  { id: 'estrellas', label: 'Estrellas', symbol: '✦' },
];

export const AUDIOBOOK_ACCENTS: Array<{
  code: 'es-AR' | 'es-ES' | 'es-MX' | 'es-CO' | 'es-CL' | 'es-US';
  label: string;
  region: string;
}> = [
  { code: 'es-AR', label: 'Argentina', region: 'Rioplatense (es-AR)' },
  { code: 'es-ES', label: 'España', region: 'Castellano (es-ES)' },
  { code: 'es-MX', label: 'México', region: 'Latinoamérica Norte (es-MX)' },
  { code: 'es-CO', label: 'Colombia', region: 'Andino / Caribe (es-CO)' },
  { code: 'es-CL', label: 'Chile', region: 'Austral (es-CL)' },
  { code: 'es-US', label: 'EE. UU. Latino', region: 'Español Latino (es-US)' },
];


