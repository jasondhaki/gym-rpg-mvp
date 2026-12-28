// Game-rule and save-file checks. Run with `npm test`; needs no extra packages.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');

require.extensions['.png'] = require.extensions['.gif'] = (module) => { module.exports = 1; };
require.extensions['.ts'] = (module, file) => {
  const options = { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true };
  module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: options }).outputText, file);
};

const disk = new Map();
let failReads = false;
let failWrites = false;
const tick = () => new Promise((resolve) => setTimeout(resolve, 1));
const fakeStorage = {
  getItem: async (key) => { await tick(); if (failReads) throw new Error('read failed'); return disk.get(key) ?? null; },
  setItem: async (key, value) => { await tick(); if (failWrites) throw new Error('write failed'); disk.set(key, value); },
};
const load = Module._load;
Module._load = (request, ...rest) =>
  request === '@react-native-async-storage/async-storage' ? { __esModule: true, default: fakeStorage } : load(request, ...rest);

const { EXERCISES, QUESTS } = require('../src/data/codex.ts');
const { EXERCISE_MEDIA } = require('../src/data/exerciseMedia.ts');
const { addDays, daysBetween, mondayOf, toDateKey } = require('../src/utils/dates.ts');
const { loadGame, normalizeSave, updateGame } = require('../src/utils/storage.ts');
const { getMuscleFreshness } = require('../src/utils/xpBoost.ts');
const game = require('../src/utils/progression.ts');

const SLOT = '@player_save_data';
const TODAY = '2026-03-11'; // a Wednesday
const quest = (id) => QUESTS.find((q) => q.id === id);
const exercise = (id) => EXERCISES.find((e) => e.id === id);
const ofMuscle = (muscle) => EXERCISES.filter((e) => e.muscleGroup === muscle);
const player = (overrides = {}, today = TODAY) => ({ ...normalizeSave({}, today), ...overrides });
const SETS = [{ weight: 50, reps: 10 }, { weight: 60, reps: 8 }, { weight: 60, reps: 6 }];

beforeEach(() => { disk.clear(); failReads = false; failWrites = false; });

test('date helpers cross months, years and daylight saving', () => {
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-03-01', '2026-04-05'), 35);
  assert.equal(mondayOf('2026-03-15'), '2026-03-09'); // Sunday belongs to the week before
  assert.equal(mondayOf('2026-03-09'), '2026-03-09');
});

test('codex: ids are unique and every quest can fill its board', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const q of QUESTS) {
    const picked = game.pickExercises(player(), q);
    assert.equal(picked.length, 10);
    assert.equal(new Set(picked.map((e) => e.id)).size, 10);
    for (const muscle of q.targetMuscles) assert.ok(picked.some((e) => e.muscleGroup === muscle), `${q.id} lacks ${muscle}`);
  }
});

test('an old save keeps its progress and gains the new fields', async () => {
  const today = toDateKey();
  disk.set(SLOT, JSON.stringify({
    level: 4, totalXp: 321, lifetimeVolume: 600, currentStreak: 5, lastWorkoutDate: today, str: 14.5, end: 12,
    unlockedBadges: ['first_step'], pushQuestsCompleted: 0, completedToday: { chest_vanguard: ['ch_1'] },
    activeSession: { ch_2: 2, ch_3: 0 }, hasCompletedOnboarding: true, playerName: 'Old', targetArchetype: 'Athlete',
  }));
  const p = await loadGame();
  assert.deepEqual([p.level, p.totalXp, p.currentStreak, p.str, p.playerName], [4, 321, 5, 14.5, 'Old']);
  assert.equal(p.exercisesCompleted, 12);
  assert.deepEqual(p.completedToday, { chest_vanguard: ['ch_1'] });
  assert.equal(p.activeSession.ch_2.length, 2);
  assert.equal(p.activeSession.ch_3, undefined);
  assert.deepEqual(p.history, []);
});

test('wrongly typed fields fall back without losing the rest', () => {
  const p = normalizeSave({ level: 'x', totalXp: null, completedToday: [], unlockedBadges: {}, str: 30 }, TODAY);
  assert.deepEqual([p.level, p.totalXp, p.completedToday, p.unlockedBadges, p.str], [1, 0, {}, [], 30]);
});

test('sets survive a reload before the first workout of the day is logged', async () => {
  disk.set(SLOT, JSON.stringify({ lastWorkoutDate: addDays(toDateKey(), -1), currentStreak: 2 }));
  await updateGame((p) => game.saveSets(p, 'ch_1', SETS.slice(0, 1)));
  assert.deepEqual((await loadGame()).activeSession, { ch_1: SETS.slice(0, 1) });
});

test('day-scoped state clears on a new day', () => {
  const p = game.completeExercise(player(), exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY);
  const next = normalizeSave(JSON.parse(JSON.stringify(game.saveSets(p, 'ch_2', SETS))), addDays(TODAY, 1));
  assert.deepEqual([next.completedToday, next.activeSession, next.questBoosts], [{}, {}, {}]);
  assert.equal(next.history.length, 1);
});

test('shields refill each Monday', () => {
  const spent = { ...player(), restTokens: 0 };
  assert.equal(normalizeSave(spent, addDays(TODAY, 4)).restTokens, 0); // Sunday
  assert.equal(normalizeSave(spent, addDays(TODAY, 5)).restTokens, 3); // Monday
});

test('a corrupt save is backed up, and an unreadable one is never overwritten', async (t) => {
  t.mock.method(console, 'error', () => {});
  disk.set(SLOT, '{broken');
  assert.equal((await loadGame()).level, 1);
  assert.equal(disk.get('@player_save_data_corrupt'), '{broken');

  const real = JSON.stringify({ level: 9 });
  disk.set(SLOT, real);
  failReads = true;
  await assert.rejects(loadGame());
  await assert.rejects(updateGame((p) => p));
  assert.equal(disk.get(SLOT), real);
  failReads = false;
  failWrites = true;
  await assert.rejects(updateGame((p) => p));
  failWrites = false;
  assert.equal((await updateGame((p) => p)).level, 9); // the queue recovers
});

test('overlapping updates are all kept', async () => {
  await Promise.all(Array.from({ length: 20 }, () => updateGame((p) => ({ ...p, totalXp: p.totalXp + 1 }))));
  assert.equal((await loadGame()).totalXp, 20);
});

test('an exercise pays once a day, across double taps and overlapping quests', () => {
  const once = game.completeExercise(player(), exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY);
  assert.equal(once.totalXp, 130);
  assert.equal(once.lifetimeVolume, 50 * 10 + 60 * 8 + 60 * 6);
  assert.ok(once.unlockedBadges.includes('first_step'));
  assert.equal(game.completeExercise(once, exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY), once);
  assert.equal(game.completeExercise(once, exercise('ch_1'), quest('push_day_alpha'), SETS, TODAY), once);
  assert.ok(!game.pickExercises(once, quest('push_day_alpha')).some((e) => e.id === 'ch_1'));
});

test('the boost holds for a whole quest, then rewards stop at the goal', () => {
  let p = player();
  const xp = ofMuscle('Chest').slice(0, 6).map((ex) => {
    p = game.completeExercise(p, ex, quest('chest_vanguard'), SETS, TODAY);
    return p.history.at(-1).xp;
  });
  assert.deepEqual(xp, [130, 130, 130, 130, 130, 0]);
  assert.ok(game.getQuestBoost(p, quest('push_day_alpha'), TODAY) < 1.5);
});

test('levelling up grants the promised strength', () => {
  const p = game.completeExercise(player({ totalXp: 499 }), exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY);
  assert.deepEqual([p.level, p.totalXp, p.str], [2, 129, 11.5]);
});

test('archetype and streak bonuses', () => {
  const streak = { currentStreak: 2, lastWorkoutDate: addDays(TODAY, -1), targetArchetype: 'Juggernaut' };
  const strength = EXERCISES.find((e) => e.muscleGroup === 'Chest' && e.attributeFocus === 'STR');
  const p = game.completeExercise(player(streak), strength, quest('chest_vanguard'), SETS, TODAY);
  assert.equal(p.currentStreak, 3);
  assert.equal(p.totalXp, Math.floor(100 * 1.3 * 1.2 * 1.1));
  assert.equal(p.str, 10.6);
});

test('streaks survive shields but not missed days', () => {
  const day = (n) => addDays(TODAY, n);
  const base = { currentStreak: 4, lastWorkoutDate: day(-2) };
  assert.equal(game.getLiveStreak(player(base), TODAY), 0);
  assert.equal(game.getLiveStreak(player({ ...base, restDaysUsed: [day(-1)] }), TODAY), 4);
  // Shielding after a missed day must not revive a dead streak
  assert.equal(game.getLiveStreak(player({ ...base, lastWorkoutDate: day(-3), restDaysUsed: [day(-1)] }), TODAY), 0);

  const train = (p) => game.completeExercise(p, exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY).currentStreak;
  assert.equal(train(player(base)), 1);
  assert.equal(train(player({ ...base, restDaysUsed: [day(-1)] })), 5);
  assert.deepEqual(
    game.getStreakDates(player({ currentStreak: 2, lastWorkoutDate: TODAY, restDaysUsed: [day(-1)] }), TODAY),
    [TODAY, day(-2)]
  );
});

test('shields only spend when they protect something', () => {
  const alive = player({ currentStreak: 2, lastWorkoutDate: addDays(TODAY, -1) });
  const status = (p) => game.getShieldStatus(p, TODAY);
  assert.equal(status(player()), 'no-streak');
  assert.equal(status({ ...alive, lastWorkoutDate: TODAY }), 'trained');
  assert.equal(status({ ...alive, restTokens: 0 }), 'empty');

  const shielded = game.activateShield(alive, TODAY);
  assert.deepEqual([shielded.restTokens, status(shielded)], [2, 'active']);
  assert.equal(game.activateShield(shielded, TODAY), shielded);

  const trained = game.completeExercise(shielded, exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY);
  assert.deepEqual([trained.restTokens, trained.restDaysUsed, trained.currentStreak], [3, [], 3]);

  const tenth = player({ currentStreak: 2, lastWorkoutDate: addDays(TODAY, -1), restDaysUsed: Array(9).fill('2026-01-01') });
  assert.ok(game.activateShield(tenth, TODAY).unlockedBadges.includes('tactician'));
});

test('rotation treats every group trained that day as just trained', () => {
  const yesterday = addDays(TODAY, -1);
  assert.ok(getMuscleFreshness('Back', { Chest: yesterday }, TODAY) > 1);
  const everything = { Chest: yesterday, Back: yesterday, Legs: yesterday };
  for (const muscle of ['Chest', 'Back', 'Legs']) assert.ok(getMuscleFreshness(muscle, everything, TODAY) < 1);
  assert.equal(getMuscleFreshness('Back', {}, TODAY), 1);
});

test('half-finished exercises stay on the board', () => {
  const p = game.saveSets(player(), 'ch_20', SETS.slice(0, 1));
  assert.equal(game.pickExercises(p, quest('full_body_omega'))[0].id, 'ch_20');
});

test('records and set input', () => {
  const first = game.completeExercise(player(), exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY);
  assert.equal(game.getReward(player(), first, 'ch_1').personalBest, null);
  assert.deepEqual(game.getBestSet(first, 'ch_1'), { weight: 60, reps: 8 });

  const tomorrow = normalizeSave(first, addDays(TODAY, 1));
  const heavier = game.completeExercise(tomorrow, exercise('ch_1'), quest('chest_vanguard'), [{ weight: 65, reps: 3 }], addDays(TODAY, 1));
  const reward = game.getReward(tomorrow, heavier, 'ch_1');
  assert.deepEqual(reward.personalBest, { weight: 65, reps: 3 });
  assert.equal(reward.xp, heavier.history.at(-1).xp);
  assert.deepEqual(game.getReward(heavier, heavier, 'ch_1'), { xp: 0, levelsGained: 0, newBadges: [], personalBest: null });

  assert.equal(game.parseInRange('72,5', 0, 100), 72.5);
  for (const bad of ['', ' ', 'abc', '-1', '101', '1.2.3']) assert.ok(Number.isNaN(game.parseInRange(bad, 0, 100)), bad);
});

test('the same exercise under two muscles counts once', () => {
  const once = game.completeExercise(player(), exercise('bk_7'), quest('pull_day_beta'), SETS, TODAY);
  assert.equal(game.completeExercise(once, exercise('bi_20'), quest('bicep_initiative'), SETS, TODAY), once);
  assert.deepEqual(game.getBestSet(once, 'bi_20'), { weight: 60, reps: 8 });
  for (const q of QUESTS) {
    const names = game.getQuestPool(player(), q).map((e) => e.name);
    assert.equal(new Set(names).size, names.length, q.id);
  }
  assert.ok(!game.getQuestPool(once, quest('pull_day_beta')).some((e) => e.name === 'Chin-Ups'));
  const started = game.saveSets(player(), 'bi_20', SETS.slice(0, 1));
  assert.equal(game.getQuestPool(started, quest('pull_day_beta'))[0].id, 'bi_20');
});

test('deleting a log entry removes its record and volume but keeps the XP', () => {
  const p = game.completeExercise(player(), exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY);
  const after = game.deleteEntry(p, p.history[0]);
  assert.deepEqual([after.history, after.lifetimeVolume, after.totalXp, after.currentStreak], [[], 0, p.totalXp, 1]);
  assert.equal(game.getBestSet(after, 'ch_1'), null);
  assert.equal(game.completeExercise(after, exercise('ch_1'), quest('chest_vanguard'), SETS, TODAY), after);
  assert.equal(game.deleteEntry(after, p.history[0]), after);
});

test('the licence shown in the app matches the LICENSE file', () => {
  const { LICENSE_PARAGRAPHS } = require('../src/data/license.ts');
  const flat = (text) => text.replace(/\s+/g, ' ').trim();
  assert.equal(flat(LICENSE_PARAGRAPHS.join(' ')), flat(fs.readFileSync('LICENSE', 'utf8')));
});

test('every exercise has its own GIF and at least one main muscle', () => {
  assert.deepEqual(Object.keys(EXERCISE_MEDIA).sort(), EXERCISES.map((e) => e.id).sort());
  for (const [id, media] of Object.entries(EXERCISE_MEDIA)) {
    assert.ok(media.main.length > 0, id);
    assert.ok(!media.help.some((muscle) => media.main.includes(muscle)), id);
  }
});
