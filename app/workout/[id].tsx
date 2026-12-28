import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import NotFound from '../../src/components/NotFound';
import SaveErrorScreen from '../../src/components/SaveErrorScreen';
import { QUESTS, Exercise } from '../../src/data/codex';
import { usePlayer } from '../../src/hooks/usePlayer';
import { buzz } from '../../src/utils/haptics';
import { getDoneToday, getQuestBoost, getQuestPool, pickExercises, QUEST_GOAL, SETS_PER_EXERCISE } from '../../src/utils/progression';

export default function ActionChamberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { player, today, failed, reload } = usePlayer();

  const quest = QUESTS.find((q) => q.id === id);
  const [activeExercises, setActiveExercises] = useState<Exercise[] | null>(null);

  useEffect(() => {
    if (quest && player && !activeExercises) setActiveExercises(pickExercises(player, quest));
  }, [quest, player, activeExercises]);

  if (!quest) return <NotFound label="QUEST NOT FOUND" />;
  if (failed) return <SaveErrorScreen onRetry={reload} />;
  if (!player || !activeExercises) return <View style={styles.container} />;

  const completedCount = player.completedToday[quest.id]?.length ?? 0;
  const doneToday = getDoneToday(player);
  const availableOps = activeExercises.filter((ex) => !doneToday.includes(ex.id));

  const rerollExercise = (exerciseId: string) => {
    const pool = getQuestPool(player, quest).filter((ex) => !activeExercises.some((active) => active.name === ex.name));
    if (pool.length === 0) {
      buzz.error();
      return;
    }
    buzz.medium();
    const replacement = pool[Math.floor(Math.random() * pool.length)];
    setActiveExercises(activeExercises.map((ex) => (ex.id === exerciseId ? replacement : ex)));
  };

  const fullPool = getQuestPool(player, quest);
  const isShowingAll = availableOps.length >= fullPool.length;

  const progressWidth = Math.min((completedCount / QUEST_GOAL) * 100, 100);
  const dynamicXp = getQuestBoost(player, quest, today);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        
        {/* NAV BAR */}
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Close quest">
            <Ionicons name="close" size={28} color="white" />
          </TouchableOpacity>
          <View style={[styles.xpBadge, { borderColor: quest.color, backgroundColor: quest.color + '20' }]}>
            <Text style={[styles.xpText, { color: quest.color }]}>{dynamicXp.toFixed(1)}x XP BOOST</Text>
          </View>
        </View>

        {/* HERO IMAGE */}
        <View style={styles.heroContainer}>
          <View style={[styles.imageContainer, { borderColor: '#27272a' }]}>
            <Image source={quest.imagePath} style={styles.exerciseImage} resizeMode="cover" />
          </View>
        </View>

        {/* QUEST DATA & PROGRESS */}
        <View style={styles.dataContainer}>
          <Text style={styles.questTitle}>{quest.title}</Text>
          
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>CATEGORY OBJECTIVE</Text>
            <Text style={styles.progressValue}>{Math.min(completedCount, QUEST_GOAL)} / {QUEST_GOAL}</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressWidth}%`, backgroundColor: quest.color }]} />
          </View>

          {completedCount >= QUEST_GOAL && (
            <View style={[styles.successBadge, { borderColor: quest.color }]}>
              <Ionicons name="checkmark-done" size={16} color={quest.color} />
              <Text style={[styles.successText, { color: quest.color }]}>OBJECTIVE COMPLETE. EXTRA EXERCISES ARE LOGGED BUT EARN NO XP.</Text>
            </View>
          )}

          <View style={[styles.objectiveBox, { borderLeftColor: quest.color, marginTop: 15 }]}>
            <Text style={styles.objectiveLabel}>CURRENT MISSION</Text>
            <Text style={styles.objectiveValue}>{quest.description}</Text>
          </View>

          <Text style={styles.listHeader}>AVAILABLE OPERATIONS</Text>
          
          {availableOps.length > 0 ? (
            availableOps.map((ex, index) => (
              <View key={ex.id} style={styles.exerciseRow}>
                <TouchableOpacity 
                  style={styles.exerciseInfo} 
                  onPress={() => router.push({ 
                    pathname: "/exercise/[id]", 
                    params: { id: ex.id, questId: quest.id } 
                  })}
                  activeOpacity={0.6}
                >
                  <Text style={styles.exerciseNumber}>{index + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exerciseName}>{ex.name}</Text>
                    <Text style={[styles.exerciseTag, { color: quest.color }]}>{ex.muscleGroup.toUpperCase()}
                      {player.activeSession[ex.id] ? `  ·  ${player.activeSession[ex.id].length}/${SETS_PER_EXERCISE} SETS` : ''}
                    </Text>
                  </View>
                </TouchableOpacity>

                <Ionicons
                  name={ex.attributeFocus === 'STR' ? 'barbell' : 'heart-half'}
                  size={16}
                  color={ex.attributeFocus === 'STR' ? '#ef4444' : '#3b82f6'}
                  style={styles.attributeIcon}
                />
                {!isShowingAll && (
                  <TouchableOpacity onPress={() => rerollExercise(ex.id)} style={styles.rerollButton} accessibilityRole="button" accessibilityLabel={`Swap ${ex.name} for another exercise`}>
                    <Ionicons name="refresh" size={20} color="#a1a1aa" />
                  </TouchableOpacity>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="flash" size={50} color="#3f3f46" />
              <Text style={styles.emptyStateText}>ALL CODEX ENTRIES EXHAUSTED</Text>
            </View>
          )}
          {!isShowingAll && (
            <TouchableOpacity style={styles.showAllButton} onPress={() => setActiveExercises(fullPool)} accessibilityRole="button">
              <Text style={styles.showAllText}>SHOW ALL {fullPool.length} EXERCISES</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090b' },
  navBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#18181b', alignItems: 'center', justifyContent: 'center' },
  xpBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  xpText: { fontWeight: 'bold', fontSize: 14, fontFamily: 'monospace' },
  heroContainer: { padding: 20, marginTop: 10 },
  imageContainer: { width: '100%', aspectRatio: 1, backgroundColor: '#18181b', borderRadius: 32, borderWidth: 1, overflow: 'hidden' },
  exerciseImage: { width: '100%', height: '100%' },
  dataContainer: { paddingHorizontal: 20 },
  questTitle: { color: 'white', fontSize: 36, marginBottom: 20, fontFamily: 'CyberpunkFont' },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 },
  progressLabel: { color: '#71717a', fontSize: 10, letterSpacing: 2, fontFamily: 'monospace' },
  progressValue: { color: 'white', fontSize: 14, fontWeight: 'bold', fontFamily: 'monospace' },
  progressBarBg: { height: 6, backgroundColor: '#18181b', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 3 },
  successBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111113', padding: 12, borderRadius: 12, borderWidth: 1, marginTop: 15, gap: 8 },
  successText: { flex: 1, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace', letterSpacing: 1 },
  objectiveBox: { backgroundColor: '#18181b', padding: 20, borderRadius: 16, borderLeftWidth: 4, borderWidth: 1, borderColor: '#27272a', marginBottom: 30 },
  objectiveLabel: { color: '#71717a', fontSize: 12, letterSpacing: 2, marginBottom: 8, fontFamily: 'monospace' },
  objectiveValue: { color: 'white', fontSize: 16, fontWeight: '600', lineHeight: 24 },
  showAllButton: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#3f3f46', marginTop: 6 },
  showAllText: { color: '#d4d4d8', fontSize: 12, fontWeight: 'bold', letterSpacing: 1, fontFamily: 'monospace' },
  listHeader: { color: '#a1a1aa', fontSize: 12, letterSpacing: 3, marginBottom: 15, fontWeight: 'bold', fontFamily: 'monospace' },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#111113', padding: 16, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#18181b' },
  exerciseInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  exerciseNumber: { color: '#71717a', fontSize: 18, fontWeight: 'bold', marginRight: 15, width: 25 },
  exerciseName: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  exerciseTag: { fontSize: 10, fontWeight: 'bold', marginTop: 2, fontFamily: 'monospace' },
  attributeIcon: { marginLeft: 10 },
  rerollButton: { padding: 8, backgroundColor: '#18181b', borderRadius: 8, marginLeft: 10 },
  emptyState: { alignItems: 'center', marginTop: 40, paddingBottom: 40 },
  emptyStateText: { color: '#71717a', marginTop: 15, fontFamily: 'monospace', letterSpacing: 2, fontSize: 10 }
});