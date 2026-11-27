import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookMarked,
  Compass,
  Crown,
  Feather,
  Lock,
  Moon,
  Radio,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AuthGateModal } from './components/AuthGateModal';
import { BookReviewsModal } from './components/BookReviewsModal';
import { CharacterStudioModal } from './components/CharacterStudioModal';
import { CreatorPanelModal, type ReportQuickAction } from './components/CreatorPanelModal';
import { ExploreView } from './components/ExploreView';
import { LibraryView } from './components/LibraryView';
import { LiveView } from './components/LiveView';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReaderView } from './components/ReaderView';
import { ReportModal } from './components/ReportModal';
import { SharedListModal } from './components/SharedListModal';
import { WriteView } from './components/WriteView';
import {
  FOUNDER_AUTHORS,
  generateReferralCode,
  INITIAL_AWARDS,
  INITIAL_CHAPTER_REACTIONS,
  INITIAL_FAN_CLUB_POSTS,
  INITIAL_FOUNDER_CODES,
  INITIAL_LIBRARY,
  INITIAL_LIVE_MESSAGES,
  INITIAL_LIVE_ROOMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_NOVELS,
  INITIAL_PLATFORM_CONFIG,
  INITIAL_READING_LISTS,
  INITIAL_READING_STREAK,
  INITIAL_REPORTS,
  INITIAL_REVIEWS,
  INITIAL_SCHEDULE,
  INITIAL_USERS_DIRECTORY,
  INITIAL_WRITING_PROJECT,
} from './data/seedData';
import type {
  AppNotification,
  AwardCategory,
  BookReview,
  ChapterReactionKey,
  ChapterReactionsMap,
  CharacterProfile,
  CharacterRelation,
  FanClubPost,
  FounderAuthor,
  FounderCode,
  LibraryEntry,
  LiveRoom,
  ModerationReport,
  NavSection,
  Novel,
  NovelCategory,
  PlatformConfig,
  ReadingBookmark,
  ReadingList,
  ReadingStreakState,
  SceneDividerStyle,
  ScheduledRelease,
  TextHighlight,
  UserAccount,
  WritingProject,
} from './types';
import {
  dispatchWebPushAlert,
  PENDING_SW_PUSH_KEY,
  registerPushServiceWorker,
  type SwPushNotificationRecord,
  syncPushSubscriptionEmail,
} from './utils/pushNotifications';
import {
  getSuspendedRecordLocal,
  loadOfflineState,
  markSuspendedLocal,
  saveOfflineState,
} from './utils/storage';
import {
  getUnsplashBookCoverUrl,
  isPollinationsOrBrokenUrl,
  resolveSafeCoverUrl,
  resolveSafePortraitUrl,
} from './utils/fallbackImages';

const DEFAULT_CREATOR_EMAIL = 'evelincazanda@gmail.com';
const PRIMARY_CREATOR_EMAILS = new Set([
  DEFAULT_CREATOR_EMAIL,
  'milagrosmarques6@gmail.com',
]);
const LEGACY_FAKE_NOTIFICATION_IDS = new Set(['not_1', 'not_2', 'not_3']);

function isCreatorEmailMatch(
  email?: string | null,
  configuredCreatorEmail = DEFAULT_CREATOR_EMAIL,
): boolean {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return false;
  return (
    clean === configuredCreatorEmail.trim().toLowerCase() ||
    PRIMARY_CREATOR_EMAILS.has(clean)
  );
}

const DEFAULT_USER: UserAccount = {
  id: 'usr_creator_evelin',
  name: 'Evelin Cazanda',
  email: DEFAULT_CREATOR_EMAIL,
  dob: '1995-05-12',
  acceptedLaws: true,
  acceptedCopyrightDeclaration: true,
  isFounder: true,
  isCreator: true,
  hasAdminDelegation: true,
  hasPlus: true,
  bio: 'Creador/a y Administrador/a de Noctabooks. Curador/a del catálogo nocturno y responsable de la comunidad literaria.',
  role: 'Creador/a de Noctabooks',
  createdAt: '2026-01-01T10:00:00.000Z',
  themePreference: 'obsidiana',
  referralCode: 'NOCTA-EVELIN01',
  referredEmails: [],
};

const GUEST_USER: UserAccount = {
  id: 'usr_guest',
  name: 'Visitante Nocturno/a',
  email: '',
  dob: '',
  acceptedLaws: false,
  acceptedCopyrightDeclaration: false,
  isFounder: false,
  isCreator: false,
  hasAdminDelegation: false,
  hasPlus: false,
  bio: '',
  role: 'Visitante · Registro +18 requerido',
  createdAt: '',
  themePreference: 'obsidiana',
  referralCode: '',
  referredEmails: [],
};

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('inicio');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<UserAccount>(GUEST_USER);
  const [creatorToken, setCreatorToken] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [suspendedInfo, setSuspendedInfo] = useState<{ law: string; reason: string } | null>(null);

  const [novels, setNovels] = useState<Novel[]>(INITIAL_NOVELS);
  const [founders, setFounders] = useState<FounderAuthor[]>(FOUNDER_AUTHORS);
  const [library, setLibrary] = useState<LibraryEntry[]>(INITIAL_LIBRARY);
  const [writingProject, setWritingProject] = useState<WritingProject>(INITIAL_WRITING_PROJECT);
  const [schedule, setSchedule] = useState<ScheduledRelease[]>(INITIAL_SCHEDULE);
  const [liveRooms, setLiveRooms] = useState<LiveRoom[]>(INITIAL_LIVE_ROOMS);
  const [userNotificationsMap, setUserNotificationsMap] = useState<Record<string, AppNotification[]>>({});
  const [creatorNotifications, setCreatorNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [creatorEmail, setCreatorEmail] = useState<string>(DEFAULT_CREATOR_EMAIL);
  const [usersDirectory, setUsersDirectory] = useState<UserAccount[]>(INITIAL_USERS_DIRECTORY);
  const [founderCodes, setFounderCodes] = useState<FounderCode[]>(INITIAL_FOUNDER_CODES);
  const [reports, setReports] = useState<ModerationReport[]>(INITIAL_REPORTS);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(INITIAL_PLATFORM_CONFIG);
  const [awards, setAwards] = useState<AwardCategory[]>(INITIAL_AWARDS);
  const [fanClubPosts, setFanClubPosts] = useState<FanClubPost[]>(INITIAL_FAN_CLUB_POSTS);
  const [highlights, setHighlights] = useState<TextHighlight[]>([]);
  const [downloadedNovelIds, setDownloadedNovelIds] = useState<string[]>([]);
  const [readingProgress, setReadingProgress] = useState<Record<string, number>>({});
  const [reviews, setReviews] = useState<BookReview[]>(INITIAL_REVIEWS);
  const [readingStreak, setReadingStreak] = useState<ReadingStreakState>(INITIAL_READING_STREAK);
  const [bookmarks, setBookmarks] = useState<Record<string, ReadingBookmark>>({});
  const [privateNotes, setPrivateNotes] = useState<Record<string, string>>({});
  const [chapterReactions, setChapterReactions] = useState<ChapterReactionsMap>(
    INITIAL_CHAPTER_REACTIONS,
  );
  const [readingLists, setReadingLists] = useState<ReadingList[]>(INITIAL_READING_LISTS);

  // Active overlays
  const [readerTarget, setReaderTarget] = useState<{ novel: Novel; chapterIdx: number } | null>(null);
  const [studioNovelId, setStudioNovelId] = useState<string | null>(null);
  const [reviewsTargetNovel, setReviewsTargetNovel] = useState<Novel | null>(null);
  const [sharedListTarget, setSharedListTarget] = useState<ReadingList | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCreatorPanel, setShowCreatorPanel] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: 'chapter' | 'profile';
    id: string;
    title: string;
  } | null>(null);

  const [hydrated, setHydrated] = useState(false);

  // Hydrate offline IndexedDB/LocalStorage state
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [
        savedAuth,
        savedUser,
        savedNovels,
        savedFounders,
        savedLibrary,
        savedProject,
        savedSchedule,
        savedHighlights,
        savedDownloaded,
        savedProgress,
        savedAwards,
        savedFanClub,
        savedNotifications,
        savedCreatorNotifs,
        savedCreatorEmail,
        savedUsersDir,
        savedFounderCodes,
        savedReports,
        savedPlatformConfig,
        savedReviews,
        savedStreak,
        savedBookmarks,
        savedPrivateNotes,
        savedReactions,
        savedReadingLists,
        savedUserNotifsMap,
        alreadyCleanedLaunch,
        pendingSwPushes,
        explicitLoggedOut,
      ] = await Promise.all([
        loadOfflineState<boolean | null>('is_authenticated_v1', null),
        loadOfflineState<UserAccount | null>('user_v2', null),
        loadOfflineState<Novel[]>('novels', INITIAL_NOVELS),
        loadOfflineState<FounderAuthor[]>('founders_list', FOUNDER_AUTHORS),
        loadOfflineState<LibraryEntry[]>('library', INITIAL_LIBRARY),
        loadOfflineState<WritingProject>('writing_project', INITIAL_WRITING_PROJECT),
        loadOfflineState<ScheduledRelease[]>('schedule', INITIAL_SCHEDULE),
        loadOfflineState<TextHighlight[]>('highlights', []),
        loadOfflineState<string[]>('downloaded_ids', []),
        loadOfflineState<Record<string, number>>('reading_progress', {}),
        loadOfflineState<AwardCategory[]>('awards_v2', INITIAL_AWARDS),
        loadOfflineState<FanClubPost[]>('fan_club', INITIAL_FAN_CLUB_POSTS),
        loadOfflineState<AppNotification[]>('notifications', INITIAL_NOTIFICATIONS),
        loadOfflineState<AppNotification[]>('creator_notifications', INITIAL_NOTIFICATIONS),
        loadOfflineState<string>('creator_email', DEFAULT_CREATOR_EMAIL),
        loadOfflineState<UserAccount[]>('users_directory', INITIAL_USERS_DIRECTORY),
        loadOfflineState<FounderCode[]>('founder_codes', INITIAL_FOUNDER_CODES),
        loadOfflineState<ModerationReport[]>('moderation_reports_v2', INITIAL_REPORTS),
        loadOfflineState<PlatformConfig>('platform_config', INITIAL_PLATFORM_CONFIG),
        loadOfflineState<BookReview[]>('book_reviews_v1', INITIAL_REVIEWS),
        loadOfflineState<ReadingStreakState>('reading_streak_v1', INITIAL_READING_STREAK),
        loadOfflineState<Record<string, ReadingBookmark>>('reading_bookmarks_v1', {}),
        loadOfflineState<Record<string, string>>('private_novel_notes_v1', {}),
        loadOfflineState<ChapterReactionsMap>('chapter_reactions_v1', INITIAL_CHAPTER_REACTIONS),
        loadOfflineState<ReadingList[]>('reading_lists_v1', INITIAL_READING_LISTS),
        loadOfflineState<Record<string, AppNotification[]>>('user_notifications_map_v1', {}),
        loadOfflineState<boolean>('launch_cleanup_v1', false),
        loadOfflineState<SwPushNotificationRecord[]>(PENDING_SW_PUSH_KEY, []),
        loadOfflineState<boolean>('explicit_logged_out_v1', false),
      ]);

      if (!active) return;

      const LEGACY_SEED_USER_IDS = new Set(['usr_fundadora_1', 'usr_isolde', 'usr_lucia']);
      const LEGACY_FAKE_REFERRALS = new Set([
        'valeria@noctabooks.app',
        'isolde@noctabooks.app',
        'clara@noctabooks.app',
      ]);

      const normalizedCreator = (savedCreatorEmail || DEFAULT_CREATOR_EMAIL).trim().toLowerCase();
      // Security rule: Creator accounts are NEVER auto-logged in from local storage or default seed state.
      // Creator access requires manual email + creator password/code login per session.
      const savedLooksLikeCreator = Boolean(
        savedUser &&
          (savedUser.isCreator ||
            savedUser.id === 'usr_creator_evelin' ||
            isCreatorEmailMatch(savedUser.email, normalizedCreator) ||
            savedUser.role?.toLowerCase().includes('creador')),
      );

      if (savedLooksLikeCreator) {
        saveOfflineState('is_authenticated_v1', false);
        saveOfflineState('user_v2', GUEST_USER);
      }

      const hasSavedRegularUser = Boolean(
        !explicitLoggedOut &&
          !savedLooksLikeCreator &&
          savedAuth === true &&
          savedUser?.email &&
          savedUser.acceptedLaws,
      );

      const effectiveSavedUser: UserAccount = hasSavedRegularUser
        ? (savedUser as UserAccount)
        : GUEST_USER;
      const authenticated = hasSavedRegularUser;

      if (authenticated && effectiveSavedUser.email) {
        const susp = getSuspendedRecordLocal(effectiveSavedUser.email);
        if (susp) {
          setSuspendedInfo(susp);
        }
      }

      const rawDir = !alreadyCleanedLaunch
        ? savedUsersDir.filter((u) => !LEGACY_SEED_USER_IDS.has(u.id))
        : savedUsersDir;

      const mappedDirectory = rawDir.map((u) => {
        const seedU = INITIAL_USERS_DIRECTORY.find(
          (su) => su.email.toLowerCase() === u.email.toLowerCase(),
        );
        const filteredRefs = (u.referredEmails ?? seedU?.referredEmails ?? []).filter(
          (em) => alreadyCleanedLaunch || !LEGACY_FAKE_REFERRALS.has(em.toLowerCase()),
        );
        const normalizedRole =
          u.role === 'Creadora de Noctabooks'
            ? 'Creador/a de Noctabooks'
            : u.role === 'Lectora y Escritora'
              ? 'Lector/a y Escritor/a'
              : u.role;
        const isCreatorAccount =
          isCreatorEmailMatch(u.email, normalizedCreator) || Boolean(u.isCreator);
        return {
          ...u,
          role: isCreatorAccount ? 'Creador/a de Noctabooks' : normalizedRole,
          isCreator: isCreatorAccount,
          isFounder: isCreatorAccount || u.isFounder,
          hasPlus: isCreatorAccount || u.hasPlus,
          hasAdminDelegation: isCreatorAccount || Boolean(u.hasAdminDelegation),
          referralCode: u.referralCode || seedU?.referralCode || generateReferralCode(u.name),
          referredEmails: filteredRefs,
        };
      });

      // Ensure unique emails and unique React keys (id) in usersDirectory
      const seenEmails = new Set<string>();
      const seenIds = new Set<string>();
      const syncedDirectory: UserAccount[] = [];
      for (const u of mappedDirectory) {
        const emailKey = u.email.trim().toLowerCase();
        if (emailKey && seenEmails.has(emailKey)) continue;
        if (emailKey) seenEmails.add(emailKey);
        let safeId = u.id;
        if (!safeId || seenIds.has(safeId)) {
          safeId = `usr_${emailKey.replace(/[^a-z0-9]/g, '_').slice(0, 18)}_${syncedDirectory.length}`;
        }
        seenIds.add(safeId);
        syncedDirectory.push(safeId === u.id ? u : { ...u, id: safeId });
      }

      if (!seenEmails.has(DEFAULT_USER.email.toLowerCase())) {
        syncedDirectory.unshift({
          ...DEFAULT_USER,
          id: seenIds.has(DEFAULT_USER.id) ? `usr_creator_${Date.now()}` : DEFAULT_USER.id,
        });
      }

      let syncedUser: UserAccount = GUEST_USER;
      if (authenticated) {
        const dirMatch = syncedDirectory.find(
          (u) => u.email.toLowerCase() === effectiveSavedUser.email.toLowerCase(),
        );
        const cleanedUserRefs = (effectiveSavedUser.referredEmails ?? []).filter(
          (em) => alreadyCleanedLaunch || !LEGACY_FAKE_REFERRALS.has(em.toLowerCase()),
        );
        const normalizedUserRole =
          effectiveSavedUser.role === 'Lectora y Escritora'
            ? 'Lector/a y Escritor/a'
            : effectiveSavedUser.role === 'Creadora de Noctabooks'
              ? 'Lector/a y Escritor/a'
              : effectiveSavedUser.role;
        syncedUser = {
          ...effectiveSavedUser,
          role: normalizedUserRole,
          isCreator: false,
          referralCode:
            effectiveSavedUser.referralCode || generateReferralCode(effectiveSavedUser.name),
          referredEmails: cleanedUserRefs,
          hasAdminDelegation: Boolean(
            dirMatch?.hasAdminDelegation && !isCreatorEmailMatch(effectiveSavedUser.email, normalizedCreator),
          ),
        };
      }

      const filteredSeedNovels = !alreadyCleanedLaunch
        ? savedNovels
            .filter(
              (n) =>
                n.id !== 'novel_corona' &&
                !n.title.toLowerCase().includes('viuda negra'),
            )
            .map((n) => {
              if (n.id !== 'novel_cenizas') return n;
              const seedExample = INITIAL_NOVELS[0];
              return seedExample
                ? {
                    ...seedExample,
                    chapters: seedExample.chapters.slice(0, 1),
                    rating: 0,
                    readsCount: 0,
                  }
                : n;
            })
        : savedNovels;

      const enrichedNovels = filteredSeedNovels.map((n) => {
        const seedNovel = INITIAL_NOVELS.find((sn) => sn.id === n.id);
        const isGenericSeedCover =
          n.id === 'novel_cenizas' &&
          Boolean(n.coverUrl?.includes('photo-1636572644856-219441002f7f'));
        const safeCoverUrl =
          isGenericSeedCover && seedNovel
            ? seedNovel.coverUrl
            : resolveSafeCoverUrl(n.coverUrl, n.title, n.authorName, n.category);
        const safeCharacters = (n.characters ?? []).map((ch) => {
          const seedChar = seedNovel?.characters.find((sc) => sc.id === ch.id);
          const isOldGenericCharPortrait =
            (ch.id === 'char_dante' && ch.portraitUrl?.includes('photo-1506794778202')) ||
            (ch.id === 'char_camila' && ch.portraitUrl?.includes('photo-1531746020798'));
          const resolvedFrontal =
            isOldGenericCharPortrait && seedChar
              ? seedChar.portraitUrl
              : resolveSafePortraitUrl(ch.portraitUrl, ch.attributes, 'frontal');
          return {
            ...ch,
            portraitUrl: resolvedFrontal,
            profilePortraitUrl: ch.profilePortraitUrl
              ? resolveSafePortraitUrl(ch.profilePortraitUrl, ch.attributes, 'perfil')
              : ch.profilePortraitUrl,
          };
        });
        return {
          ...n,
          coverUrl: safeCoverUrl,
          characters: safeCharacters,
          tropes: n.tropes && n.tropes.length > 0 ? n.tropes : seedNovel?.tropes,
          triggerWarnings:
            n.triggerWarnings && n.triggerWarnings.length > 0
              ? n.triggerWarnings
              : seedNovel?.triggerWarnings,
          sceneDivider: n.sceneDivider ?? seedNovel?.sceneDivider,
          glossary: n.glossary && n.glossary.length > 0 ? n.glossary : seedNovel?.glossary,
          chapters: n.chapters.map((ch) => {
            const seedCh = seedNovel?.chapters.find((sc) => sc.id === ch.id);
            if (!seedCh) return ch;
            const existingIds = new Set(ch.comments.map((c) => c.id));
            const missingSeedComments = seedCh.comments.filter((sc) => !existingIds.has(sc.id));
            return {
              ...ch,
              soundtrack: ch.soundtrack ?? seedCh.soundtrack,
              comments:
                missingSeedComments.length > 0
                  ? [...ch.comments, ...missingSeedComments]
                  : ch.comments,
            };
          }),
        };
      });

      const LEGACY_FOUNDER_IDS = new Set(['auth_valeria', 'auth_isolde', 'auth_clara']);
      const LEGACY_LIBRARY_IDS = new Set(['lib_1', 'lib_2', 'lib_3', 'lib_4']);
      const LEGACY_SCHEDULE_IDS = new Set(['sch_1', 'sch_2']);
      const LEGACY_CODE_IDS = new Set(['fc_code_1', 'fc_code_2']);
      const LEGACY_REPORT_IDS = new Set(['rep_seed_1', 'rep_seed_2']);
      const LEGACY_FANCLUB_IDS = new Set(['fc_1', 'fc_2', 'fc_3']);
      const LEGACY_REVIEW_IDS = new Set(['rev_1', 'rev_2', 'rev_3']);
      const LEGACY_LIST_IDS = new Set(['list_3am', 'list_villanos', 'list_pagina1']);
      const LEGACY_AWARD_CAT_IDS = new Set(['cat_dark_2026', 'cat_fantasia_2026', 'cat_misterio_2026']);

      const cleanFounders = !alreadyCleanedLaunch
        ? savedFounders.filter((f) => !LEGACY_FOUNDER_IDS.has(f.id))
        : savedFounders;
      const cleanLibrary = (!alreadyCleanedLaunch
        ? savedLibrary.filter((l) => !LEGACY_LIBRARY_IDS.has(l.id))
        : savedLibrary
      ).map((l) =>
        l.coverUrl && isPollinationsOrBrokenUrl(l.coverUrl)
          ? { ...l, coverUrl: getUnsplashBookCoverUrl(l.title) }
          : l,
      );
      const cleanSchedule = !alreadyCleanedLaunch
        ? savedSchedule.filter((s) => !LEGACY_SCHEDULE_IDS.has(s.id))
        : savedSchedule;
      const cleanCodes = !alreadyCleanedLaunch
        ? savedFounderCodes.filter((c) => !LEGACY_CODE_IDS.has(c.id))
        : savedFounderCodes;
      const cleanReports = !alreadyCleanedLaunch
        ? savedReports.filter((r) => !LEGACY_REPORT_IDS.has(r.id))
        : savedReports;
      const cleanFanClub = !alreadyCleanedLaunch
        ? savedFanClub.filter((p) => !LEGACY_FANCLUB_IDS.has(p.id))
        : savedFanClub;
      const cleanReviews = !alreadyCleanedLaunch
        ? savedReviews.filter((r) => !LEGACY_REVIEW_IDS.has(r.id))
        : savedReviews;
      const cleanReadingLists = !alreadyCleanedLaunch
        ? savedReadingLists.filter((l) => !LEGACY_LIST_IDS.has(l.id))
        : savedReadingLists;
      const cleanAwards = !alreadyCleanedLaunch
        ? savedAwards.filter((cat) => !LEGACY_AWARD_CAT_IDS.has(cat.id))
        : savedAwards;
      const cleanStreak =
        !alreadyCleanedLaunch &&
        savedStreak.consecutiveNights === 12 &&
        savedStreak.totalReadingMinutes === 420
          ? INITIAL_READING_STREAK
          : savedStreak;
      const cleanDownloaded = !alreadyCleanedLaunch
        ? savedDownloaded.filter((id) => id !== 'novel_corona' && id !== 'novel_cenizas')
        : savedDownloaded;
      const cleanProgress = !alreadyCleanedLaunch
        ? Object.fromEntries(
            Object.entries(savedProgress).filter(
              ([id]) => id !== 'novel_corona' && id !== 'novel_cenizas',
            ),
          )
        : savedProgress;
      const cleanReactions = !alreadyCleanedLaunch
        ? Object.fromEntries(
            Object.entries(savedReactions).filter(
              ([chId]) => !['cenizas_cap_1', 'cenizas_cap_2', 'corona_cap_1'].includes(chId),
            ),
          )
        : savedReactions;
      const cleanProject =
        !alreadyCleanedLaunch && savedProject.title === 'Heredera de las Sombras'
          ? INITIAL_WRITING_PROJECT
          : {
              ...savedProject,
              tropes: savedProject.tropes ?? INITIAL_WRITING_PROJECT.tropes,
              triggerWarnings: savedProject.triggerWarnings ?? INITIAL_WRITING_PROJECT.triggerWarnings,
              sceneDivider: savedProject.sceneDivider ?? INITIAL_WRITING_PROJECT.sceneDivider,
            };

      if (!alreadyCleanedLaunch) {
        saveOfflineState('launch_cleanup_v1', true);
      }

      setIsAuthenticated(authenticated);
      setUser(syncedUser);
      setNovels(enrichedNovels);
      setFounders(cleanFounders);
      setLibrary(cleanLibrary);
      setWritingProject(cleanProject);
      setSchedule(cleanSchedule);
      setHighlights(savedHighlights);
      setDownloadedNovelIds(cleanDownloaded);
      setReadingProgress(cleanProgress);
      setAwards(cleanAwards);
      setFanClubPosts(cleanFanClub);
      const cleanedLegacyNotifications = savedNotifications.filter(
        (n) => !LEGACY_FAKE_NOTIFICATION_IDS.has(n.id),
      );
      const cleanedCreatorNotifications = savedCreatorNotifs.filter(
        (n) => !LEGACY_FAKE_NOTIFICATION_IDS.has(n.id),
      );
      const cleanedUserNotifsMap: Record<string, AppNotification[]> = {};
      for (const [emailKey, items] of Object.entries(savedUserNotifsMap || {})) {
        if (Array.isArray(items)) {
          cleanedUserNotifsMap[emailKey.toLowerCase()] = items.filter(
            (n) => !LEGACY_FAKE_NOTIFICATION_IDS.has(n.id),
          );
        }
      }
      if (authenticated && syncedUser.email) {
        const key = syncedUser.email.toLowerCase();
        if (!cleanedUserNotifsMap[key] && cleanedLegacyNotifications.length > 0) {
          cleanedUserNotifsMap[key] = cleanedLegacyNotifications;
        }
      }

      if (Array.isArray(pendingSwPushes) && pendingSwPushes.length > 0) {
        const fallbackKey = authenticated && syncedUser.email ? syncedUser.email.toLowerCase() : '';
        for (const swNotif of pendingSwPushes) {
          if (!swNotif || !swNotif.title) continue;
          const targetKey = (swNotif.targetEmail || fallbackKey).trim().toLowerCase();
          if (!targetKey) continue;
          const existingList = cleanedUserNotifsMap[targetKey] ?? [];
          const alreadyPresent = existingList.some(
            (n) =>
              n.id === swNotif.id ||
              (n.title === swNotif.title && n.detail === swNotif.detail),
          );
          if (!alreadyPresent) {
            cleanedUserNotifsMap[targetKey] = [
              {
                id: swNotif.id,
                type: swNotif.type || 'chapter',
                title: swNotif.title,
                detail: swNotif.detail,
                timeAgo: swNotif.timeAgo || 'Recién',
                read: false,
              },
              ...existingList,
            ];
          }
        }
        saveOfflineState(PENDING_SW_PUSH_KEY, []);
      }

      setUserNotificationsMap(cleanedUserNotifsMap);
      setCreatorNotifications(cleanedCreatorNotifications);
      setCreatorEmail(normalizedCreator);
      setUsersDirectory(syncedDirectory);
      setFounderCodes(cleanCodes);
      setReports(cleanReports);
      setPlatformConfig(savedPlatformConfig);
      setReviews(cleanReviews);
      setReadingStreak(cleanStreak);
      setBookmarks(savedBookmarks);
      setPrivateNotes(savedPrivateNotes);
      setChapterReactions(cleanReactions);
      setReadingLists(cleanReadingLists);

      const urlParams = new URLSearchParams(window.location.search);
      const listSlug = urlParams.get('lista');
      if (listSlug) {
        const foundList = cleanReadingLists.find((l) => l.shareSlug === listSlug && l.isPublic);
        if (foundList) setSharedListTarget(foundList);
      }
      const refParam = urlParams.get('ref');
      if ((refParam && refParam.trim()) || (!authenticated && !listSlug)) {
        setShowAuthModal(true);
      }
      if (urlParams.get('notif') === '1' && authenticated) {
        setShowNotifications(true);
      }

      setHydrated(true);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Register sw-push.js and bridge incoming Service Worker Push messages into Noctabooks' centralized bell
  useEffect(() => {
    if (!hydrated) return;
    registerPushServiceWorker().then(() => {
      if (isAuthenticated && user.email) {
        syncPushSubscriptionEmail(user.email);
      }
    });

    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type?: string; notification?: SwPushNotificationRecord }
        | undefined;
      if (!data) return;

      if (data.type === 'NOCTABOOKS_PUSH_RECEIVED' && data.notification) {
        const swNotif = data.notification;
        const targetKey = (
          swNotif.targetEmail ||
          (isAuthenticated && user.email ? user.email : '')
        )
          .trim()
          .toLowerCase();
        if (targetKey) {
          setUserNotificationsMap((prev) => {
            const list = prev[targetKey] ?? [];
            const alreadyPresent = list.some(
              (n) =>
                n.id === swNotif.id ||
                (n.title === swNotif.title && n.detail === swNotif.detail),
            );
            if (alreadyPresent) return prev;
            return {
              ...prev,
              [targetKey]: [
                {
                  id: swNotif.id,
                  type: swNotif.type || 'chapter',
                  title: swNotif.title,
                  detail: swNotif.detail,
                  timeAgo: 'Ahora',
                  read: false,
                },
                ...list,
              ],
            };
          });
        }
        saveOfflineState(PENDING_SW_PUSH_KEY, []);
      } else if (data.type === 'NOCTABOOKS_PUSH_OPENED') {
        if (isAuthenticated) {
          setShowNotifications(true);
        } else {
          setShowAuthModal(true);
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [hydrated, isAuthenticated, user.email]);

  // Persist changes to IndexedDB automatically
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('is_authenticated_v1', isAuthenticated);
  }, [isAuthenticated, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('user_v2', user);
  }, [user, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('novels', novels);
  }, [novels, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('founders_list', founders);
  }, [founders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('library', library);
  }, [library, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('writing_project', writingProject);
  }, [writingProject, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('schedule', schedule);
  }, [schedule, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('highlights', highlights);
  }, [highlights, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('downloaded_ids', downloadedNovelIds);
  }, [downloadedNovelIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('reading_progress', readingProgress);
  }, [readingProgress, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('awards_v2', awards);
  }, [awards, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('fan_club', fanClubPosts);
  }, [fanClubPosts, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('user_notifications_map_v1', userNotificationsMap);
  }, [userNotificationsMap, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('creator_notifications', creatorNotifications);
  }, [creatorNotifications, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('creator_email', creatorEmail);
  }, [creatorEmail, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('users_directory', usersDirectory);
  }, [usersDirectory, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('founder_codes', founderCodes);
  }, [founderCodes, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('moderation_reports_v2', reports);
  }, [reports, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('platform_config', platformConfig);
  }, [platformConfig, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('book_reviews_v1', reviews);
  }, [reviews, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('reading_streak_v1', readingStreak);
  }, [readingStreak, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('reading_bookmarks_v1', bookmarks);
  }, [bookmarks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('private_novel_notes_v1', privateNotes);
  }, [privateNotes, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('chapter_reactions_v1', chapterReactions);
  }, [chapterReactions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('reading_lists_v1', readingLists);
  }, [readingLists, hydrated]);

  const isPrimaryCreator = Boolean(
    isAuthenticated &&
      creatorToken &&
      (isCreatorEmailMatch(user.email, creatorEmail) || Boolean(user.isCreator)),
  );
  const canAccessCreatorPanel = Boolean(
    isPrimaryCreator ||
      (isAuthenticated &&
        Boolean(user.hasAdminDelegation) &&
        !isCreatorEmailMatch(user.email, creatorEmail)),
  );

  const handleLogout = () => {
    saveOfflineState('explicit_logged_out_v1', true);
    saveOfflineState('is_authenticated_v1', false);
    saveOfflineState('user_v2', GUEST_USER);
    setCreatorToken(null);
    setIsAuthenticated(false);
    setUser(GUEST_USER);
    setReaderTarget(null);
    setStudioNovelId(null);
    setShowCreatorPanel(false);
    setActiveNav('inicio');
  };

  const activeUserEmailKey = isAuthenticated && user.email ? user.email.trim().toLowerCase() : '';
  const notifications: AppNotification[] = activeUserEmailKey
    ? userNotificationsMap[activeUserEmailKey] ?? []
    : [];

  // Handlers
  const enqueueNotificationForEmail = useCallback(
    (targetEmail: string, n: Omit<AppNotification, 'id' | 'timeAgo' | 'read'>) => {
      const key = targetEmail.trim().toLowerCase();
      if (!key) return;
      const entry: AppNotification = {
        ...n,
        id: `not_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timeAgo: 'Ahora',
        read: false,
      };
      setUserNotificationsMap((prev) => ({
        ...prev,
        [key]: [entry, ...(prev[key] ?? [])],
      }));
    },
    [],
  );

  const pushNotification = (n: Omit<AppNotification, 'id' | 'timeAgo' | 'read'>) => {
    if (!user.email) return;
    enqueueNotificationForEmail(user.email, n);
  };

  const pushCreatorAlert = (
    n: Omit<AppNotification, 'id' | 'timeAgo' | 'read'>,
    options?: { skipCreatorBell?: boolean },
  ) => {
    const entry: AppNotification = {
      ...n,
      id: `cr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timeAgo: 'Ahora',
      read: false,
    };
    setCreatorNotifications((prev) => [entry, ...prev]);
    if (!options?.skipCreatorBell) {
      enqueueNotificationForEmail(creatorEmail, n);
    }
    dispatchWebPushAlert({
      title: n.title,
      body: n.detail,
      targetAudience: 'creator',
      actorEmail: user.email || undefined,
      type: n.type,
      critical: n.type === 'report' || n.type === 'founder_app',
      notificationId: entry.id,
    });
  };

  const handleSaveBookmark = useCallback((bm: ReadingBookmark) => {
    setBookmarks((prev) => ({ ...prev, [bm.novelId]: bm }));
  }, []);

  const handleUpdatePrivateNote = useCallback((novelId: string, text: string) => {
    setPrivateNotes((prev) => ({ ...prev, [novelId]: text }));
  }, []);

  const handleRecordReadingMinutes = useCallback((minutes: number, isMidnight: boolean) => {
    const today = new Date().toISOString().slice(0, 10);
    setReadingStreak((prev) => {
      let nextNights = prev.consecutiveNights;
      if (prev.lastReadDate !== today) {
        const lastMs = Date.parse(`${prev.lastReadDate}T00:00:00Z`);
        const todayMs = Date.parse(`${today}T00:00:00Z`);
        const diffDays = Number.isFinite(lastMs) ? Math.round((todayMs - lastMs) / 86400000) : 0;
        nextNights = diffDays === 1 ? prev.consecutiveNights + 1 : 1;
      }
      const nextMidnight = prev.midnightMinutes + (isMidnight ? minutes : 0);
      const nextTotal = prev.totalReadingMinutes + minutes;
      const badgeSet = new Set(prev.unlockedBadges);
      if (nextMidnight >= 60) badgeSet.add('Búho de Medianoche');
      if (nextNights >= 7) badgeSet.add('Centinela Nocturno/a');
      if (nextNights >= 14) badgeSet.add('Llama de Obsidiana');
      return {
        consecutiveNights: nextNights,
        lastReadDate: today,
        midnightMinutes: nextMidnight,
        totalReadingMinutes: nextTotal,
        unlockedBadges: Array.from(badgeSet),
      };
    });
  }, []);

  const handleAddReview = (newReview: Omit<BookReview, 'id' | 'createdAt'>) => {
    const created: BookReview = {
      ...newReview,
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: 'Ahora',
    };
    setReviews((prev) => {
      const updatedList = [created, ...prev];
      const novelReviews = updatedList.filter((r) => r.novelId === newReview.novelId);
      if (novelReviews.length > 0) {
        const avg =
          Math.round(
            (novelReviews.reduce((acc, r) => acc + r.rating, 0) / novelReviews.length) * 10,
          ) / 10;
        setNovels((nPrev) =>
          nPrev.map((n) => (n.id === newReview.novelId ? { ...n, rating: avg } : n)),
        );
      }
      return updatedList;
    });
  };

  const handleOpenReader = (novelId: string, chapterIdx?: number) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    const found = novels.find((n) => n.id === novelId);
    if (!found) return;
    if (found.copyrightHidden && !canAccessCreatorPanel) {
      pushNotification({
        type: 'report',
        title: 'Obra en revisión por copyright',
        detail: `"${found.title}" fue ocultada preventivamente hasta que el/la Creador/a verifique la denuncia de derechos de autor.`,
      });
      return;
    }
    const savedChapterIdx = bookmarks[novelId]?.chapterIndex ?? 0;
    const resolvedIdx = Math.min(chapterIdx ?? savedChapterIdx, Math.max(0, found.chapters.length - 1));
    setReaderTarget({ novel: found, chapterIdx: resolvedIdx });
  };

  const handleOpenLibraryEntryInReader = (entry: LibraryEntry) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    if (entry.novelId) {
      handleOpenReader(entry.novelId);
      return;
    }
    if (entry.importedChapters && entry.importedChapters.length > 0) {
      const tempNovel: Novel = {
        id: entry.id,
        title: entry.title,
        authorId: 'local_file',
        authorName: entry.author,
        authorIsFounder: false,
        category: 'Misterio',
        isAdult: false,
        synopsis: entry.personalNotes,
        coverUrl: resolveSafeCoverUrl(entry.coverUrl, entry.title, entry.author),
        rating: entry.rating,
        readsCount: 1,
        publishedAt: entry.exactDate,
        chapters: entry.importedChapters,
        characters: [],
        relations: [],
      };
      const savedIdx = Math.min(
        bookmarks[entry.id]?.chapterIndex ?? 0,
        Math.max(0, entry.importedChapters.length - 1),
      );
      setReaderTarget({ novel: tempNovel, chapterIdx: savedIdx });
    }
  };

  const handleDownloadOffline = (novel: Novel) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    setDownloadedNovelIds((prev) => (prev.includes(novel.id) ? prev : [...prev, novel.id]));
    saveOfflineState(`offline_novel_${novel.id}`, novel);
    pushNotification({
      type: 'chapter',
      title: 'Descarga offline completada',
      detail: `"${novel.title}" está guardada en tu dispositivo para leer sin conexión.`,
    });
  };

  const handleAddHighlight = (hl: TextHighlight) => {
    setHighlights((prev) => [...prev, hl]);
  };

  const handleToggleChapterReaction = useCallback(
    (chapterId: string, reactionKey: ChapterReactionKey) => {
      setChapterReactions((prev) => {
        const current = prev[chapterId] ?? {
          counts: { destroyed: 0, fire: 0, shocked: 0, next_now: 0, love_hate: 0 },
        };
        const prevChoice = current.userReaction;
        const nextCounts = { ...current.counts };

        if (prevChoice === reactionKey) {
          nextCounts[reactionKey] = Math.max(0, (nextCounts[reactionKey] ?? 0) - 1);
          return {
            ...prev,
            [chapterId]: { counts: nextCounts, userReaction: undefined },
          };
        }

        if (prevChoice) {
          nextCounts[prevChoice] = Math.max(0, (nextCounts[prevChoice] ?? 0) - 1);
        }
        nextCounts[reactionKey] = (nextCounts[reactionKey] ?? 0) + 1;
        return {
          ...prev,
          [chapterId]: { counts: nextCounts, userReaction: reactionKey },
        };
      });
    },
    [],
  );

  const handleCreateReadingList = (
    input: Omit<ReadingList, 'id' | 'shareSlug' | 'likesCount' | 'createdAt'>,
  ) => {
    const baseSlug = input.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const created: ReadingList = {
      ...input,
      id: `list_${Date.now()}`,
      shareSlug: `${baseSlug || 'estanteria'}-${Math.random().toString(36).slice(2, 6)}`,
      likesCount: 1,
      likedByMe: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setReadingLists((prev) => [created, ...prev]);
  };

  const handleToggleLikeReadingList = (listId: string) => {
    setReadingLists((prev) =>
      prev.map((l) => {
        if (l.id !== listId) return l;
        const nextLiked = !l.likedByMe;
        return {
          ...l,
          likedByMe: nextLiked,
          likesCount: nextLiked ? l.likesCount + 1 : Math.max(0, l.likesCount - 1),
        };
      }),
    );
    setSharedListTarget((prev) => {
      if (!prev || prev.id !== listId) return prev;
      const nextLiked = !prev.likedByMe;
      return {
        ...prev,
        likedByMe: nextLiked,
        likesCount: nextLiked ? prev.likesCount + 1 : Math.max(0, prev.likesCount - 1),
      };
    });
  };

  const handleAddComment = (
    novelId: string,
    chapterId: string,
    paragraphIndex: number,
    text: string,
    quoteSnippet?: string,
    isSpoilerOrReread?: boolean,
  ) => {
    const newComment = {
      id: `com_${Date.now()}`,
      paragraphIndex,
      authorName: user.name,
      text,
      quoteSnippet,
      isSpoilerOrReread,
      createdAt: 'Ahora',
    };
    setNovels((prev) =>
      prev.map((n) => {
        if (n.id !== novelId) return n;
        const updated: Novel = {
          ...n,
          chapters: n.chapters.map((c) =>
            c.id === chapterId ? { ...c, comments: [...c.comments, newComment] } : c,
          ),
        };
        if (readerTarget?.novel.id === novelId) {
          setReaderTarget({ ...readerTarget, novel: updated });
        }
        return updated;
      }),
    );
  };

  const handleVotePoll = (novelId: string, chapterId: string, optionId: string) => {
    setNovels((prev) =>
      prev.map((n) => {
        if (n.id !== novelId) return n;
        const updated: Novel = {
          ...n,
          chapters: n.chapters.map((c) => {
            if (c.id !== chapterId || !c.poll) return c;
            if (c.poll.userVotedOptionId) return c;
            return {
              ...c,
              poll: {
                ...c.poll,
                userVotedOptionId: optionId,
                options: c.poll.options.map((o) =>
                  o.id === optionId ? { ...o, votes: o.votes + 1 } : o,
                ),
              },
            };
          }),
        };
        if (readerTarget?.novel.id === novelId) {
          setReaderTarget({ ...readerTarget, novel: updated });
        }
        return updated;
      }),
    );
  };

  const handleAddCharacter = (
    novelId: string,
    char: CharacterProfile,
    relation?: CharacterRelation,
  ) => {
    setNovels((prev) =>
      prev.map((n) => {
        if (n.id !== novelId) return n;
        return {
          ...n,
          characters: [...n.characters, char],
          relations: relation ? [...n.relations, relation] : n.relations,
        };
      }),
    );
  };

  const handleAddRelation = (novelId: string, rel: CharacterRelation) => {
    setNovels((prev) =>
      prev.map((n) =>
        n.id === novelId ? { ...n, relations: [...n.relations, rel] } : n,
      ),
    );
  };

  const handleUpdateCharacterPortraits = (
    novelId: string,
    characterId: string,
    frontalUrl?: string,
    profileUrl?: string,
  ) => {
    setNovels((prev) =>
      prev.map((n) => {
        if (n.id !== novelId) return n;
        return {
          ...n,
          characters: n.characters.map((c) =>
            c.id === characterId
              ? {
                  ...c,
                  portraitUrl: frontalUrl ?? c.portraitUrl,
                  profilePortraitUrl: profileUrl ?? c.profilePortraitUrl,
                }
              : c,
          ),
        };
      }),
    );
  };

  const handlePublishChapter = (
    novelTitle: string,
    chapterTitle: string,
    content: string,
    category: Exclude<NovelCategory, 'Todas'>,
    extras?: {
      soundtrack?: string;
      sceneDivider?: SceneDividerStyle;
      tropes?: string[];
      triggerWarnings?: string[];
      coAuthorName?: string;
      coAuthorEmail?: string;
    },
  ) => {
    const paragraphs = content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

    setNovels((prev) => {
      const existing = prev.find((n) => n.title.toLowerCase() === novelTitle.toLowerCase());
      if (existing) {
        const nextNum = existing.chapters.length + 1;
        return prev.map((n) =>
          n.id === existing.id
            ? {
                ...n,
                tropes: extras?.tropes && extras.tropes.length > 0 ? extras.tropes : n.tropes,
                triggerWarnings:
                  extras?.triggerWarnings && extras.triggerWarnings.length > 0
                    ? extras.triggerWarnings
                    : n.triggerWarnings,
                sceneDivider: extras?.sceneDivider ?? n.sceneDivider,
                coAuthorName: extras?.coAuthorName ?? n.coAuthorName,
                coAuthorEmail: extras?.coAuthorEmail ?? n.coAuthorEmail,
                chapters: [
                  ...n.chapters,
                  {
                    id: `ch_${Date.now()}`,
                    number: nextNum,
                    title: chapterTitle,
                    paragraphs: paragraphs.length > 0 ? paragraphs : [content],
                    publishedAt: new Date().toISOString().slice(0, 10),
                    wordCount,
                    reads: 1,
                    soundtrack: extras?.soundtrack,
                    sceneDivider: extras?.sceneDivider,
                    comments: [],
                  },
                ],
              }
            : n,
        );
      }
      const createdNovel: Novel = {
        id: `novel_${Date.now()}`,
        title: novelTitle,
        authorId: user.id,
        authorName: user.name,
        authorIsFounder: user.isFounder,
        coAuthorName: extras?.coAuthorName,
        coAuthorEmail: extras?.coAuthorEmail,
        category,
        isAdult: category === '+18' || category === 'Dark Romance',
        tropes: extras?.tropes ?? writingProject.tropes,
        triggerWarnings: extras?.triggerWarnings ?? writingProject.triggerWarnings,
        sceneDivider: extras?.sceneDivider ?? writingProject.sceneDivider ?? 'luna',
        synopsis: paragraphs[0]?.slice(0, 220) || 'Nueva obra estrenada en Noctabooks.',
        coverUrl: getUnsplashBookCoverUrl(novelTitle, category),
        rating: 5.0,
        readsCount: 1,
        publishedAt: new Date().toISOString().slice(0, 10),
        chapters: [
          {
            id: `ch_${Date.now()}`,
            number: 1,
            title: chapterTitle,
            paragraphs: paragraphs.length > 0 ? paragraphs : [content],
            publishedAt: new Date().toISOString().slice(0, 10),
            wordCount,
            reads: 1,
            soundtrack: extras?.soundtrack,
            sceneDivider: extras?.sceneDivider ?? writingProject.sceneDivider,
            comments: [],
          },
        ],
        characters: [],
        relations: [],
        glossary: writingProject.glossary.map((g) => ({
          id: g.id,
          term: g.term,
          category: g.category,
          definition: g.description,
        })),
      };
      return [createdNovel, ...prev];
    });

    pushNotification({
      type: 'chapter',
      title: `Capítulo publicado: ${chapterTitle}`,
      detail: `Publicaste "${chapterTitle}" en "${novelTitle}" (${category}).`,
    });

    if (
      extras?.coAuthorEmail &&
      extras.coAuthorEmail.trim().toLowerCase() !== user.email.trim().toLowerCase()
    ) {
      const coTitle = `Nuevo capítulo en coautoría: ${chapterTitle}`;
      const coDetail = `${user.name} publicó "${chapterTitle}" en "${novelTitle}" (${category}).`;
      enqueueNotificationForEmail(extras.coAuthorEmail, {
        type: 'chapter',
        title: coTitle,
        detail: coDetail,
      });
      dispatchWebPushAlert({
        title: coTitle,
        body: coDetail,
        targetAudience: 'user',
        targetEmail: extras.coAuthorEmail,
        type: 'chapter',
        critical: false,
      });
    }

    if (isPrimaryCreator) {
      dispatchWebPushAlert({
        title: `Nuevo capítulo en ${novelTitle}`,
        body: `${user.name} publicó "${chapterTitle}" en Noctabooks.`,
        targetAudience: 'all',
        actorEmail: user.email,
        authToken: creatorToken,
        type: 'chapter',
      });
    }

    pushCreatorAlert(
      {
        type: 'chapter',
        title: 'Nueva obra o capítulo publicado',
        detail: `${user.name}${extras?.coAuthorName ? ` & ${extras.coAuthorName}` : ''} publicó "${chapterTitle}" en "${novelTitle}" (${category}).`,
      },
      { skipCreatorBell: isPrimaryCreator },
    );
  };

  const handleAccountSuspended = (law: string, reason: string) => {
    markSuspendedLocal(user.email, reason, law);
    setSuspendedInfo({ law, reason });
    pushCreatorAlert({
      type: 'report',
      title: 'Suspensión automática por Moderación IA',
      detail: `Cuenta de ${user.name} bloqueada por incumplir ${law}.`,
    });
  };

  const handleReportSubmitted = (
    targetType: 'chapter' | 'profile',
    targetId: string,
    title: string,
    reason: string,
  ) => {
    const newRep: ModerationReport = {
      id: `rep_${Date.now()}`,
      targetType,
      targetId,
      targetTitle: title,
      reporterEmail: user.email,
      reason,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'Pendiente',
    };
    setReports((prev) => [newRep, ...prev]);

    const lowerReason = reason.toLowerCase();
    const isCopyrightInfringement =
      lowerReason.includes('copyright') ||
      lowerReason.includes('pirateada') ||
      lowerReason.includes('plagio') ||
      lowerReason.includes('copiada');

    if (isCopyrightInfringement) {
      setNovels((prev) =>
        prev.map((n) => {
          const matchesNovel =
            n.id === targetId || n.chapters.some((c) => c.id === targetId);
          return matchesNovel
            ? {
                ...n,
                copyrightHidden: true,
                copyrightReportReason: reason,
              }
            : n;
        }),
      );
    }

    // Identify target author account so she receives the real report notification in her bell
    let targetAuthorEmail: string | null = null;
    if (targetType === 'chapter') {
      const targetNovel = novels.find(
        (n) => n.id === targetId || n.chapters.some((c) => c.id === targetId),
      );
      if (targetNovel) {
        const matchedAuthor = usersDirectory.find(
          (u) =>
            u.id === targetNovel.authorId ||
            u.name.toLowerCase() === targetNovel.authorName.toLowerCase(),
        );
        if (matchedAuthor?.email) {
          targetAuthorEmail = matchedAuthor.email.toLowerCase();
        }
      }
    } else {
      const cleanProfileName = title.replace(/^Perfil de\s+/i, '').trim().toLowerCase();
      const matchedProfileUser = usersDirectory.find(
        (u) => u.id === targetId || u.name.toLowerCase() === cleanProfileName,
      );
      if (matchedProfileUser?.email) {
        targetAuthorEmail = matchedProfileUser.email.toLowerCase();
      }
    }

    if (targetAuthorEmail) {
      const notifTitle = isCopyrightInfringement
        ? 'Denuncia de copyright recibida'
        : 'Denuncia recibida sobre tu contenido';
      const notifDetail = `Se registró una denuncia sobre "${title}": ${reason}`;
      enqueueNotificationForEmail(targetAuthorEmail, {
        type: 'report',
        title: notifTitle,
        detail: notifDetail,
      });
      dispatchWebPushAlert({
        title: notifTitle,
        body: notifDetail,
        targetAudience: 'user',
        targetEmail: targetAuthorEmail,
        type: 'report',
        critical: true,
      });
    }

    const skipCreatorBell = targetAuthorEmail === creatorEmail.toLowerCase();
    pushCreatorAlert(
      {
        type: 'report',
        title: isCopyrightInfringement
          ? 'Denuncia de copyright · Obra ocultada preventivamente'
          : 'Nueva denuncia recibida',
        detail: `Reporte sobre "${title}" por ${user.name}: ${reason}`,
      },
      { skipCreatorBell },
    );

    if (
      isCopyrightInfringement &&
      user.email.toLowerCase() !== targetAuthorEmail &&
      !isPrimaryCreator
    ) {
      pushNotification({
        type: 'report',
        title: 'Obra ocultada preventivamente por copyright',
        detail: `"${title}" quedó oculta del catálogo público hasta que el/la Creador/a revise la denuncia.`,
      });
    }
  };

  const handleGenerateFounderCode = (): FounderCode => {
    const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
    const created: FounderCode = {
      id: `fc_${Date.now()}`,
      code: `NOCTA-FUND-${randomPart}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setFounderCodes((prev) => [created, ...prev]);
    return created;
  };

  const handleRedeemFounderCode = (rawCode: string): { ok: boolean; message: string } => {
    const normalized = rawCode.trim().toUpperCase();
    const match = founderCodes.find((fc) => fc.code === normalized);
    if (!match) {
      return { ok: false, message: 'Código no válido. Verificá los caracteres enviados por el/la Creador/a.' };
    }
    if (match.redeemedByEmail) {
      return { ok: false, message: `Este código ya fue canjeado por ${match.redeemedByName}.` };
    }
    const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setFounderCodes((prev) =>
      prev.map((fc) =>
        fc.id === match.id
          ? { ...fc, redeemedByName: user.name, redeemedByEmail: user.email, redeemedAt: nowLabel }
          : fc,
      ),
    );
    const updatedUser: UserAccount = { ...user, isFounder: true };
    setUser(updatedUser);
    setUsersDirectory((prev) =>
      prev.map((u) =>
        u.email.toLowerCase() === user.email.toLowerCase() ? { ...u, isFounder: true } : u,
      ),
    );
    setFounders((prev) => {
      if (prev.some((f) => f.name.toLowerCase() === user.name.toLowerCase())) return prev;
      return [
        {
          id: `auth_${user.id}`,
          name: user.name,
          specialty: 'Autor/a Fundador/a Noctabooks',
          bio: user.bio || 'Escritor/a verificado/a con insignia dorada de Noctabooks.',
          followers: 1,
          novelsCount: novels.filter((n) => n.authorName === user.name).length,
          isFollowing: false,
        },
        ...prev,
      ];
    });
    pushCreatorAlert({
      type: 'founder_app',
      title: 'Código de Autor/a Fundador/a canjeado',
      detail: `${user.name} activó la insignia dorada con el código ${normalized} y ya figura en Inicio.`,
    });
    return {
      ok: true,
      message: '¡Insignia de Autor/a Fundador/a activada! Ya aparecés en la sección destacada de Inicio.',
    };
  };

  const handleConfigureCreatorAccess = async (newEmail: string, newName?: string) => {
    if (!isPrimaryCreator || !creatorToken) return;
    const cleanEmail = newEmail.trim().toLowerCase();
    setCreatorEmail(cleanEmail);
    try {
      await fetch('/api/platform/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${creatorToken}`,
        },
        body: JSON.stringify({
          creatorEmail: cleanEmail,
          publicRegistrationEnabled: platformConfig.publicRegistrationEnabled,
          maintenanceMessage: platformConfig.maintenanceMessage,
          lawsText: platformConfig.lawsText,
        }),
      });
    } catch {
      // Offline state preserved
    }
    const existingMatch = usersDirectory.find(
      (u) => u.email.toLowerCase() === cleanEmail,
    );
    const resolvedId =
      existingMatch?.id ??
      (usersDirectory.some((u) => u.id === user.id && u.email.toLowerCase() !== cleanEmail)
        ? `usr_creator_${Date.now()}`
        : user.id);

    const updatedUser: UserAccount = {
      ...user,
      id: resolvedId,
      email: cleanEmail,
      name: newName?.trim() || existingMatch?.name || user.name,
      isCreator: true,
      isFounder: true,
      hasAdminDelegation: true,
      hasPlus: true,
      role: 'Creador/a de Noctabooks',
    };
    setUser(updatedUser);
    setUsersDirectory((prev) => {
      const exists = prev.some((u) => u.email.toLowerCase() === cleanEmail);
      if (exists) {
        return prev.map((u) =>
          u.email.toLowerCase() === cleanEmail || PRIMARY_CREATOR_EMAILS.has(u.email.toLowerCase())
            ? {
                ...u,
                name: u.email.toLowerCase() === cleanEmail ? updatedUser.name : u.name,
                isCreator: true,
                isFounder: true,
                hasAdminDelegation: true,
                hasPlus: true,
              }
            : { ...u, isCreator: false },
        );
      }
      return [
        updatedUser,
        ...prev.map((u) =>
          PRIMARY_CREATOR_EMAILS.has(u.email.toLowerCase()) ? u : { ...u, isCreator: false },
        ),
      ];
    });
  };

  const handleToggleUserDelegation = async (userId: string) => {
    if (!isPrimaryCreator || !creatorToken) return;
    let targetAccount: UserAccount | undefined;
    let nextGrant = false;
    setUsersDirectory((prev) =>
      prev.map((u) => {
        if (u.id !== userId || u.isCreator) return u;
        nextGrant = !u.hasAdminDelegation;
        targetAccount = { ...u, hasAdminDelegation: nextGrant };
        return targetAccount;
      }),
    );
    if (targetAccount) {
      try {
        await fetch('/api/platform/delegate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${creatorToken}`,
          },
          body: JSON.stringify({
            targetEmail: targetAccount.email,
            grant: nextGrant,
          }),
        });
      } catch {
        // Offline state preserved
      }
      pushCreatorAlert({
        type: 'report',
        title: nextGrant ? 'Permiso de moderación otorgado' : 'Permiso de moderación revocado',
        detail: `${targetAccount.name} ${nextGrant ? 'recibió permiso explícito de moderación del/de la Creador/a.' : 'ya no tiene acceso de moderación.'}`,
      });
    }
  };

  const handleRestoreCopyrightNovel = (novelId: string) => {
    if (!canAccessCreatorPanel) return;
    const targetNovel = novels.find((n) => n.id === novelId);
    setNovels((prev) =>
      prev.map((n) =>
        n.id === novelId
          ? { ...n, copyrightHidden: false, copyrightReportReason: undefined }
          : n,
      ),
    );
    setReports((prev) =>
      prev.map((r) =>
        r.targetId === novelId || targetNovel?.chapters.some((c) => c.id === r.targetId)
          ? { ...r, status: 'Resuelta', actionNote: 'Obra verificada y restaurada por el/la Creador/a.' }
          : r,
      ),
    );
  };

  const handleSendGlobalPush = async (title: string, body: string) => {
    if (!isPrimaryCreator || !creatorToken) {
      return { ok: false, error: 'Solo el/la Creador/a principal puede emitir avisos globales.' };
    }
    const result = await dispatchWebPushAlert({
      title,
      body,
      targetAudience: 'all',
      actorEmail: creatorEmail,
      authToken: creatorToken,
      type: 'chapter',
      critical: true,
    });
    if (result.ok) {
      const allEmails = new Set<string>([
        creatorEmail.toLowerCase(),
        ...usersDirectory.map((u) => u.email.trim().toLowerCase()).filter(Boolean),
      ]);
      allEmails.forEach((em) => {
        enqueueNotificationForEmail(em, {
          type: 'chapter',
          title,
          detail: body,
        });
      });
    }
    return result;
  };

  const handleReportQuickAction = (reportId: string, action: ReportQuickAction) => {
    const target = reports.find((r) => r.id === reportId);
    if (!target) return;

    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

    if (action === 'advertencia') {
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: 'Advertida',
                actionNote: `Advertencia interna enviada (${timestamp}).`,
              }
            : r,
        ),
      );
      const targetOwnerEmail = (() => {
        if (target.targetType === 'chapter') {
          const ownerNovel = novels.find(
            (n) => n.id === target.targetId || n.chapters.some((c) => c.id === target.targetId),
          );
          if (!ownerNovel) return null;
          return (
            usersDirectory.find(
              (u) =>
                u.id === ownerNovel.authorId ||
                u.name.toLowerCase() === ownerNovel.authorName.toLowerCase(),
            )?.email ?? null
          );
        }
        const cleanName = target.targetTitle.replace(/^Perfil de\s+/i, '').trim().toLowerCase();
        return (
          usersDirectory.find(
            (u) => u.id === target.targetId || u.name.toLowerCase() === cleanName,
          )?.email ?? null
        );
      })();
      if (targetOwnerEmail) {
        const warnTitle = 'Advertencia recibida por denuncia';
        const warnDetail = `La moderación emitió una advertencia sobre "${target.targetTitle}": ${target.reason}`;
        enqueueNotificationForEmail(targetOwnerEmail, {
          type: 'report',
          title: warnTitle,
          detail: warnDetail,
        });
        dispatchWebPushAlert({
          title: warnTitle,
          body: warnDetail,
          targetAudience: 'user',
          targetEmail: targetOwnerEmail,
          type: 'report',
          critical: true,
        });
      }
      pushCreatorAlert({
        type: 'report',
        title: 'Advertencia interna aplicada',
        detail: `Se emitió un aviso interno por "${target.targetTitle}".`,
      });
      return;
    }

    if (action === 'eliminar_contenido') {
      if (target.targetType === 'chapter') {
        setNovels((prev) =>
          prev
            .map((n) => {
              const hasChapter = n.chapters.some((c) => c.id === target.targetId);
              if (!hasChapter) return n;
              return {
                ...n,
                chapters: n.chapters.filter((c) => c.id !== target.targetId),
              };
            })
            .filter((n) => n.chapters.length > 0),
        );
      } else {
        // Profile content removal: remove works associated with the reported profile
        const cleanName = target.targetTitle.replace(/^Perfil de\s+/i, '').trim().toLowerCase();
        setNovels((prev) =>
          prev.filter(
            (n) =>
              n.authorId !== target.targetId &&
              n.authorName.toLowerCase() !== cleanName,
          ),
        );
      }

      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: 'Contenido eliminado',
                actionNote: `Contenido retirado por Moderación (${timestamp}).`,
              }
            : r,
        ),
      );
      pushCreatorAlert({
        type: 'report',
        title: 'Contenido eliminado',
        detail: `Se retiró "${target.targetTitle}" tras revisión de denuncia.`,
      });
      return;
    }

    if (action === 'suspender_usuario') {
      const cleanName = target.targetTitle.replace(/^Perfil de\s+/i, '').trim().toLowerCase();
      let matchedAuthorName = cleanName;
      if (target.targetType === 'chapter') {
        const ownerNovel = novels.find((n) => n.chapters.some((c) => c.id === target.targetId));
        if (ownerNovel) {
          matchedAuthorName = ownerNovel.authorName.toLowerCase();
        }
      }

      setUsersDirectory((prev) =>
        prev.map((u) => {
          if (u.isCreator) return u;
          const matchesId = u.id === target.targetId;
          const matchesName = u.name.toLowerCase() === matchedAuthorName;
          if (matchesId || matchesName) {
            markSuspendedLocal(u.email, `Suspensión desde Gestión de Denuncias: ${target.reason}`, 'Moderación de Creador/a');
            if (u.email.toLowerCase() === user.email.toLowerCase()) {
              setSuspendedInfo({
                law: 'Moderación de Creador/a',
                reason: `Cuenta suspendida por reporte: ${target.reason}`,
              });
            }
            return { ...u, suspended: true };
          }
          return u;
        }),
      );

      setFounders((prev) =>
        prev.filter((f) => f.id !== target.targetId && f.name.toLowerCase() !== matchedAuthorName),
      );

      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: 'Usuario suspendido',
                actionNote: `Usuario/a suspendido/a permanentemente (${timestamp}).`,
              }
            : r,
        ),
      );
      pushCreatorAlert({
        type: 'report',
        title: 'Usuario/a suspendido/a',
        detail: `Cuenta asociada a "${target.targetTitle}" suspendida por el/la Creador/a.`,
      });
      return;
    }

    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'Resuelta' } : r)),
    );
  };

  const handleUpdatePlatformConfig = useCallback(
    async (next: PlatformConfig, options?: { silent?: boolean }) => {
      if (!isPrimaryCreator || !creatorToken) return;
      setPlatformConfig(next);
      try {
        await fetch('/api/platform/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${creatorToken}`,
          },
          body: JSON.stringify({
            creatorEmail,
            publicRegistrationEnabled: next.publicRegistrationEnabled,
            maintenanceMessage: next.maintenanceMessage,
            lawsText: next.lawsText,
          }),
        });
      } catch {
        // Offline IndexedDB state remains persisted
      }
      if (!options?.silent) {
        pushCreatorAlert({
          type: 'report',
          title: 'Configuración de plataforma actualizada',
          detail: next.publicRegistrationEnabled
            ? 'Registro público activo y Leyes de Noctabooks actualizadas.'
            : 'Modo Mantenimiento activado: registro público pausado.',
        });
      }
    },
    [creatorEmail, creatorToken, isPrimaryCreator],
  );

  const handleClearTestData = useCallback(() => {
    if (!isPrimaryCreator) return;
    setNovels([]);
    setFounders([]);
    setAwards([]);
    setLibrary([]);
    setLiveRooms([]);
    setSchedule([]);
    setReports([]);
    setReviews([]);
    setFanClubPosts([]);
    setHighlights([]);
    setBookmarks({});
    setPrivateNotes({});
    setDownloadedNovelIds([]);
    setReadingProgress({});
    setReadingLists([]);
    setChapterReactions({});
    setFounderCodes([]);
    setCreatorNotifications([]);
    setUserNotificationsMap({});
    setReadingStreak(INITIAL_READING_STREAK);
    setWritingProject(INITIAL_WRITING_PROJECT);
    setUsersDirectory((prev) => {
      const creatorEntry = prev.find(
        (u) =>
          u.email.toLowerCase() === user.email.toLowerCase() ||
          isCreatorEmailMatch(u.email, creatorEmail),
      );
      const baseCreator: UserAccount = creatorEntry
        ? {
            ...creatorEntry,
            isCreator: true,
            isFounder: true,
            hasAdminDelegation: true,
            hasPlus: true,
            referredEmails: [],
          }
        : {
            ...user,
            isCreator: true,
            isFounder: true,
            hasAdminDelegation: true,
            hasPlus: true,
            referredEmails: [],
          };
      return [baseCreator];
    });
    setUser((prev) => ({ ...prev, referredEmails: [] }));
    saveOfflineState('launch_cleanup_v1', true);
  }, [creatorEmail, isPrimaryCreator, user]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const studioNovel = studioNovelId ? novels.find((n) => n.id === studioNovelId) ?? null : null;

  const themeAccentBg =
    user.themePreference === 'burdeos'
      ? 'bg-[#12090C]'
      : user.themePreference === 'pergamino'
        ? 'bg-[#100D0B]'
        : 'bg-[#0B090A]';

  // Fullscreen Reader Mode (solo usuarias autenticadas +18)
  if (readerTarget && isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0B090A] text-[#F5EFE6]">
        <OfflineIndicator />
        <ReaderView
          novel={readerTarget.novel}
          initialChapterIndex={readerTarget.chapterIdx}
          highlights={highlights}
          chapterReactions={chapterReactions}
          isOfflineDownloaded={downloadedNovelIds.includes(readerTarget.novel.id)}
          readerName={user.name}
          isPlusUser={Boolean(user.hasPlus)}
          plusWaitlistJoined={user.plusWaitlistJoined}
          savedBookmark={bookmarks[readerTarget.novel.id]}
          privateNote={privateNotes[readerTarget.novel.id] ?? ''}
          readingStreak={readingStreak}
          reviewsCount={reviews.filter((r) => r.novelId === readerTarget.novel.id).length}
          onBack={() => setReaderTarget(null)}
          onJoinPlusWaitlist={() => {
            setUser((prev) => ({ ...prev, plusWaitlistJoined: true }));
            setUsersDirectory((prev) =>
              prev.map((u) =>
                u.email.toLowerCase() === user.email.toLowerCase()
                  ? { ...u, plusWaitlistJoined: true }
                  : u,
              ),
            );
          }}
          onGoToReferrals={() => {
            setReaderTarget(null);
            setActiveNav('perfil');
            setTimeout(() => {
              document.getElementById('referidos-plus')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 120);
          }}
          onChapterProgress={(nId, chNum) =>
            setReadingProgress((prev) => ({
              ...prev,
              [nId]: Math.max(prev[nId] ?? 1, chNum),
            }))
          }
          onSaveBookmark={handleSaveBookmark}
          onUpdatePrivateNote={handleUpdatePrivateNote}
          onRecordReadingMinutes={handleRecordReadingMinutes}
          onOpenReviews={(novel) => setReviewsTargetNovel(novel)}
          onToggleChapterReaction={handleToggleChapterReaction}
          onDownloadOffline={handleDownloadOffline}
          onAddHighlight={handleAddHighlight}
          onAddComment={handleAddComment}
          onVotePoll={handleVotePoll}
          onOpenCharacterStudio={(nId) => setStudioNovelId(nId)}
          onReportChapter={(cId, cTitle) =>
            setReportTarget({ type: 'chapter', id: cId, title: cTitle })
          }
        />

        {studioNovel && (
          <CharacterStudioModal
            novel={studioNovel}
            currentReadingChapter={readingProgress[studioNovel.id] ?? 1}
            onClose={() => setStudioNovelId(null)}
            onAddCharacter={handleAddCharacter}
            onAddRelation={handleAddRelation}
            onUpdateCharacterPortraits={handleUpdateCharacterPortraits}
          />
        )}

        {reviewsTargetNovel && (
          <BookReviewsModal
            novel={reviewsTargetNovel}
            reviews={reviews}
            readerName={user.name}
            onClose={() => setReviewsTargetNovel(null)}
            onAddReview={handleAddReview}
          />
        )}

        {reportTarget && (
          <ReportModal
            targetType={reportTarget.type}
            targetId={reportTarget.id}
            targetTitle={reportTarget.title}
            reporterEmail={user.email}
            onClose={() => setReportTarget(null)}
            onSubmitted={(title, reason) =>
              handleReportSubmitted(reportTarget.type, reportTarget.id, title, reason)
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${themeAccentBg} text-[#F5EFE6] pb-24 transition-colors`}>
      <OfflineIndicator />

      {/* Minimalist Top Bar (3 zones) */}
      <header className="sticky top-0 z-30 border-b border-[#3B161E] bg-[#0B090A]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-14 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Brand Wordmark */}
          <button
            onClick={() => setActiveNav('inicio')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/50 bg-[#5C1624]">
              <Moon className="w-4 h-4 text-[#D4AF37]" />
            </span>
            <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F5EFE6]">
              Noctabooks
            </span>
          </button>

          {/* Zone 2: Quiet Editorial Context */}
          <div className="hidden lg:flex items-center gap-6 text-xs text-[#C9BFAF]">
            <span>Literatura Nocturna</span>
            <span aria-hidden="true">·</span>
            <span>
              {!isAuthenticated
                ? 'Modo Visitante · Iniciá sesión para leer y escribir'
                : isPrimaryCreator
                  ? 'Creador/a de Noctabooks'
                  : 'Lector/a y Escritor/a +18'}
            </span>
          </div>

          {/* Zone 3: Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
            <PWAInstallButton />

            {canAccessCreatorPanel && (
              <button
                type="button"
                onClick={() => setShowCreatorPanel(true)}
                className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37] bg-[#5C1624] px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#701B2D] whitespace-nowrap min-h-[38px] shadow-[0_0_12px_rgba(212,175,55,0.2)]"
                title="Abrir Panel Exclusivo de Creador/a para editar la app"
              >
                <Crown className="w-4 h-4 shrink-0 fill-[#D4AF37]/25" />
                <span>Panel de Creador/a</span>
              </button>
            )}

            <button
              onClick={() => setShowAuthModal(true)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs whitespace-nowrap min-h-[40px] ${
                isAuthenticated
                  ? 'border border-[#3B161E] bg-[#140F11] font-medium text-[#C9BFAF] hover:border-[#D4AF37] hover:text-[#F5EFE6]'
                  : 'bg-[#D4AF37] font-semibold text-[#0B090A] hover:bg-[#E0BE4C]'
              }`}
              title="Registro obligatorio (+18) y Leyes de Noctabooks"
            >
              <ShieldCheck className={`w-4 h-4 ${isAuthenticated ? 'text-[#D4AF37]' : 'text-[#0B090A]'}`} />
              <span className="hidden sm:inline">
                {isAuthenticated ? 'Cuenta / Leyes' : 'Iniciar sesión / Crear cuenta'}
              </span>
            </button>

            <button
              onClick={() => setShowNotifications(true)}
              className="relative p-2.5 rounded-lg border border-[#3B161E] bg-[#140F11] text-[#D4AF37] hover:border-[#D4AF37] min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label="Centro de notificaciones"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-[#0B090A] font-mono-tabular">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {activeNav === 'inicio' && (
          <ExploreView
            novels={novels}
            founders={founders}
            awards={awards}
            downloadedNovelIds={downloadedNovelIds}
            reviews={reviews}
            readingStreak={readingStreak}
            bookmarks={bookmarks}
            readingLists={readingLists}
            isAuthenticated={isAuthenticated}
            canAccessCreatorPanel={canAccessCreatorPanel}
            onOpenCreatorPanel={() => setShowCreatorPanel(true)}
            onRequireAuth={() => setShowAuthModal(true)}
            onOpenReader={(novelId) => handleOpenReader(novelId)}
            onOpenReviews={(novel) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              setReviewsTargetNovel(novel);
            }}
            onOpenSharedList={(list) => setSharedListTarget(list)}
            onToggleLikeReadingList={(listId) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              handleToggleLikeReadingList(listId);
            }}
            onOpenCharacterStudio={(nId) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              setStudioNovelId(nId);
            }}
            onDownloadOffline={handleDownloadOffline}
            onToggleFollowFounder={(fId) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              setFounders((prev) =>
                prev.map((f) =>
                  f.id === fId
                    ? {
                        ...f,
                        isFollowing: !f.isFollowing,
                        followers: f.isFollowing ? f.followers - 1 : f.followers + 1,
                      }
                    : f,
                ),
              );
            }}
            onVoteAward={(catId, nomId) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              setAwards((prev) =>
                prev.map((cat) => {
                  if (cat.id !== catId || cat.votedNomineeId === nomId) return cat;
                  return {
                    ...cat,
                    votedNomineeId: nomId,
                    nominees: cat.nominees.map((nom) => {
                      if (nom.id === nomId) return { ...nom, votes: nom.votes + 1 };
                      if (nom.id === cat.votedNomineeId) return { ...nom, votes: nom.votes - 1 };
                      return nom;
                    }),
                  };
                }),
              );
            }}
            onReportProfile={(aId, aName) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              setReportTarget({ type: 'profile', id: aId, title: `Perfil de ${aName}` });
            }}
            onReportNovel={(nId, nTitle) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              setReportTarget({ type: 'chapter', id: nId, title: nTitle });
            }}
            onApplyFounder={(pitch, sampleTitle) => {
              if (!isAuthenticated) {
                setShowAuthModal(true);
                return;
              }
              pushCreatorAlert({
                type: 'founder_app',
                title: 'Nueva postulación a Fundador/a',
                detail: `${user.name} se postuló con "${sampleTitle}": ${pitch.slice(0, 100)}`,
              });
            }}
            onGoToWrite={() => setActiveNav('escribir')}
          />
        )}

        {activeNav !== 'inicio' && !isAuthenticated && (
          <section className="max-w-xl mx-auto my-10 rounded-2xl border border-[#D4AF37]/45 bg-[#140F11] p-7 sm:p-8 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl border border-[#D4AF37]/50 bg-[#5C1624] flex items-center justify-center">
              <Lock className="w-6 h-6 text-[#D4AF37]" />
            </div>
            <p className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">
              Acceso Exclusivo · Verificación +18 y Derechos de Autor
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#F5EFE6]">
              Iniciá sesión o creá tu cuenta gratis
            </h2>
            <p className="text-xs leading-relaxed text-[#C9BFAF]">
              Para acceder a Mi Biblioteca privada, entrar a Escribir, participar en Salas En Vivo o leer capítulos completos debés verificar ser mayor de 18 años y aceptar las Leyes y Derechos de Autor de Noctabooks.
            </p>
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="rounded-xl bg-[#D4AF37] px-6 py-3 text-xs font-semibold text-[#0B090A] hover:bg-[#E0BE4C]"
            >
              Iniciá sesión o creá tu cuenta gratis para continuar
            </button>
          </section>
        )}

        {activeNav === 'biblioteca' && isAuthenticated && (
          <LibraryView
            entries={library}
            novels={novels}
            readingLists={readingLists}
            currentUserName={user.name}
            onAddEntry={(entry) => setLibrary((prev) => [entry, ...prev])}
            onUpdateEntry={(updated) =>
              setLibrary((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
            }
            onDeleteEntry={(id) =>
              setLibrary((prev) => prev.filter((e) => e.id !== id))
            }
            onOpenEntryInReader={handleOpenLibraryEntryInReader}
            onCreateReadingList={handleCreateReadingList}
            onDeleteReadingList={(listId) =>
              setReadingLists((prev) => prev.filter((l) => l.id !== listId))
            }
            onToggleListPublic={(listId) =>
              setReadingLists((prev) =>
                prev.map((l) => (l.id === listId ? { ...l, isPublic: !l.isPublic } : l)),
              )
            }
            onOpenSharedList={(list) => setSharedListTarget(list)}
            onToggleLikeReadingList={handleToggleLikeReadingList}
          />
        )}

        {activeNav === 'escribir' && isAuthenticated && (
          <WriteView
            project={writingProject}
            authorName={user.name}
            authorEmail={user.email}
            onUpdateProject={setWritingProject}
            onPublishChapter={handlePublishChapter}
            onScheduleRelease={(rel) => {
              setSchedule((prev) => [rel, ...prev]);
              pushNotification({
                type: 'chapter',
                title: 'Estreno programado',
                detail: `${rel.chapterTitle} se estrenará el ${rel.scheduledFor}.`,
              });
            }}
            onAccountSuspended={handleAccountSuspended}
          />
        )}

        {activeNav === 'envivo' && isAuthenticated && (
          <LiveView
            rooms={liveRooms}
            initialMessages={INITIAL_LIVE_MESSAGES}
            userName={user.name}
            onCreateRoom={(room) => setLiveRooms((prev) => [room, ...prev])}
          />
        )}

        {activeNav === 'perfil' && isAuthenticated && (
          <ProfileView
            user={user}
            canAccessCreatorPanel={canAccessCreatorPanel}
            publishedNovels={novels}
            schedule={schedule}
            fanClubPosts={fanClubPosts}
            readingStreak={readingStreak}
            onUpdateUser={setUser}
            onOpenReader={(nId) => handleOpenReader(nId)}
            onOpenCharacterStudio={(nId) => setStudioNovelId(nId)}
            onAddFanClubPost={(post) => setFanClubPosts((prev) => [post, ...prev])}
            onVoteFanClubPoll={(postId, optionId) => {
              setFanClubPosts((prev) =>
                prev.map((p) => {
                  if (p.id !== postId || !p.pollOptions || p.votedOptionId) return p;
                  return {
                    ...p,
                    votedOptionId: optionId,
                    pollOptions: p.pollOptions.map((o) =>
                      o.id === optionId ? { ...o, votes: o.votes + 1 } : o,
                    ),
                  };
                }),
              );
            }}
            onOpenCreatorPanel={() => setShowCreatorPanel(true)}
            onRedeemFounderCode={handleRedeemFounderCode}
            onLogout={handleLogout}
          />
        )}

        {/* Official Legal & Copyright Footer */}
        <footer className="mt-12 pt-6 pb-4 border-t border-[#3B161E]/80 text-center space-y-1.5">
          <p className="text-[11px] leading-relaxed text-[#A89A8E] max-w-3xl mx-auto">
            © 2026 Noctabooks. Todos los derechos reservados sobre el diseño, marca y estructura de la plataforma. Cada obra publicada pertenece exclusivamente a su autor/a registrado/a.
          </p>
        </footer>
      </main>

      {/* Fixed 5-Section Bottom Navigation Bar */}
      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#5C1624] bg-[#0B090A]/95 backdrop-blur-md"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-5 h-16 items-center">
          {[
            { id: 'inicio', label: 'Inicio', icon: Compass },
            { id: 'biblioteca', label: 'Mi Biblioteca', icon: BookMarked },
            { id: 'escribir', label: 'Escribir', icon: Feather },
            { id: 'envivo', label: 'En Vivo', icon: Radio },
            { id: 'perfil', label: 'Perfil', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id as NavSection)}
                className={`flex flex-col items-center justify-center h-full px-1 transition-colors ${
                  active ? 'text-[#D4AF37]' : 'text-[#A89A8E] hover:text-[#F5EFE6]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : ''}`} />
                <span className="text-[10px] sm:text-[11px] font-medium mt-1 truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Drawers */}
      {studioNovel && (
        <CharacterStudioModal
          novel={studioNovel}
          currentReadingChapter={readingProgress[studioNovel.id] ?? 1}
          onClose={() => setStudioNovelId(null)}
          onAddCharacter={handleAddCharacter}
          onAddRelation={handleAddRelation}
          onUpdateCharacterPortraits={handleUpdateCharacterPortraits}
        />
      )}

      {reviewsTargetNovel && (
        <BookReviewsModal
          novel={reviewsTargetNovel}
          reviews={reviews}
          readerName={user.name}
          onClose={() => setReviewsTargetNovel(null)}
          onAddReview={handleAddReview}
        />
      )}

      {sharedListTarget && (
        <SharedListModal
          list={sharedListTarget}
          novels={novels}
          onClose={() => setSharedListTarget(null)}
          onOpenReader={(novelId) => handleOpenReader(novelId)}
          onToggleLike={handleToggleLikeReadingList}
        />
      )}

      <NotificationsDrawer
        open={showNotifications}
        notifications={notifications}
        userEmail={isAuthenticated ? user.email : undefined}
        onClose={() => setShowNotifications(false)}
        onMarkAllRead={() => {
          if (!activeUserEmailKey) return;
          setUserNotificationsMap((prev) => ({
            ...prev,
            [activeUserEmailKey]: (prev[activeUserEmailKey] ?? []).map((n) => ({
              ...n,
              read: true,
            })),
          }));
        }}
      />

      {reportTarget && isAuthenticated && (
        <ReportModal
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetTitle={reportTarget.title}
          reporterEmail={user.email}
          onClose={() => setReportTarget(null)}
          onSubmitted={(title, reason) =>
            handleReportSubmitted(reportTarget.type, reportTarget.id, title, reason)
          }
        />
      )}

      {showCreatorPanel && canAccessCreatorPanel && (
        <CreatorPanelModal
          creatorEmail={creatorEmail}
          isPrimaryCreator={isPrimaryCreator}
          usersDirectory={usersDirectory}
          novels={novels}
          reports={reports}
          founderCodes={founderCodes}
          creatorNotifications={creatorNotifications}
          platformConfig={platformConfig}
          onClose={() => setShowCreatorPanel(false)}
          onUpdateCreatorEmail={(email) => handleConfigureCreatorAccess(email)}
          onToggleUserPlus={(userId) => {
            if (!isPrimaryCreator) return;
            setUsersDirectory((prev) =>
              prev.map((u) => {
                if (u.id !== userId) return u;
                const nextPlus = !u.hasPlus;
                if (u.email.toLowerCase() === user.email.toLowerCase()) {
                  setUser((curr) => ({ ...curr, hasPlus: nextPlus }));
                }
                return { ...u, hasPlus: nextPlus };
              }),
            );
          }}
          onToggleUserFounder={(userId) => {
            if (!isPrimaryCreator) return;
            setUsersDirectory((prev) =>
              prev.map((u) => {
                if (u.id !== userId) return u;
                const nextFounder = !u.isFounder;
                if (u.email.toLowerCase() === user.email.toLowerCase()) {
                  setUser((curr) => ({ ...curr, isFounder: nextFounder }));
                }
                if (nextFounder) {
                  setFounders((fPrev) =>
                    fPrev.some((f) => f.name.toLowerCase() === u.name.toLowerCase())
                      ? fPrev
                      : [
                          {
                            id: `auth_${u.id}`,
                            name: u.name,
                            specialty: 'Escritor/a Fundador/a',
                            bio: u.bio,
                            followers: 1,
                            novelsCount: novels.filter((n) => n.authorName === u.name).length,
                            isFollowing: false,
                          },
                          ...fPrev,
                        ],
                  );
                }
                return { ...u, isFounder: nextFounder };
              }),
            );
          }}
          onToggleUserDelegation={handleToggleUserDelegation}
          onToggleUserSuspend={(userId) => {
            setUsersDirectory((prev) =>
              prev.map((u) => (u.id === userId ? { ...u, suspended: !u.suspended } : u)),
            );
          }}
          onToggleNovelFeatured={(novelId) => {
            setNovels((prev) =>
              prev.map((n) => (n.id === novelId ? { ...n, isFeatured: !n.isFeatured } : n)),
            );
          }}
          onRestoreCopyrightNovel={handleRestoreCopyrightNovel}
          onDeleteNovel={(novelId) => {
            setNovels((prev) => prev.filter((n) => n.id !== novelId));
          }}
          onReportQuickAction={handleReportQuickAction}
          onGenerateFounderCode={handleGenerateFounderCode}
          onUpdatePlatformConfig={handleUpdatePlatformConfig}
          onClearTestData={handleClearTestData}
          onSendGlobalPush={handleSendGlobalPush}
        />
      )}

      {(showAuthModal || suspendedInfo) && (
        <AuthGateModal
          suspendedInfo={suspendedInfo}
          platformConfig={platformConfig}
          creatorEmail={creatorEmail}
          canDismiss={!suspendedInfo}
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={(newUser, referralCodeUsed, verifiedCreatorToken) => {
            const cleanNewEmail = newUser.email.trim().toLowerCase();
            const canonicalizeEmail = (em: string) => {
              const [local, domain] = em.trim().toLowerCase().split('@');
              if (!domain) return em.trim().toLowerCase();
              return `${local.split('+')[0]}@${domain}`;
            };
            const canonicalNewEmail = canonicalizeEmail(cleanNewEmail);
            const isVerifiedCreator =
              Boolean(verifiedCreatorToken) && isCreatorEmailMatch(cleanNewEmail, creatorEmail);
            const existingAccount = usersDirectory.find(
              (u) => u.email.toLowerCase() === cleanNewEmail,
            );
            const idCollides =
              !existingAccount && usersDirectory.some((u) => u.id === newUser.id);
            const uniqueNewId = idCollides
              ? `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
              : newUser.id;

            const enrichedUser: UserAccount = isVerifiedCreator
              ? {
                  ...(existingAccount ?? newUser),
                  id: existingAccount?.id ?? uniqueNewId,
                  email: cleanNewEmail,
                  name: existingAccount?.name || newUser.name.trim() || 'Evelin Cazanda',
                  acceptedLaws: true,
                  acceptedCopyrightDeclaration: true,
                  isCreator: true,
                  isFounder: true,
                  hasPlus: true,
                  hasAdminDelegation: true,
                  role: 'Creador/a de Noctabooks',
                }
              : existingAccount && !existingAccount.isCreator
                ? {
                    ...existingAccount,
                    name: newUser.name.trim() || existingAccount.name,
                    acceptedCopyrightDeclaration: true,
                    isCreator: false,
                  }
                : {
                    ...newUser,
                    id: uniqueNewId,
                    email: cleanNewEmail,
                    isCreator: false,
                    hasAdminDelegation: false,
                  };

            setCreatorToken(isVerifiedCreator && verifiedCreatorToken ? verifiedCreatorToken : null);

            // Process referral reward only for genuinely new distinct emails (anti-cheat)
            const normalizedRef = referralCodeUsed?.trim().toUpperCase();
            let unlockedInviterName: string | null = null;
            let unlockedInviterEmail: string | null = null;
            let inviterProgressMsg: string | null = null;

            const updatedDirWithNew = existingAccount
              ? usersDirectory.map((u) =>
                  u.email.toLowerCase() === cleanNewEmail ? enrichedUser : u,
                )
              : [enrichedUser, ...usersDirectory];

            const finalDirectory =
              !existingAccount && normalizedRef
                ? updatedDirWithNew.map((u) => {
                    if ((u.referralCode || '').toUpperCase() !== normalizedRef) return u;
                    if (canonicalizeEmail(u.email) === canonicalNewEmail) return u;
                    const existingRefs = u.referredEmails ?? [];
                    if (existingRefs.some((em) => canonicalizeEmail(em) === canonicalNewEmail)) {
                      return u;
                    }
                    const nextRefs = [...existingRefs, cleanNewEmail];
                    const unlockedNow = nextRefs.length >= 3 && !u.hasPlus;
                    if (unlockedNow) {
                      unlockedInviterName = u.name;
                      unlockedInviterEmail = u.email;
                    } else {
                      inviterProgressMsg = `${u.name} sumó 1 persona invitada con su código (${Math.min(3, nextRefs.length)}/3).`;
                    }
                    return {
                      ...u,
                      referredEmails: nextRefs,
                      hasPlus: u.hasPlus || nextRefs.length >= 3,
                    };
                  })
                : updatedDirWithNew;

            saveOfflineState('explicit_logged_out_v1', false);
            setUsersDirectory(finalDirectory);
            setUser(enrichedUser);
            setIsAuthenticated(true);
            setShowAuthModal(false);

            const hasExistingBellItems = (userNotificationsMap[cleanNewEmail] ?? []).length > 0;
            if (!existingAccount || !hasExistingBellItems) {
              enqueueNotificationForEmail(cleanNewEmail, {
                type: 'new_user',
                title: 'Cuenta +18 verificada en Noctabooks',
                detail: `¡Te damos la bienvenida, ${enrichedUser.name}! Verificaste tu mayoría de edad (+18) y aceptaste las Leyes y Derechos de Autor.`,
              });
            }

            if (!existingAccount) {
              pushCreatorAlert(
                {
                  type: 'new_user',
                  title: 'Nuevo usuario/a registrado/a (+18)',
                  detail: `${enrichedUser.name} aceptó las Leyes y Derechos de Autor de Noctabooks.${inviterProgressMsg ? ` ${inviterProgressMsg}` : ''}`,
                },
                { skipCreatorBell: isVerifiedCreator },
              );
            }

            if (unlockedInviterName && unlockedInviterEmail) {
              const unlockTitle = '¡Felicitaciones! Noctabooks Plus desbloqueado gratis';
              const unlockDetail = `¡Felicitaciones, ${unlockedInviterName}! Alcanzaste 3 amigos o amigas invitados con tu código y activaste Noctabooks Plus GRATIS con tu insignia dorada.`;
              enqueueNotificationForEmail(unlockedInviterEmail, {
                type: 'follower',
                title: unlockTitle,
                detail: unlockDetail,
              });
              dispatchWebPushAlert({
                title: unlockTitle,
                body: unlockDetail,
                targetAudience: 'user',
                targetEmail: unlockedInviterEmail,
                type: 'follower',
                critical: true,
              });
            }
          }}
        />
      )}
    </div>
  );
}
