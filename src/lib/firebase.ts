import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Firestore,
  type Unsubscribe
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  CEO_PRIMARY_EMAIL,
  DEFAULT_MAX_PLAYERS_PER_TEAM,
  DEFAULT_TOURNAMENT_SETTINGS,
  IMAGE_URL_MAX_LENGTH,
  INITIAL_CONFIRMED_TEAMS,
  LEGACY_REMOVED_TEAM_IDS,
  MAX_TEAM_CAPACITY,
  MIN_TEAM_CAPACITY,
  PLAYER_NAME_MAX_LENGTH,
  PLAYER_NAME_MIN_LENGTH,
  SHORT_CODE_MAX_LENGTH,
  SHORT_CODE_MIN_LENGTH,
  TAGLINE_MAX_LENGTH,
  TAGLINE_MIN_LENGTH,
  TEAM_NAME_MAX_LENGTH,
  TEAM_NAME_MIN_LENGTH,
  type RegistrationRecord,
  type TeamRecord,
  type TournamentSettings
} from '../types/tournament';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(
    app,
    {
      experimentalForceLongPolling: true,
      ignoreUndefinedProperties: true
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}
export const db = dbInstance;
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      await new Promise((resolve) => window.setTimeout(resolve, 1500));
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (retryError) {
        if (retryError instanceof Error && retryError.message.includes('the client is offline')) {
          console.error('Please check your Firebase configuration.');
        }
      }
    }
  }
}
void testConnection();

function toDateSafe(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}

export function buildDefaultTeamRecords(): TeamRecord[] {
  return INITIAL_CONFIRMED_TEAMS.map((team) => ({ ...team }));
}

export async function ensureInitialTeamsIfUnset(): Promise<void> {
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'tournament'));
    if (settingsSnap.exists()) {
      return;
    }

    for (const seed of INITIAL_CONFIRMED_TEAMS) {
      const teamRef = doc(db, 'teams', seed.id);
      const snap = await getDoc(teamRef);
      if (!snap.exists()) {
        await setDoc(teamRef, {
          id: seed.id,
          name: seed.name,
          shortCode: seed.shortCode,
          tagline: seed.tagline,
          imageUrl: seed.imageUrl,
          maxPlayers: seed.maxPlayers,
          playerCount: 0,
          registrationOpen: true,
          order: seed.order,
          createdByCeo: true,
          updatedAt: serverTimestamp()
        });
      }
    }
  } catch {
    // Non-fatal on cold start
  }
}

export async function runCeoInitialSync(): Promise<void> {
  try {
    const settingsRef = doc(db, 'settings', 'tournament');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await ensureInitialTeamsIfUnset();

      for (const legacyId of LEGACY_REMOVED_TEAM_IDS) {
        try {
          const legacySnap = await getDoc(doc(db, 'teams', legacyId));
          if (legacySnap.exists() && legacySnap.data().createdByCeo !== true) {
            await deleteDoc(doc(db, 'teams', legacyId));
          }
        } catch {
          // Ignore if legacy doc does not exist
        }
      }

      for (const seed of INITIAL_CONFIRMED_TEAMS) {
        try {
          const seedRef = doc(db, 'teams', seed.id);
          const seedSnap = await getDoc(seedRef);
          if (seedSnap.exists()) {
            const d = seedSnap.data();
            if (!d.imageUrl || d.order === undefined || d.createdByCeo !== true) {
              await updateDoc(seedRef, {
                imageUrl: d.imageUrl || seed.imageUrl,
                order: typeof d.order === 'number' ? d.order : seed.order,
                createdByCeo: true,
                updatedAt: serverTimestamp()
              });
            }
          }
        } catch {
          // Ignore non-fatal seed upgrade
        }
      }

      await setDoc(settingsRef, {
        id: 'tournament',
        tournamentName: DEFAULT_TOURNAMENT_SETTINGS.tournamentName,
        founderName: DEFAULT_TOURNAMENT_SETTINGS.founderName,
        heroHeadline: DEFAULT_TOURNAMENT_SETTINGS.heroHeadline,
        heroSubtitle: DEFAULT_TOURNAMENT_SETTINGS.heroSubtitle,
        announcementBanner: DEFAULT_TOURNAMENT_SETTINGS.announcementBanner,
        defaultMaxPlayers: DEFAULT_TOURNAMENT_SETTINGS.defaultMaxPlayers,
        registrationGlobalOpen: DEFAULT_TOURNAMENT_SETTINGS.registrationGlobalOpen,
        initialized: true,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/tournament');
  }
}

export function subscribeToTournamentSettings(
  onSettings: (settings: TournamentSettings) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const settingsRef = doc(db, 'settings', 'tournament');
  return onSnapshot(
    settingsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onSettings({ ...DEFAULT_TOURNAMENT_SETTINGS });
        return;
      }
      const data = snapshot.data();
      onSettings({
        id: 'tournament',
        tournamentName:
          typeof data.tournamentName === 'string' && data.tournamentName.trim()
            ? data.tournamentName
            : DEFAULT_TOURNAMENT_SETTINGS.tournamentName,
        founderName:
          typeof data.founderName === 'string' && data.founderName.trim()
            ? data.founderName
            : DEFAULT_TOURNAMENT_SETTINGS.founderName,
        heroHeadline:
          typeof data.heroHeadline === 'string' && data.heroHeadline.trim()
            ? data.heroHeadline
            : DEFAULT_TOURNAMENT_SETTINGS.heroHeadline,
        heroSubtitle:
          typeof data.heroSubtitle === 'string' && data.heroSubtitle.trim()
            ? data.heroSubtitle
            : DEFAULT_TOURNAMENT_SETTINGS.heroSubtitle,
        announcementBanner:
          typeof data.announcementBanner === 'string' ? data.announcementBanner : '',
        defaultMaxPlayers:
          typeof data.defaultMaxPlayers === 'number'
            ? data.defaultMaxPlayers
            : DEFAULT_MAX_PLAYERS_PER_TEAM,
        registrationGlobalOpen:
          typeof data.registrationGlobalOpen === 'boolean' ? data.registrationGlobalOpen : true,
        initialized: Boolean(data.initialized),
        updatedAt: toDateSafe(data.updatedAt)
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'settings/tournament');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load tournament settings'));
      }
    }
  );
}

export function subscribeToTeams(
  onTeams: (teams: TeamRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const teamsQuery = query(collection(db, 'teams'), limit(50));
  return onSnapshot(
    teamsQuery,
    (snapshot) => {
      const records: TeamRecord[] = [];
      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        if (LEGACY_REMOVED_TEAM_IDS.includes(docSnap.id) && data.createdByCeo !== true) {
          continue;
        }
        const seedFallback = INITIAL_CONFIRMED_TEAMS.find((t) => t.id === docSnap.id);
        records.push({
          id: docSnap.id,
          name: typeof data.name === 'string' ? data.name : seedFallback?.name || docSnap.id,
          shortCode:
            typeof data.shortCode === 'string'
              ? data.shortCode
              : seedFallback?.shortCode || 'JPL',
          tagline:
            typeof data.tagline === 'string'
              ? data.tagline
              : seedFallback?.tagline || 'Official JPL Franchise',
          imageUrl:
            typeof data.imageUrl === 'string' && data.imageUrl.trim()
              ? data.imageUrl
              : seedFallback?.imageUrl || '/src/assets/images/jpl_logo_crest_1795604330710.jpg',
          maxPlayers:
            typeof data.maxPlayers === 'number'
              ? data.maxPlayers
              : DEFAULT_MAX_PLAYERS_PER_TEAM,
          playerCount: typeof data.playerCount === 'number' ? data.playerCount : 0,
          registrationOpen:
            typeof data.registrationOpen === 'boolean' ? data.registrationOpen : true,
          order: typeof data.order === 'number' ? data.order : seedFallback?.order ?? 99,
          createdByCeo: Boolean(data.createdByCeo),
          lastRegistrationId:
            typeof data.lastRegistrationId === 'string' ? data.lastRegistrationId : undefined,
          updatedAt: toDateSafe(data.updatedAt)
        });
      }

      records.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
      onTeams(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'teams');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load teams'));
      }
    }
  );
}

export function subscribeToRegistrations(
  onRegistrations: (registrations: RegistrationRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const records: RegistrationRecord[] = [];
      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        const teamId = String(data.teamId || '');
        if (LEGACY_REMOVED_TEAM_IDS.includes(teamId)) continue;
        records.push({
          id: docSnap.id,
          playerName: String(data.playerName || ''),
          teamId,
          teamName: String(data.teamName || teamId),
          createdAt: toDateSafe(data.createdAt),
          updatedAt: toDateSafe(data.updatedAt)
        });
      }
      onRegistrations(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'registrations');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load registrations'));
      }
    }
  );
}

function sanitizePlayerName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, ' ');
}

function generateRegistrationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `reg_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function buildTeamSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  const suffix = Math.random().toString(36).slice(2, 6);
  return base.length >= 2 ? `${base}-${suffix}` : `team-${suffix}`;
}

export async function registerPlayer(
  rawPlayerName: string,
  teamId: string,
  bypassClosed = false
): Promise<{ registrationId: string; playerName: string; teamName: string; newCount: number; maxPlayers: number }> {
  const playerName = sanitizePlayerName(rawPlayerName);
  if (playerName.length < PLAYER_NAME_MIN_LENGTH || playerName.length > PLAYER_NAME_MAX_LENGTH) {
    throw new Error(
      `Player name must be between ${PLAYER_NAME_MIN_LENGTH} and ${PLAYER_NAME_MAX_LENGTH} characters.`
    );
  }

  if (!teamId) {
    throw new Error('Please select a team.');
  }

  const regId = generateRegistrationId();
  const teamRef = doc(db, 'teams', teamId);
  const regRef = doc(db, 'registrations', regId);

  try {
    const result = await runTransaction(db, async (transaction) => {
      const teamSnap = await transaction.get(teamRef);
      if (!teamSnap.exists()) {
        throw new Error('Selected team is no longer available.');
      }
      const data = teamSnap.data();
      const teamName = String(data.name || teamId);
      const currentCount = typeof data.playerCount === 'number' ? data.playerCount : 0;
      const maxPlayers =
        typeof data.maxPlayers === 'number' ? data.maxPlayers : DEFAULT_MAX_PLAYERS_PER_TEAM;
      const isOpen = Boolean(data.registrationOpen);

      if ((!bypassClosed && !isOpen) || currentCount >= maxPlayers) {
        throw new Error(
          `${teamName} has reached its ${maxPlayers}-player limit and registration is closed.`
        );
      }

      const nextCount = currentCount + 1;
      const nextOpen = isOpen && nextCount < maxPlayers;

      transaction.set(regRef, {
        playerName,
        teamId,
        teamName,
        createdAt: serverTimestamp()
      });

      transaction.update(teamRef, {
        playerCount: nextCount,
        registrationOpen: nextOpen,
        lastRegistrationId: regId,
        updatedAt: serverTimestamp()
      });

      return {
        registrationId: regId,
        playerName,
        teamName,
        newCount: nextCount,
        maxPlayers
      };
    });

    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('player limit') ||
        error.message.includes('Player name must be') ||
        error.message.includes('no longer available'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `registrations/${regId}`);
  }
}

export async function updateRegistrationByCeo(
  regId: string,
  rawPlayerName: string,
  newTeamId: string
): Promise<void> {
  const playerName = sanitizePlayerName(rawPlayerName);
  if (playerName.length < PLAYER_NAME_MIN_LENGTH || playerName.length > PLAYER_NAME_MAX_LENGTH) {
    throw new Error(
      `Player name must be between ${PLAYER_NAME_MIN_LENGTH} and ${PLAYER_NAME_MAX_LENGTH} characters.`
    );
  }

  const regRef = doc(db, 'registrations', regId);
  try {
    await runTransaction(db, async (transaction) => {
      const regSnap = await transaction.get(regRef);
      if (!regSnap.exists()) {
        throw new Error('Registration record no longer exists.');
      }
      const existingData = regSnap.data();
      const oldTeamId = String(existingData.teamId || '');

      const newTeamRef = doc(db, 'teams', newTeamId);
      const newTeamSnap = await transaction.get(newTeamRef);
      if (!newTeamSnap.exists()) {
        throw new Error('Destination team does not exist.');
      }
      const newTeamData = newTeamSnap.data();
      const newTeamName = String(newTeamData.name || newTeamId);

      if (oldTeamId === newTeamId) {
        transaction.update(regRef, {
          playerName,
          teamId: newTeamId,
          teamName: newTeamName,
          updatedAt: serverTimestamp()
        });
        return;
      }

      const newTeamCount = Number(newTeamData.playerCount || 0);
      const newTeamMax = Number(newTeamData.maxPlayers || DEFAULT_MAX_PLAYERS_PER_TEAM);
      if (newTeamCount >= newTeamMax) {
        throw new Error(`${newTeamName} already has ${newTeamMax} players.`);
      }

      const oldTeamRef = doc(db, 'teams', oldTeamId);
      const oldTeamSnap = await transaction.get(oldTeamRef);

      transaction.update(regRef, {
        playerName,
        teamId: newTeamId,
        teamName: newTeamName,
        updatedAt: serverTimestamp()
      });

      if (oldTeamSnap.exists()) {
        const oldData = oldTeamSnap.data();
        const oldCount = Number(oldData.playerCount || 0);
        const oldMax = Number(oldData.maxPlayers || DEFAULT_MAX_PLAYERS_PER_TEAM);
        const decremented = Math.max(0, oldCount - 1);
        const wasFull = oldCount >= oldMax;
        transaction.update(oldTeamRef, {
          playerCount: decremented,
          registrationOpen: wasFull ? true : Boolean(oldData.registrationOpen),
          updatedAt: serverTimestamp()
        });
      }

      const incremented = newTeamCount + 1;
      transaction.update(newTeamRef, {
        playerCount: incremented,
        registrationOpen: incremented < newTeamMax ? Boolean(newTeamData.registrationOpen) : false,
        updatedAt: serverTimestamp()
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already has')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `registrations/${regId}`);
  }
}

export async function deleteRegistrationByCeo(regId: string): Promise<void> {
  const regRef = doc(db, 'registrations', regId);
  try {
    await runTransaction(db, async (transaction) => {
      const regSnap = await transaction.get(regRef);
      if (!regSnap.exists()) {
        return;
      }
      const teamId = String(regSnap.data().teamId || '');
      const teamRef = doc(db, 'teams', teamId);
      const teamSnap = await transaction.get(teamRef);

      transaction.delete(regRef);

      if (teamSnap.exists()) {
        const data = teamSnap.data();
        const oldCount = Number(data.playerCount || 0);
        const maxPlayers = Number(data.maxPlayers || DEFAULT_MAX_PLAYERS_PER_TEAM);
        const nextCount = Math.max(0, oldCount - 1);
        const wasFull = oldCount >= maxPlayers;
        transaction.update(teamRef, {
          playerCount: nextCount,
          registrationOpen: wasFull ? true : Boolean(data.registrationOpen),
          updatedAt: serverTimestamp()
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `registrations/${regId}`);
  }
}

export async function addTeamByCeo(input: {
  name: string;
  shortCode: string;
  tagline: string;
  imageUrl: string;
  maxPlayers: number;
  order: number;
}): Promise<TeamRecord> {
  const name = input.name.trim().replace(/\s+/g, ' ').toUpperCase();
  const shortCode = input.shortCode.trim().toUpperCase();
  const tagline = input.tagline.trim();
  const imageUrl = input.imageUrl.trim() || '/src/assets/images/jpl_logo_crest_1795604330710.jpg';
  const maxPlayers = Math.round(input.maxPlayers);

  if (name.length < TEAM_NAME_MIN_LENGTH || name.length > TEAM_NAME_MAX_LENGTH) {
    throw new Error(
      `Team name must be ${TEAM_NAME_MIN_LENGTH} to ${TEAM_NAME_MAX_LENGTH} characters.`
    );
  }
  if (shortCode.length < SHORT_CODE_MIN_LENGTH || shortCode.length > SHORT_CODE_MAX_LENGTH) {
    throw new Error(
      `Short code must be ${SHORT_CODE_MIN_LENGTH} to ${SHORT_CODE_MAX_LENGTH} characters.`
    );
  }
  if (tagline.length < TAGLINE_MIN_LENGTH || tagline.length > TAGLINE_MAX_LENGTH) {
    throw new Error(
      `Tagline must be ${TAGLINE_MIN_LENGTH} to ${TAGLINE_MAX_LENGTH} characters.`
    );
  }
  if (imageUrl.length > IMAGE_URL_MAX_LENGTH) {
    throw new Error(`Logo URL must be ${IMAGE_URL_MAX_LENGTH} characters or less.`);
  }
  if (maxPlayers < MIN_TEAM_CAPACITY || maxPlayers > MAX_TEAM_CAPACITY) {
    throw new Error(`Max players must be between ${MIN_TEAM_CAPACITY} and ${MAX_TEAM_CAPACITY}.`);
  }

  const teamId = buildTeamSlug(name);
  const teamRef = doc(db, 'teams', teamId);
  const record: TeamRecord = {
    id: teamId,
    name,
    shortCode,
    tagline,
    imageUrl,
    maxPlayers,
    playerCount: 0,
    registrationOpen: true,
    order: Math.max(0, Math.min(1000, Math.round(input.order))),
    createdByCeo: true,
    updatedAt: null
  };

  try {
    await setDoc(teamRef, {
      id: record.id,
      name: record.name,
      shortCode: record.shortCode,
      tagline: record.tagline,
      imageUrl: record.imageUrl,
      maxPlayers: record.maxPlayers,
      playerCount: 0,
      registrationOpen: true,
      order: record.order,
      createdByCeo: true,
      updatedAt: serverTimestamp()
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teams/${teamId}`);
  }
}

export async function updateTeamByCeo(
  teamId: string,
  updates: {
    name?: string;
    shortCode?: string;
    tagline?: string;
    imageUrl?: string;
    maxPlayers?: number;
    registrationOpen?: boolean;
    order?: number;
  },
  registrationsForRename: RegistrationRecord[] = []
): Promise<void> {
  const teamRef = doc(db, 'teams', teamId);
  const snap = await getDoc(teamRef);
  if (!snap.exists()) {
    throw new Error('Team does not exist in database.');
  }

  const currentData = snap.data();
  const payload: Record<string, unknown> = {
    createdByCeo: true,
    updatedAt: serverTimestamp()
  };

  let renamedTo: string | null = null;
  if (typeof updates.name === 'string') {
    const trimmedName = updates.name.trim().replace(/\s+/g, ' ').toUpperCase();
    if (trimmedName.length < TEAM_NAME_MIN_LENGTH || trimmedName.length > TEAM_NAME_MAX_LENGTH) {
      throw new Error(
        `Team name must be ${TEAM_NAME_MIN_LENGTH} to ${TEAM_NAME_MAX_LENGTH} characters.`
      );
    }
    payload.name = trimmedName;
    if (trimmedName !== currentData.name) {
      renamedTo = trimmedName;
    }
  }

  if (typeof updates.shortCode === 'string') {
    const trimmedCode = updates.shortCode.trim().toUpperCase();
    if (trimmedCode.length < SHORT_CODE_MIN_LENGTH || trimmedCode.length > SHORT_CODE_MAX_LENGTH) {
      throw new Error(
        `Short code must be ${SHORT_CODE_MIN_LENGTH} to ${SHORT_CODE_MAX_LENGTH} characters.`
      );
    }
    payload.shortCode = trimmedCode;
  }

  if (typeof updates.tagline === 'string') {
    const trimmedTagline = updates.tagline.trim();
    if (trimmedTagline.length < TAGLINE_MIN_LENGTH || trimmedTagline.length > TAGLINE_MAX_LENGTH) {
      throw new Error(
        `Tagline must be ${TAGLINE_MIN_LENGTH} to ${TAGLINE_MAX_LENGTH} characters.`
      );
    }
    payload.tagline = trimmedTagline;
  }

  if (typeof updates.imageUrl === 'string') {
    const trimmedUrl = updates.imageUrl.trim();
    if (!trimmedUrl || trimmedUrl.length > IMAGE_URL_MAX_LENGTH) {
      throw new Error(`Logo URL must be 1 to ${IMAGE_URL_MAX_LENGTH} characters.`);
    }
    payload.imageUrl = trimmedUrl;
  }

  const currentCount = Number(currentData.playerCount || 0);
  if (typeof updates.maxPlayers === 'number') {
    const roundedMax = Math.round(updates.maxPlayers);
    if (roundedMax < MIN_TEAM_CAPACITY || roundedMax > MAX_TEAM_CAPACITY) {
      throw new Error(`Max players must be between ${MIN_TEAM_CAPACITY} and ${MAX_TEAM_CAPACITY}.`);
    }
    if (roundedMax < currentCount) {
      throw new Error(
        `Cannot set max players below current player count (${currentCount}).`
      );
    }
    payload.maxPlayers = roundedMax;
    if (currentCount >= roundedMax) {
      payload.registrationOpen = false;
    }
  }

  if (typeof updates.registrationOpen === 'boolean') {
    const effectiveMax =
      typeof payload.maxPlayers === 'number'
        ? payload.maxPlayers
        : Number(currentData.maxPlayers || DEFAULT_MAX_PLAYERS_PER_TEAM);
    if (updates.registrationOpen && currentCount >= effectiveMax) {
      throw new Error(
        `Team already has ${currentCount}/${effectiveMax} players. Increase squad cap or remove a player first.`
      );
    }
    payload.registrationOpen = updates.registrationOpen;
  }

  if (typeof updates.order === 'number') {
    payload.order = Math.max(0, Math.min(1000, Math.round(updates.order)));
  }

  try {
    if (renamedTo && registrationsForRename.length > 0) {
      const batch = writeBatch(db);
      batch.update(teamRef, payload);
      for (const reg of registrationsForRename) {
        if (reg.teamId === teamId) {
          batch.update(doc(db, 'registrations', reg.id), {
            teamName: renamedTo,
            updatedAt: serverTimestamp()
          });
        }
      }
      await batch.commit();
    } else {
      await updateDoc(teamRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teams/${teamId}`);
  }
}

export async function deleteTeamByCeo(
  teamId: string,
  registrations: RegistrationRecord[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const reg of registrations) {
      if (reg.teamId === teamId) {
        batch.delete(doc(db, 'registrations', reg.id));
      }
    }
    batch.delete(doc(db, 'teams', teamId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teams/${teamId}`);
  }
}

export async function syncTeamCountsByCeo(
  teams: TeamRecord[],
  registrations: RegistrationRecord[]
): Promise<void> {
  const counts = new Map<string, number>();
  for (const team of teams) {
    counts.set(team.id, 0);
  }
  for (const reg of registrations) {
    if (counts.has(reg.teamId)) {
      counts.set(reg.teamId, (counts.get(reg.teamId) || 0) + 1);
    }
  }

  try {
    const batch = writeBatch(db);
    for (const team of teams) {
      const count = Math.min(team.maxPlayers, counts.get(team.id) || 0);
      batch.update(doc(db, 'teams', team.id), {
        playerCount: count,
        registrationOpen: count < team.maxPlayers,
        updatedAt: serverTimestamp()
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'teams');
  }
}

export async function updateTournamentSettingsByCeo(
  updates: Omit<TournamentSettings, 'id' | 'initialized' | 'updatedAt'>
): Promise<void> {
  const tournamentName = updates.tournamentName.trim();
  const founderName = updates.founderName.trim();
  const heroHeadline = updates.heroHeadline.trim();
  const heroSubtitle = updates.heroSubtitle.trim();
  const announcementBanner = updates.announcementBanner.trim();
  const defaultMaxPlayers = Math.round(updates.defaultMaxPlayers);

  if (tournamentName.length < 2 || tournamentName.length > 40) {
    throw new Error('Tournament name must be 2 to 40 characters.');
  }
  if (founderName.length < 2 || founderName.length > 60) {
    throw new Error('Founder & CEO name must be 2 to 60 characters.');
  }
  if (heroHeadline.length < 4 || heroHeadline.length > 100) {
    throw new Error('Hero headline must be 4 to 100 characters.');
  }
  if (heroSubtitle.length < 4 || heroSubtitle.length > 240) {
    throw new Error('Hero subtitle must be 4 to 240 characters.');
  }
  if (announcementBanner.length > 160) {
    throw new Error('Announcement banner must be 160 characters or less.');
  }
  if (defaultMaxPlayers < MIN_TEAM_CAPACITY || defaultMaxPlayers > MAX_TEAM_CAPACITY) {
    throw new Error(`Default max players must be ${MIN_TEAM_CAPACITY} to ${MAX_TEAM_CAPACITY}.`);
  }

  try {
    await setDoc(doc(db, 'settings', 'tournament'), {
      id: 'tournament',
      tournamentName,
      founderName,
      heroHeadline,
      heroSubtitle,
      announcementBanner,
      defaultMaxPlayers,
      registrationGlobalOpen: Boolean(updates.registrationGlobalOpen),
      initialized: true,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/tournament');
  }
}

export async function signInCeoWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutCeo(): Promise<void> {
  await signOut(auth);
}

export async function verifyCeoAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email?.toLowerCase() === CEO_PRIMARY_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}
