import AsyncStorage from '@react-native-async-storage/async-storage';
import { Archetype, MuscleGroup } from '../data/codex';
import { mondayOf, toDateKey } from './dates';

const SAVE_SLOT = '@player_save_data';
const CORRUPT_BACKUP_SLOT = '@player_save_data_corrupt';

export const MAX_REST_TOKENS = 3;

// weight is in kg; 0 means bodyweight. For timed holds, reps is seconds.
export interface SetEntry {
  weight: number;
  reps: number;
}

export interface HistoryEntry {
  date: string;
  exerciseId: string;
  questId: string;
  sets: SetEntry[];
  xp: number;
}

export interface PlayerData {
  level: number;
  totalXp: number; // XP towards the next level, not a lifetime total
  lifetimeVolume: number;
  exercisesCompleted: number;
  currentStreak: number; // As of lastWorkoutDate. Display getLiveStreak() instead.
  lastWorkoutDate: string | null;
  str: number;
  end: number;
  unlockedBadges: string[];
  history: HistoryEntry[]; // Oldest first

  // --- DAY-SCOPED STATE: cleared when sessionDate is no longer today ---
  sessionDate: string | null;
  completedToday: Record<string, string[]>; // questId -> exerciseIds
  activeSession: Record<string, SetEntry[]>; // exerciseId -> sets done so far
  questBoosts: Record<string, number>; // questId -> XP multiplier locked in at its first exercise

  // muscle -> last date trained. Drives the rotation in xpBoost.ts.
  muscleLastTrained: Partial<Record<MuscleGroup, string>>;

  restTokens: number;
  lastTokenResetDate: string | null;
  restDaysUsed: string[];

  hasCompletedOnboarding: boolean;
  playerName: string;
  weight: number;
  height: number;
  age: number;
  targetArchetype: Archetype | null;
}

// A function, so no two callers can ever share (and mutate) the nested objects.
const newPlayer = (): PlayerData => ({
  level: 1,
  totalXp: 0,
  lifetimeVolume: 0,
  exercisesCompleted: 0,
  currentStreak: 0,
  lastWorkoutDate: null,
  str: 10,
  end: 10,
  unlockedBadges: [],
  history: [],
  sessionDate: null,
  completedToday: {},
  activeSession: {},
  questBoosts: {},
  muscleLastTrained: {},
  restTokens: MAX_REST_TOKENS,
  lastTokenResetDate: null,
  restDaysUsed: [],
  hasCompletedOnboarding: false,
  playerName: 'Player',
  weight: 70,
  height: 175,
  age: 20,
  targetArchetype: null,
});

const isSameShape = (value: unknown, fallback: unknown): boolean => {
  if (fallback === null) return value === null || typeof value === 'string';
  if (Array.isArray(fallback)) return Array.isArray(value);
  if (typeof fallback === 'number') return Number.isFinite(value);
  return typeof value === typeof fallback && value !== null && !Array.isArray(value);
};

// Turns any saved blob (including ones from older versions) into a valid
// player for `today`, applying the daily reset and weekly shield refill.
export const normalizeSave = (raw: Record<string, any>, today: string): PlayerData => {
  const player = newPlayer();
  for (const key of Object.keys(player) as (keyof PlayerData)[]) {
    if (isSameShape(raw[key], player[key])) (player as any)[key] = raw[key];
  }

  // Older versions added a flat 50 volume per exercise and kept no counter.
  if (raw.exercisesCompleted === undefined) {
    player.exercisesCompleted = Math.round(player.lifetimeVolume / 50);
  }
  // Older versions stored a plain set count per exercise.
  player.activeSession = Object.fromEntries(
    Object.entries(player.activeSession as Record<string, unknown>)
      .map(([id, sets]) => [
        id,
        typeof sets === 'number' ? Array.from({ length: sets }, () => ({ weight: 0, reps: 0 })) : sets,
      ])
      .filter(([, sets]) => Array.isArray(sets) && sets.length > 0)
  );

  const sessionDate = raw.sessionDate === undefined ? player.lastWorkoutDate : player.sessionDate;
  if (sessionDate !== today) {
    player.completedToday = {};
    player.activeSession = {};
    player.questBoosts = {};
  }
  player.sessionDate = today;

  const monday = mondayOf(today);
  if (player.lastTokenResetDate !== monday) {
    player.restTokens = MAX_REST_TOKENS;
    player.lastTokenResetDate = monday;
  }
  return player;
};

// Rejects if storage can't be read. Callers must not treat that as a new player,
// or the next write would replace a real save with an empty one.
const readSave = async (): Promise<PlayerData> => {
  const json = await AsyncStorage.getItem(SAVE_SLOT);
  if (json === null) return normalizeSave({}, toDateKey());
  try {
    const raw = JSON.parse(json);
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new Error('Save is not an object');
    return normalizeSave(raw, toDateKey());
  } catch (e) {
    console.error('Save file is corrupt. Backing it up and starting fresh.', e);
    await AsyncStorage.setItem(CORRUPT_BACKUP_SLOT, json);
    return normalizeSave({}, toDateKey());
  }
};

let queue: Promise<unknown> = Promise.resolve();

export const loadGame = (): Promise<PlayerData> => queue.then(readSave);

// The only way to write a save. Updates run one at a time, each on the result of
// the last, so overlapping writes can't drop progress. Rejects if the save fails.
export const updateGame = (update: (player: PlayerData) => PlayerData): Promise<PlayerData> => {
  const run = queue.then(async () => {
    const next = update(await readSave());
    await AsyncStorage.setItem(SAVE_SLOT, JSON.stringify(next));
    return next;
  });
  queue = run.catch(() => {});
  return run;
};
