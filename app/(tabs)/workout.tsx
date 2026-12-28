import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import SaveErrorScreen from '../../src/components/SaveErrorScreen';
import { QUESTS } from '../../src/data/codex';
import { usePlayer } from '../../src/hooks/usePlayer';
import { getQuestBoost, QUEST_GOAL } from '../../src/utils/progression';

export default function QuestBoardScreen() {
  const router = useRouter();
  const { player, today, failed, reload } = usePlayer();

  if (failed) return <SaveErrorScreen onRetry={reload} />;
  if (!player) return <View style={styles.safeArea} />;

  // Older saves with no archetype see every quest
  const archetype = player.targetArchetype;
  const quests = archetype ? QUESTS.filter((q) => q.archetypes.includes(archetype)) : QUESTS;

  return (
    <View style={styles.safeArea}>
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        
        <View style={styles.header}>
          <Text style={styles.subtitle}>TARGET LOG</Text>
          <Text style={styles.title}>Daily Quests</Text>
        </View>

        <View style={styles.grid}>
          {quests.map((quest) => {
            const doneCount = player.completedToday[quest.id]?.length ?? 0;
            const isCleared = doneCount >= QUEST_GOAL;
            const dynamicXp = getQuestBoost(player, quest, today);
            const isBoosted = dynamicXp > quest.xpMultiplier * 1.05;
            const isDiscouraged = dynamicXp < quest.xpMultiplier * 0.95;

            return (
              <TouchableOpacity 
                key={`${quest.id}-${isCleared}`} // Android won't redraw a changed border style on a reused view
                style={[styles.card, isCleared && styles.ghostCard]}
                activeOpacity={0.7}
                onPress={() => router.push(`/workout/${quest.id}`)}
                accessibilityRole="button"
              >
                {isCleared ? (
                  <View style={styles.clearedContent}>
                    <Ionicons name="checkmark-done" size={32} color="#71717a" />
                    <Text style={styles.clearedName} numberOfLines={2}>{quest.title}</Text>
                    <Text style={styles.ghostText}>CLEARED</Text>
                    <Text style={styles.questProgress}>TAP TO LOG MORE</Text>
                  </View>
                ) : (
                  <>
                    <View style={[
                      styles.iconContainer, 
                      { 
                        backgroundColor: (quest.color || '#10b981') + '15', 
                        borderColor: quest.color || '#10b981' 
                      }
                    ]}>
                      <Ionicons name={quest.icon as any} size={26} color={quest.color || '#10b981'} />
                    </View>
                    
                    <Text style={styles.questName} numberOfLines={2}>
                      {quest.title}
                    </Text>
                    {doneCount > 0 && <Text style={styles.questProgress}>{doneCount} / {QUEST_GOAL} DONE</Text>}
                    
                    <View style={[
                      styles.rewardPill,
                      {
                        backgroundColor: (quest.color || '#10b981') + '20',
                        borderColor: quest.color || '#10b981'
                      }
                    ]}>
                      {isBoosted && <Ionicons name="trending-up" size={11} color={quest.color || '#10b981'} style={styles.boostIcon} />}
                      {isDiscouraged && <Ionicons name="trending-down" size={11} color="#71717a" style={styles.boostIcon} />}
                      <Text style={[styles.rewardText, { color: isDiscouraged ? '#71717a' : (quest.color || '#10b981') }]}>
                        {dynamicXp.toFixed(1)}x XP BOOST
                      </Text>
                    </View>
                  </>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#09090b' },
  container: { flex: 1, padding: 16, paddingTop: 20 },
  
  header: { marginBottom: 30 },
  subtitle: { color: '#71717a', fontSize: 12, textTransform: 'uppercase', letterSpacing: 3, fontFamily: 'SpaceMono' },
  title: { color: 'white', fontSize: 34, fontFamily: 'CyberpunkFont', marginTop: 4 },
  
  grid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between',
  },
  
  card: { 
    width: '48%', 
    backgroundColor: '#18181b', 
    borderRadius: 24, 
    padding: 18, 
    borderWidth: 1, 
    borderColor: '#27272a',
    aspectRatio: 0.88, 
    justifyContent: 'space-between',
    marginBottom: 16
  },

  iconContainer: { 
    width: 52, 
    height: 52, 
    borderRadius: 14, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 1 
  },

  questName: { 
    color: 'white', 
    fontSize: 18, 
    lineHeight: 24,
    fontFamily: 'CyberpunkFont',
    marginTop: 8
  },

  questProgress: { color: '#a1a1aa', fontSize: 10, fontFamily: 'SpaceMono' },

  clearedName: { color: '#a1a1aa', fontSize: 14, fontFamily: 'CyberpunkFont', textAlign: 'center', marginTop: 8 },

  rewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1
  },

  boostIcon: {
    marginRight: 4,
  },

  rewardText: {
    fontSize: 10,
    fontWeight: 'bold',
    fontFamily: 'SpaceMono'
  },

  ghostCard: { 
    backgroundColor: 'transparent', 
    borderColor: '#18181b', 
    borderStyle: 'dashed', 
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center'
  },

  clearedContent: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },

  ghostText: { 
    color: '#71717a', 
    fontSize: 12, 
    fontWeight: 'bold', 
    marginTop: 8, 
    letterSpacing: 2, 
    fontFamily: 'SpaceMono' 
  }
});