import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Animated, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import NotFound from '../../src/components/NotFound';
import SaveErrorScreen from '../../src/components/SaveErrorScreen';
import { QUESTS, EXERCISES, BADGES, Exercise, Quest } from '../../src/data/codex';
import { EXERCISE_MEDIA } from '../../src/data/exerciseMedia';
import { usePlayer } from '../../src/hooks/usePlayer';
import { toDateKey } from '../../src/utils/dates';
import { buzz } from '../../src/utils/haptics';
import {
  completeExercise, formatSet, getBestSet, getDoneToday, getLastEntry, getReward, isTimedHold, parseInRange,
  Reward, saveSets, SETS_PER_EXERCISE,
} from '../../src/utils/progression';
import { PlayerData, SetEntry, updateGame } from '../../src/utils/storage';

const AUTO_REST_SECONDS = 60;
const MAX_WEIGHT = 1000;
const MAX_REPS = 999;

export default function ExerciseDetailScreen() {
  const { id, questId } = useLocalSearchParams<{ id: string; questId: string }>();
  const { player, failed, reload } = usePlayer();

  const exercise = EXERCISES.find((ex) => ex.id === id);
  const quest = QUESTS.find((q) => q.id === questId);

  if (!exercise || !quest) return <NotFound label="EXERCISE NOT FOUND" />;
  if (failed && !player) return <SaveErrorScreen onRetry={reload} />;
  if (!player) return <View style={styles.container} />;
  return <ExerciseSession key={exercise.id} exercise={exercise} quest={quest} player={player} />;
}

function ExerciseSession({ exercise, quest, player }: { exercise: Exercise; quest: Quest; player: PlayerData }) {
  const router = useRouter();
  const timed = isTimedHold(exercise);
  const media = EXERCISE_MEDIA[exercise.id];
  const lastEntry = getLastEntry(player, exercise.id);
  const bestSet = getBestSet(player, exercise.id);

  // Starts from the saved session, so leaving mid-exercise loses nothing
  const [sets, setSets] = useState<SetEntry[]>(() => player.activeSession[exercise.id] ?? []);
  const [weightText, setWeightText] = useState(() => {
    const previous = sets[sets.length - 1] ?? lastEntry?.sets[0];
    return previous && previous.weight > 0 ? String(previous.weight) : '';
  });
  const [repsText, setRepsText] = useState(() => {
    const previous = sets[sets.length - 1] ?? lastEntry?.sets[0];
    return previous && previous.reps > 0 ? String(previous.reps) : timed ? '30' : '10';
  });
  const [reward, setReward] = useState<Reward | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const isSyncing = useRef(false);
  const lastPressAt = useRef(0);
  const scrollRef = useRef<ScrollView>(null);

  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerGlow = useRef(new Animated.Value(0)).current;
  const setProgressBar = useRef(new Animated.Value(sets.length / SETS_PER_EXERCISE)).current;

  useEffect(() => {
    Animated.timing(setProgressBar, {
      toValue: sets.length / SETS_PER_EXERCISE,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [sets.length, setProgressBar]);

  // Counts down to a fixed end time, so it stays right after the app is backgrounded
  useEffect(() => {
    if (restEndsAt === null) return;
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(timerGlow, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(timerGlow, { toValue: 0, duration: 500, useNativeDriver: true }),
      ])
    );
    glow.start();
    // A sleeping phone pauses the countdown, so the buzz at the end would never come
    activateKeepAwakeAsync('rest').catch(() => {});
    const interval = setInterval(() => {
      const secondsLeft = Math.ceil((restEndsAt - Date.now()) / 1000);
      setTimeLeft(Math.max(0, secondsLeft));
      if (secondsLeft <= 0) {
        setRestEndsAt(null);
        buzz.error();
      }
    }, 250);
    return () => {
      clearInterval(interval);
      deactivateKeepAwake('rest').catch(() => {});
      glow.stop();
    };
  }, [restEndsAt, timerGlow]);

  const startTimer = (seconds: number) => {
    setTimeLeft(seconds);
    setRestEndsAt(Date.now() + seconds * 1000);
  };

  const weight = weightText.trim() === '' ? 0 : parseInRange(weightText, 0, MAX_WEIGHT);
  const reps = parseInRange(repsText, 1, MAX_REPS);
  const isInputValid = !Number.isNaN(weight) && Number.isInteger(reps);

  const isDoneToday = getDoneToday(player).includes(exercise.id);
  const isFinalStep = sets.length >= SETS_PER_EXERCISE;

  const changeSets = (next: SetEntry[]) => {
    setSets(next);
    updateGame((save) => saveSets(save, exercise.id, next))
      .then(() => setSaveFailed(false))
      .catch(() => setSaveFailed(true));
  };

  const handleCompleteSet = () => {
    if (!isInputValid) {
      buzz.error();
      return;
    }
    const next = [...sets, { weight, reps }];
    changeSets(next);
    buzz.medium();
    if (next.length < SETS_PER_EXERCISE) startTimer(AUTO_REST_SECONDS);
    else setRestEndsAt(null);
  };

  const handleUndoSet = () => {
    buzz.light();
    setRestEndsAt(null);
    changeSets(sets.slice(0, -1));
  };

  const handleSyncProgress = async () => {
    if (isSyncing.current) return;
    isSyncing.current = true;
    try {
      let before = player;
      const after = await updateGame((save) => {
        before = save;
        return completeExercise(save, exercise, quest, sets, toDateKey());
      });
      setSaveFailed(false);
      setRestEndsAt(null);
      setReward(getReward(before, after, exercise.id));
      scrollRef.current?.scrollTo({ y: 0 }); // The reward shows at the top
      buzz.success();
    } catch {
      setSaveFailed(true);
      buzz.error();
    } finally {
      isSyncing.current = false;
    }
  };

  const [action, actionLabel] =
    reward || isDoneToday ? [() => router.back(), 'RETURN TO QUEST']
    : isFinalStep ? [handleSyncProgress, 'FINISH EXERCISE']
    : [handleCompleteSet, `COMPLETE SET ${sets.length + 1}`];
  // The button changes meaning in place, so a double tap would trigger the next action too
  const handleAction = () => {
    const now = Date.now();
    if (now - lastPressAt.current < 500) return;
    lastPressAt.current = now;
    action();
  };
  const isFilled = isFinalStep || !!reward || isDoneToday;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back to quest"><Ionicons name="chevron-down" size={32} color="white" /></TouchableOpacity>
        <View><Text style={styles.headerTitle}>EXERCISE INTEL</Text><Text style={styles.headerSubtitle}>{quest.title.toUpperCase()}</Text></View>
        <View style={{ width: 44 }} /> 
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {reward && (
          <View style={[styles.rewardBox, { borderColor: quest.color }]} accessibilityLiveRegion="polite">
            <Text style={[styles.rewardXp, { color: quest.color }]}>+{reward.xp} XP</Text>
            {reward.levelsGained > 0 && <Text style={styles.rewardLine}>LEVEL UP</Text>}
            {reward.personalBest && <Text style={styles.rewardLine}>NEW RECORD: {formatSet(reward.personalBest, timed)}</Text>}
            {BADGES.filter((badge) => reward.newBadges.includes(badge.id)).map((badge) => (
              <Text key={badge.id} style={styles.rewardLine}>MEDAL UNLOCKED: {badge.name}</Text>
            ))}
          </View>
        )}
        <View style={styles.imageBox}>
          <Image source={media.gif} style={styles.image} resizeMode="contain" accessibilityLabel={`${exercise.name} demonstration`} />
          <View style={[styles.cornerTopLeft, { borderColor: quest.color }]} />
          <View style={[styles.cornerBottomRight, { borderColor: quest.color }]} />
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.title}>{exercise.name}</Text>

          <View style={[
            styles.attributeBadge,
            exercise.attributeFocus === 'STR' ? styles.attributeBadgeStr : styles.attributeBadgeEnd,
          ]}>
            <Ionicons
              name={exercise.attributeFocus === 'STR' ? 'barbell' : 'heart-half'}
              size={12}
              color={exercise.attributeFocus === 'STR' ? '#ef4444' : '#3b82f6'}
            />
            <Text style={[
              styles.attributeBadgeText,
              { color: exercise.attributeFocus === 'STR' ? '#ef4444' : '#3b82f6' },
            ]}>
              TRAINS {exercise.attributeFocus === 'STR' ? 'STRENGTH' : 'ENDURANCE'}
            </Text>
          </View>

          <View style={styles.muscleBox}>
            <View style={styles.muscleRow}>
              <View style={[styles.muscleDot, { backgroundColor: '#10b981' }]} />
              <Text style={styles.muscleLabel}>MAIN</Text>
              <Text style={styles.muscleText}>{media.main.join(', ')}</Text>
            </View>
            {media.help.length > 0 && (
              <View style={styles.muscleRow}>
                <View style={[styles.muscleDot, { backgroundColor: '#17694f' }]} />
                <Text style={styles.muscleLabel}>ALSO WORKS</Text>
                <Text style={styles.muscleText}>{media.help.join(', ')}</Text>
              </View>
            )}
          </View>

          <View style={styles.setTrackerContainer}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="layers-outline" size={14} color="#71717a" />
              <Text style={[styles.sectionLabel, { color: '#71717a' }]}>SET PROGRESS</Text>
              <Text style={styles.setCountText}>{sets.length} / {SETS_PER_EXERCISE}</Text>
            </View>
            <View style={styles.progressBarTrack}>
              <Animated.View style={[
                styles.progressBarFill, 
                { width: setProgressBar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: quest.color }
              ]} />
            </View>

            {sets.map((set, index) => (
              <View key={index} style={styles.setRow}>
                <Text style={styles.setRowLabel}>SET {index + 1}</Text>
                <Text style={styles.setRowValue}>{set.reps > 0 ? formatSet(set, timed) : 'DONE'}</Text>
                {index === sets.length - 1 && !reward && !isDoneToday && (
                  <TouchableOpacity onPress={handleUndoSet} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Undo set ${index + 1}`}>
                    <Ionicons name="arrow-undo" size={18} color="#a1a1aa" />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            {!isFinalStep && !reward && !isDoneToday && (
              <>
                <View style={styles.inputRow}>
                  <View style={styles.inputCard}>
                    <Text style={styles.inputLabel}>WEIGHT (KG)</Text>
                    <TextInput
                      style={styles.input}
                      value={weightText}
                      onChangeText={setWeightText}
                      placeholder="Bodyweight"
                      placeholderTextColor="#71717a"
                      keyboardType="decimal-pad"
                      maxLength={6}
                      selectTextOnFocus
                      accessibilityLabel="Weight in kilograms. Leave empty for bodyweight"
                    />
                  </View>
                  <View style={styles.inputCard}>
                    <Text style={styles.inputLabel}>{timed ? 'SECONDS' : 'REPS'}</Text>
                    <TextInput
                      style={styles.input}
                      value={repsText}
                      onChangeText={setRepsText}
                      keyboardType="number-pad"
                      maxLength={3}
                      selectTextOnFocus
                      accessibilityLabel={timed ? 'Seconds held' : 'Repetitions'}
                    />
                  </View>
                </View>
                {!isInputValid && (
                  <Text style={styles.errorText}>
                    Enter a weight up to {MAX_WEIGHT} kg and at least 1 {timed ? 'second' : 'rep'}.
                  </Text>
                )}
              </>
            )}

            {lastEntry && !reward && (
              <Text style={styles.previousText}>
                LAST {lastEntry.sets.filter((set) => set.reps > 0).map((set) => formatSet(set, timed)).join(', ') || '--'}
                {bestSet ? `\nBEST ${formatSet(bestSet, timed)}` : ''}
              </Text>
            )}
            {saveFailed && <Text style={styles.errorText}>Could not save to this phone. Free up some storage, then try again.</Text>}
          </View>

          {isDoneToday && !reward && (
            <Text style={styles.previousText}>Already logged today. It can earn XP again tomorrow.</Text>
          )}

          {!reward && !isDoneToday && <View style={styles.timerSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="hourglass-outline" size={16} color="#71717a" />
              <Text style={[styles.sectionLabel, { color: '#71717a' }]}>REST TIMERS</Text>
            </View>
            {restEndsAt !== null ? (
              <Animated.View style={[styles.activeTimerBox, { opacity: timerGlow.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }]}>
                <Text style={styles.timerCountdown}>{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</Text>
                <TouchableOpacity onPress={() => setRestEndsAt(null)} style={styles.abortButton}><Text style={styles.abortText}>ABORT</Text></TouchableOpacity>
              </Animated.View>
            ) : (
              <View style={styles.timerOptions}>
                {[60, 90, 120].map((sec) => (
                  <TouchableOpacity key={sec} style={styles.timerBtn} onPress={() => startTimer(sec)}>
                    <Text style={styles.timerBtnText}>{sec}S</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>}

          <View style={styles.divider} />
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="construct-outline" size={18} color={quest.color} />
            <Text style={[styles.sectionLabel, { color: quest.color }]}>EXECUTION PROTOCOL</Text>
          </View>

          {exercise.instructions.map((step, index) => (
            <View key={index} style={styles.stepRow}>
              <View style={[styles.stepNumberCircle, { backgroundColor: quest.color + '40' }]}><Text style={[styles.stepNumber, { color: quest.color }]}>{index + 1}</Text></View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={[
          styles.doneButton,
          { backgroundColor: isFilled ? quest.color : '#18181b' },
          !isFilled && { borderWidth: 1, borderColor: quest.color },
        ]}
        onPress={handleAction}
        accessibilityRole="button"
      >
        <Text style={[styles.doneButtonText, { color: isFilled ? '#09090b' : quest.color }]}>{actionLabel}</Text>
      </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090b' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 10 },
  headerTitle: { color: '#71717a', fontSize: 10, letterSpacing: 4, fontFamily: 'monospace', textAlign: 'center' },
  headerSubtitle: { color: '#a1a1aa', fontSize: 9, letterSpacing: 1, fontFamily: 'monospace', textAlign: 'center' },
  scrollContent: { paddingBottom: 30 },
  imageBox: { width: '86%', aspectRatio: 1, alignSelf: 'center', backgroundColor: '#111113', borderRadius: 24, padding: 6, marginVertical: 14, borderWidth: 1, borderColor: '#18181b' },
  image: { width: '100%', height: '100%', borderRadius: 18 },
  cornerTopLeft: { position: 'absolute', top: -1, left: -1, width: 20, height: 20, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 24 },
  cornerBottomRight: { position: 'absolute', bottom: -1, right: -1, width: 20, height: 20, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 24 },
  infoSection: { paddingHorizontal: 25 },
  title: { color: 'white', fontSize: 28, fontFamily: 'CyberpunkFont', marginBottom: 10 },
  attributeBadge: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, marginBottom: 20 },
  attributeBadgeStr: { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444' },
  attributeBadgeEnd: { backgroundColor: 'rgba(59, 130, 246, 0.1)', borderColor: '#3b82f6' },
  attributeBadgeText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 1, fontFamily: 'monospace' },
  muscleBox: { gap: 8, marginBottom: 22 },
  muscleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muscleDot: { width: 10, height: 10, borderRadius: 5 },
  muscleLabel: { color: '#a1a1aa', fontSize: 11, letterSpacing: 1, fontFamily: 'monospace', width: 84 },
  muscleText: { color: 'white', fontSize: 14, fontWeight: 'bold', flex: 1 },
  setTrackerContainer: { marginBottom: 25 },
  setCountText: { color: 'white', fontSize: 12, fontWeight: 'bold', fontFamily: 'monospace', marginLeft: 'auto' },
  progressBarTrack: { height: 8, backgroundColor: '#18181b', borderRadius: 4, marginTop: 10, borderWidth: 1, borderColor: '#27272a', overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 4 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  setRowLabel: { color: '#a1a1aa', fontSize: 12, fontFamily: 'monospace' },
  setRowValue: { color: 'white', fontSize: 14, fontWeight: 'bold', fontFamily: 'monospace', flex: 1 },
  inputRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  inputCard: { flex: 1, backgroundColor: '#18181b', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#27272a' },
  inputLabel: { color: '#a1a1aa', fontSize: 10, fontWeight: 'bold', letterSpacing: 1, fontFamily: 'monospace' },
  input: { color: 'white', fontSize: 20, fontWeight: 'bold', paddingVertical: 6, minWidth: 0 },
  previousText: { color: '#a1a1aa', fontSize: 12, lineHeight: 18, fontFamily: 'monospace', marginTop: 12 },
  errorText: { color: '#f87171', fontSize: 12, marginTop: 10 },
  rewardBox: { borderWidth: 1, borderRadius: 16, backgroundColor: '#111113', padding: 20, alignItems: 'center', gap: 6, marginHorizontal: 25, marginTop: 14 },
  rewardXp: { fontSize: 32, fontFamily: 'CyberpunkFont' },
  rewardLine: { color: 'white', fontSize: 13, fontWeight: 'bold', textAlign: 'center' },
  timerSection: { marginBottom: 25, backgroundColor: '#111113', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#18181b' },
  timerOptions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  timerBtn: { flex: 1, paddingVertical: 10, backgroundColor: '#18181b', borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#27272a' },
  timerBtnText: { color: '#71717a', fontSize: 12, fontWeight: 'bold', fontFamily: 'monospace' },
  activeTimerBox: { marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10 },
  timerCountdown: { color: '#fbbf24', fontSize: 32, fontWeight: 'bold', fontFamily: 'monospace' },
  abortButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4, borderWidth: 1, borderColor: '#ef4444' },
  abortText: { color: '#ef4444', fontSize: 10, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#18181b', marginBottom: 25 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 8 },
  sectionLabel: { fontSize: 11, letterSpacing: 2, fontWeight: 'bold', fontFamily: 'monospace' },
  stepRow: { flexDirection: 'row', marginBottom: 20, alignItems: 'flex-start' },
  stepNumberCircle: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  stepNumber: { fontSize: 11, fontWeight: 'bold' },
  stepText: { color: '#a1a1aa', fontSize: 14, lineHeight: 20, flex: 1 },
  doneButton: { marginHorizontal: 25, marginVertical: 12, paddingVertical: 20, borderRadius: 16, alignItems: 'center', elevation: 5 },
  doneButtonText: { fontSize: 16, letterSpacing: 2, fontFamily: 'CyberpunkFont' }
});
