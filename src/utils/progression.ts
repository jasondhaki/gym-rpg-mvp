// All game rules, as pure functions of the save. Screens only render and call these.
import { Exercise, EXERCISES, Quest } from '../data/codex';
import { awardBadges } from './achievements';
import { addDays } from './dates';
import { HistoryEntry, MAX_REST_TOKENS, PlayerData, SetEntry } from './storage';
import { getDynamicQuestXp } from './xpBoost';

export const SETS_PER_EXERCISE = 3;
export const QUEST_GOAL = 5;
export const STREAK_BONUS_DAYS = 3;
const OPERATIONS_SHOWN = 10;
// ponytail: history lives in the one save blob, and Android caps a stored value
// at about 2MB. 2000 entries is roughly 400KB. Move to SQLite to keep more.
const MAX_HISTORY = 2000;

export const getRequiredXp = (level: number): number => Math.floor(500 * Math.pow(level, 1.5));

// --- STREAKS ---

// The streak as it stands today. Shielded days don't break it, missed days do.
export const getLiveStreak = (player: PlayerData, today: string): number => {
  const last = player.lastWorkoutDate;
  if (!last) return 0;
  // Flying west can make the last workout "tomorrow"
  if (last === today || last === addDays(today, 1)) return player.currentStreak;
  let day = addDays(today, -1);
  while (day !== last && player.restDaysUsed.includes(day)) day = addDays(day, -1);
  return day === last ? player.currentStreak : 0;
};

// The workout days that make up the live streak, stepping over shielded days.
export const getStreakDates = (player: PlayerData, today: string): string[] => {
  const dates: string[] = [];
  if (getLiveStreak(player, today) === 0) return dates;
  let day = player.lastWorkoutDate as string;
  while (dates.length < player.currentStreak) {
    if (day === player.lastWorkoutDate || !player.restDaysUsed.includes(day)) dates.push(day);
    day = addDays(day, -1);
  }
  return dates;
};

// --- REST SHIELDS ---

export type ShieldStatus = 'ready' | 'active' | 'trained' | 'no-streak' | 'empty';

export const getShieldStatus = (player: PlayerData, today: string): ShieldStatus => {
  if (player.lastWorkoutDate === today) return 'trained';
  if (player.restDaysUsed.includes(today)) return 'active';
  if (getLiveStreak(player, today) === 0) return 'no-streak';
  return player.restTokens > 0 ? 'ready' : 'empty';
};

export const activateShield = (player: PlayerData, today: string): PlayerData =>
  getShieldStatus(player, today) !== 'ready'
    ? player
    : awardBadges({
        ...player,
        restTokens: player.restTokens - 1,
        restDaysUsed: [...player.restDaysUsed, today],
      });

// --- QUESTS ---

// Chin-Ups and Face Pulls are each listed under two muscles with different ids.
// Matching by name keeps them one exercise for XP, records and the quest list.
const sameExerciseIds = (id: string): string[] => {
  const name = EXERCISES.find((ex) => ex.id === id)?.name;
  return name ? EXERCISES.filter((ex) => ex.name === name).map((ex) => ex.id) : [id];
};

export const getDoneToday = (player: PlayerData): string[] =>
  Object.values(player.completedToday).flat().flatMap(sameExerciseIds);

// Locked in at a quest's first exercise. Otherwise that exercise marks its muscle
// as trained today and cuts the boost for the rest of the same quest.
export const getQuestBoost = (player: PlayerData, quest: Quest, today: string): number =>
  player.questBoosts[quest.id] ?? getDynamicQuestXp(quest, player.muscleLastTrained, today);

const shuffle = <T,>(items: T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

// Everything left to do for a quest today, half-finished exercises first.
export const getQuestPool = (player: PlayerData, quest: Quest): Exercise[] => {
  const done = getDoneToday(player);
  const isStarted = (ex: Exercise) => (player.activeSession[ex.id] ? 1 : 0);
  const names = new Set<string>();
  return EXERCISES
    .filter((ex) => quest.targetMuscles.includes(ex.muscleGroup) && !done.includes(ex.id))
    .sort((a, b) => isStarted(b) - isStarted(a))
    .filter((ex) => !names.has(ex.name) && names.add(ex.name));
};

// Half-finished exercises first, then a random mix that covers every target muscle.
export const pickExercises = (player: PlayerData, quest: Quest): Exercise[] => {
  const pool = getQuestPool(player, quest);
  const started = pool.filter((ex) => player.activeSession[ex.id]);
  const decks = quest.targetMuscles.map((muscle) =>
    shuffle(pool.filter((ex) => ex.muscleGroup === muscle && !started.includes(ex)))
  );
  const dealt = Array.from({ length: OPERATIONS_SHOWN }, (_, i) => decks.map((deck) => deck[i])).flat();
  return [...started, ...dealt.filter(Boolean)].slice(0, Math.max(OPERATIONS_SHOWN, started.length));
};

// --- SET LOGGING ---

export const isTimedHold = (exercise: Exercise): boolean => /plank|hold/i.test(exercise.name);

const getEntries = (player: PlayerData, exerciseId: string): HistoryEntry[] => {
  const ids = sameExerciseIds(exerciseId);
  return player.history.filter((entry) => ids.includes(entry.exerciseId));
};

export const getLastEntry = (player: PlayerData, exerciseId: string): HistoryEntry | undefined =>
  getEntries(player, exerciseId).filter((entry) => entry.sets.length > 0).pop();

const beats = (a: SetEntry, b: SetEntry) => a.weight > b.weight || (a.weight === b.weight && a.reps > b.reps);

const pickBest = (sets: SetEntry[]): SetEntry | null =>
  sets.reduce<SetEntry | null>((best, set) => (set.reps > 0 && (!best || beats(set, best)) ? set : best), null);

export const getBestSet = (player: PlayerData, exerciseId: string): SetEntry | null =>
  pickBest(getEntries(player, exerciseId).flatMap((entry) => entry.sets));

export const formatSet = (set: SetEntry, timed: boolean): string =>
  `${set.weight > 0 ? `${set.weight}kg` : 'BW'} × ${set.reps}${timed ? 's' : ''}`;

export const saveSets = (player: PlayerData, exerciseId: string, sets: SetEntry[]): PlayerData => {
  const activeSession = { ...player.activeSession, [exerciseId]: sets };
  if (sets.length === 0) delete activeSession[exerciseId];
  return { ...player, activeSession };
};

// Numbers typed by the player. Accepts a decimal comma. NaN if out of range.
export const parseInRange = (text: string, min: number, max: number): number => {
  const value = text.trim() === '' ? NaN : Number(text.trim().replace(',', '.'));
  return value >= min && value <= max ? value : NaN;
};

const getVolume = (exercise: Exercise | undefined, sets: SetEntry[]): number =>
  !exercise || isTimedHold(exercise) ? 0 : sets.reduce((sum, set) => sum + set.weight * set.reps, 0);

// Lets a mistyped weight be removed, so it can't stay a personal best forever.
// XP and streaks never depend on the weights, so they are kept.
export const deleteEntry = (player: PlayerData, { date, exerciseId }: HistoryEntry): PlayerData => {
  const index = player.history.findIndex((entry) => entry.date === date && entry.exerciseId === exerciseId);
  if (index === -1) return player;
  const volume = getVolume(EXERCISES.find((ex) => ex.id === exerciseId), player.history[index].sets);
  return {
    ...player,
    lifetimeVolume: Math.max(0, Math.round(player.lifetimeVolume - volume)),
    history: player.history.filter((_, i) => i !== index),
  };
};

// --- REWARDS ---

// Logs a finished exercise. Does nothing if it was already logged today, in any
// quest, so repeats and double taps can't earn twice. XP never depends on the
// weights entered, since those can't be verified.
export const completeExercise = (
  player: PlayerData, exercise: Exercise, quest: Quest, sets: SetEntry[], today: string
): PlayerData => {
  if (getDoneToday(player).includes(exercise.id)) return player;

  const questLog = player.completedToday[quest.id] ?? [];
  const isRewarded = questLog.length < QUEST_GOAL;
  const boost = getQuestBoost(player, quest, today);
  const { targetArchetype: archetype, lastWorkoutDate: last } = player;
  const isStrength = exercise.attributeFocus === 'STR';

  // "Tomorrow" is possible after flying west; that day is already counted.
  const isDayCounted = last === today || last === addDays(today, 1);
  const currentStreak = getLiveStreak(player, today) + (isDayCounted ? 0 : 1);

  let { level, totalXp, str, end } = player;
  let xp = 0;
  if (isRewarded) {
    const isSpecialist = archetype === (isStrength ? 'Juggernaut' : 'Athlete');
    const archetypeBonus = isSpecialist ? 1.1 : archetype === 'Aesthetic' ? 1.05 : 1;
    xp = Math.floor(100 * boost * (currentStreak >= STREAK_BONUS_DAYS ? 1.2 : 1) * archetypeBonus);
    const gain = isSpecialist ? 0.6 : 0.5;
    if (isStrength) str += gain;
    else end += gain;

    totalXp += xp;
    while (totalXp >= getRequiredXp(level)) {
      totalXp -= getRequiredXp(level);
      level++;
      str++; // The permanent boost promised by the level-up window
    }
  }

  // Training on a shielded day makes the shield unnecessary, so hand it back.
  const isShieldRefunded = player.restDaysUsed.includes(today);

  return awardBadges({
    ...saveSets(player, exercise.id, []),
    level,
    totalXp,
    str: Number(str.toFixed(1)),
    end: Number(end.toFixed(1)),
    currentStreak,
    lastWorkoutDate: isDayCounted ? last : today,
    lifetimeVolume: Math.round(player.lifetimeVolume + getVolume(exercise, sets)),
    exercisesCompleted: player.exercisesCompleted + 1,
    completedToday: { ...player.completedToday, [quest.id]: [...questLog, exercise.id] },
    questBoosts: { ...player.questBoosts, [quest.id]: boost },
    muscleLastTrained: { ...player.muscleLastTrained, [exercise.muscleGroup]: today },
    restTokens: Math.min(MAX_REST_TOKENS, player.restTokens + (isShieldRefunded ? 1 : 0)),
    restDaysUsed: player.restDaysUsed.filter((day) => day !== today),
    history: [...player.history, { date: today, exerciseId: exercise.id, questId: quest.id, sets, xp }].slice(-MAX_HISTORY),
  });
};

export interface Reward {
  xp: number;
  levelsGained: number;
  newBadges: string[];
  personalBest: SetEntry | null;
}

export const getReward = (before: PlayerData, after: PlayerData, exerciseId: string): Reward => {
  const isLogged = after.exercisesCompleted > before.exercisesCompleted;
  const entry = isLogged ? after.history[after.history.length - 1] : undefined;
  const previousBest = getBestSet(before, exerciseId);
  const best = entry ? pickBest(entry.sets) : null;
  return {
    xp: entry?.xp ?? 0,
    levelsGained: after.level - before.level,
    newBadges: after.unlockedBadges.filter((id) => !before.unlockedBadges.includes(id)),
    // A first attempt has nothing to beat, so it isn't called a record
    personalBest: best && previousBest && beats(best, previousBest) ? best : null,
  };
};
