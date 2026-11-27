export type NavSection = 'inicio' | 'biblioteca' | 'escribir' | 'envivo' | 'perfil';

export type NovelCategory =
  | 'Todas'
  | 'Romance'
  | 'Dark Romance'
  | 'Fantasía'
  | 'Misterio'
  | 'Paranormal'
  | 'Terror'
  | '+18'
  | 'Poesía';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  dob: string;
  acceptedLaws: boolean;
  isFounder: boolean;
  isCreator?: boolean;
  hasAdminDelegation?: boolean;
  hasPlus?: boolean;
  suspended?: boolean;
  acceptedCopyrightDeclaration?: boolean;
  bio: string;
  role: string;
  createdAt: string;
  themePreference?: 'obsidiana' | 'burdeos' | 'pergamino';
  plusWaitlistJoined?: boolean;
  referralCode?: string;
  referredByCode?: string;
  referredEmails?: string[];
}

export type SceneDividerStyle = 'luna' | 'daga' | 'rosa' | 'estrellas';

export interface PlatformConfig {
  lawsTitle: string;
  lawsText: string;
  lawsConfirmationLabel: string;
  publicRegistrationEnabled: boolean;
  maintenanceMessage: string;
}

export interface FounderCode {
  id: string;
  code: string;
  createdAt: string;
  redeemedByName?: string;
  redeemedByEmail?: string;
  redeemedAt?: string;
}

export interface ModerationReport {
  id: string;
  targetType: 'chapter' | 'profile';
  targetId: string;
  targetTitle: string;
  reporterEmail: string;
  reason: string;
  createdAt: string;
  status:
    | 'Pendiente'
    | 'Advertida'
    | 'Contenido eliminado'
    | 'Usuario suspendido'
    | 'Resuelta'
    | 'Bloqueada';
  actionNote?: string;
}

export interface FounderAuthor {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  followers: number;
  novelsCount: number;
  isFollowing?: boolean;
}

export interface ParagraphComment {
  id: string;
  paragraphIndex: number;
  authorName: string;
  text: string;
  quoteSnippet?: string;
  isSpoilerOrReread?: boolean;
  createdAt: string;
}

export type ChapterReactionKey = 'destroyed' | 'fire' | 'shocked' | 'next_now' | 'love_hate';

export interface ChapterReactionState {
  counts: Record<ChapterReactionKey, number>;
  userReaction?: ChapterReactionKey;
}

export type ChapterReactionsMap = Record<string, ChapterReactionState>;

export interface NovelGlossaryTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
}

export interface ChapterPoll {
  id: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    votes: number;
  }>;
  userVotedOptionId?: string;
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  paragraphs: string[];
  publishedAt: string;
  wordCount: number;
  reads: number;
  soundtrack?: string;
  sceneDivider?: SceneDividerStyle;
  poll?: ChapterPoll;
  comments: ParagraphComment[];
}

export interface BookReview {
  id: string;
  novelId: string;
  authorName: string;
  rating: number;
  comment: string;
  vibes: string[];
  containsSpoilers: boolean;
  createdAt: string;
}

export interface ReadingStreakState {
  consecutiveNights: number;
  lastReadDate: string;
  midnightMinutes: number;
  totalReadingMinutes: number;
  unlockedBadges: string[];
}

export interface ReadingBookmark {
  novelId: string;
  chapterIndex: number;
  chapterId: string;
  paragraphIndex: number;
  scrollY: number;
  excerpt?: string;
  updatedAt: string;
}

export type HighlightColor = 'gold' | 'burgundy' | 'mint' | 'sky' | 'pink';

export interface TextHighlight {
  id: string;
  novelId: string;
  chapterId: string;
  paragraphIndex: number;
  text: string;
  color: HighlightColor;
  createdAt: string;
}

export interface CharacterAttributes {
  gender: string;
  build: string;
  ageGroup: string;
  skinTone: string;
  faceShape: string;
  expression: string;
  hairStyle: string;
  hairLength: string;
  hairColor: string;
  eyeShape: string;
  eyeColor: string;
  specialTraits: string[];
  wardrobe: string;
  atmosphere: string;
}

export interface CharacterSecret {
  id: string;
  unlockChapter: number;
  title: string;
  description: string;
}

export interface CharacterProfile {
  id: string;
  novelId: string;
  name: string;
  role: string;
  age: number;
  height: string;
  personality: string;
  portraitUrl: string;
  profilePortraitUrl?: string;
  attributes: CharacterAttributes;
  secrets: CharacterSecret[];
  position: { x: number; y: number };
}

export type RelationType = 'Padres' | 'Hermanos' | 'Pareja' | 'Aliados' | 'Rivales';

export interface CharacterRelation {
  id: string;
  fromId: string;
  toId: string;
  type: RelationType;
  label?: string;
}

export interface Novel {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  authorIsFounder: boolean;
  coAuthorName?: string;
  coAuthorEmail?: string;
  isFeatured?: boolean;
  category: Exclude<NovelCategory, 'Todas'>;
  isAdult: boolean;
  tropes?: string[];
  triggerWarnings?: string[];
  sceneDivider?: SceneDividerStyle;
  synopsis: string;
  coverUrl: string;
  seriesName?: string;
  rating: number;
  readsCount: number;
  chapters: Chapter[];
  characters: CharacterProfile[];
  relations: CharacterRelation[];
  glossary?: NovelGlossaryTerm[];
  copyrightHidden?: boolean;
  copyrightReportReason?: string;
  originalityDeclared?: boolean;
  publishedAt: string;
}

export interface ReadingList {
  id: string;
  title: string;
  description: string;
  curatorName: string;
  novelIds: string[];
  shareSlug: string;
  isPublic: boolean;
  likesCount: number;
  likedByMe?: boolean;
  createdAt: string;
}

export type LibraryStatus = 'Terminado' | 'Leyendo' | 'Pendiente' | 'Abandonado';

export interface LibraryEntry {
  id: string;
  novelId?: string;
  title: string;
  author: string;
  authorColor: string;
  status: LibraryStatus;
  rating: number;
  exactDate: string;
  seriesLabel: string;
  personalNotes: string;
  coverUrl?: string;
  isbn?: string;
  importedChapters?: Chapter[];
  sourceFormat?: 'Noctabooks' | 'PDF' | 'DOCX' | 'TXT' | 'EPUB' | 'ISBN' | 'Manual';
}

export interface SceneCard {
  id: string;
  chapterTitle: string;
  summary: string;
  pov: string;
  tension: 'Alta' | 'Media' | 'Clímax';
  done: boolean;
}

export interface GlossaryNote {
  id: string;
  term: string;
  category: 'Lugar' | 'Linaje' | 'Magia / Regla' | 'Objeto';
  description: string;
}

export interface VersionSnapshot {
  id: string;
  chapterTitle: string;
  wordCount: number;
  timestamp: string;
  authorshipHash: string;
  excerpt: string;
}

export interface BetaInvite {
  id: string;
  readerName: string;
  accessCode: string;
  status: 'Activo' | 'Revisado';
  feedback?: string;
}

export interface ScheduledRelease {
  id: string;
  novelTitle: string;
  chapterTitle: string;
  scheduledFor: string;
  status: 'Programado' | 'Publicado';
}

export interface WritingProject {
  id: string;
  title: string;
  category: Exclude<NovelCategory, 'Todas'>;
  tropes?: string[];
  triggerWarnings?: string[];
  coAuthorName?: string;
  coAuthorEmail?: string;
  sceneDivider?: SceneDividerStyle;
  dailyWordGoal: number;
  todayWordsWritten: number;
  chapters: Array<{
    id: string;
    number: number;
    title: string;
    content: string;
    soundtrack?: string;
    reads: number;
    highlightsCount: number;
    commentsCount: number;
    updatedAt: string;
  }>;
  scenes: SceneCard[];
  glossary: GlossaryNote[];
  versions: VersionSnapshot[];
  betaInvites: BetaInvite[];
}

export interface LiveRoom {
  id: string;
  title: string;
  hostName: string;
  hostIsFounder: boolean;
  mode: 'Video' | 'Audio';
  privacy: 'Pública' | 'Club de Fans';
  status: 'En Vivo' | 'Programada';
  scheduledTime?: string;
  viewersCount: number;
  topic: string;
}

export interface LiveMessage {
  id: string;
  roomId: string;
  authorName: string;
  authorBadge?: string;
  text: string;
  isQuestion: boolean;
  isHighlighted: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: 'follower' | 'chapter' | 'reply' | 'report' | 'founder_app' | 'new_user';
  title: string;
  detail: string;
  timeAgo: string;
  read: boolean;
}

export interface AwardCategory {
  id: string;
  period: 'mensual' | 'anual';
  genre: Exclude<NovelCategory, 'Todas'>;
  awardType: 'novela' | 'escritora';
  title: string;
  nominees: Array<{
    id: string;
    novelTitle: string;
    authorName: string;
    votes: number;
  }>;
  votedNomineeId?: string;
}

export interface FanClubPost {
  id: string;
  type: 'debate' | 'adelanto' | 'encuesta';
  authorName: string;
  title: string;
  body: string;
  createdAt: string;
  repliesCount: number;
  pollOptions?: Array<{ id: string; label: string; votes: number }>;
  votedOptionId?: string;
}
