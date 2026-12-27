import React from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import SaveErrorScreen from '../../src/components/SaveErrorScreen';
import { EXERCISES, QUESTS } from '../../src/data/codex';
import { usePlayer } from '../../src/hooks/usePlayer';
import { addDays } from '../../src/utils/dates';
import { formatSet, isTimedHold } from '../../src/utils/progression';
import { HistoryEntry } from '../../src/utils/storage';

const groupByDay = (history: HistoryEntry[]) => {
  const days: { title: string; data: HistoryEntry[] }[] = [];
  for (const entry of [...history].reverse()) {
    const current = days[days.length - 1];
    if (current?.title === entry.date) current.data.push(entry);
    else days.push({ title: entry.date, data: [entry] });
  }
  return days;
};

export default function HistoryScreen() {
  const { player, today, failed, reload } = usePlayer();

  if (failed) return <SaveErrorScreen onRetry={reload} />;
  if (!player) return <View style={styles.container} />;

  const dayLabel = (date: string) =>
    date === today ? 'TODAY' : date === addDays(today, -1) ? 'YESTERDAY' : date;

  return (
    <SectionList
      style={styles.container}
      contentContainerStyle={styles.content}
      sections={groupByDay(player.history)}
      keyExtractor={(entry) => `${entry.date}-${entry.exerciseId}`}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={<Text style={styles.title}>Training Log</Text>}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="barbell-outline" size={48} color="#71717a" />
          <Text style={styles.emptyText}>Exercises you finish will be listed here.</Text>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={styles.dayRow}>
          <Text style={styles.day}>{dayLabel(section.title)}</Text>
          <Text style={styles.dayXp}>+{section.data.reduce((sum, entry) => sum + entry.xp, 0)} XP</Text>
        </View>
      )}
      renderItem={({ item }) => {
        const exercise = EXERCISES.find((ex) => ex.id === item.exerciseId);
        const quest = QUESTS.find((q) => q.id === item.questId);
        const sets = item.sets.filter((set) => set.reps > 0);
        return (
          <View style={[styles.card, { borderLeftColor: quest?.color ?? '#10b981' }]}>
            <Text style={styles.name}>{exercise?.name ?? 'Unknown exercise'}</Text>
            <Text style={styles.quest}>{quest?.title}</Text>
            {exercise && sets.length > 0 && (
              <Text style={styles.sets}>{sets.map((set) => formatSet(set, isTimedHold(exercise))).join('   ')}</Text>
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090b' },
  content: { padding: 16, paddingTop: 20, paddingBottom: 40 },
  title: { color: 'white', fontSize: 34, fontFamily: 'CyberpunkFont', marginBottom: 10 },
  empty: { alignItems: 'center', marginTop: 80, gap: 16 },
  emptyText: { color: '#a1a1aa', fontSize: 14, textAlign: 'center' },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  day: { color: '#a1a1aa', fontSize: 12, letterSpacing: 2, fontFamily: 'SpaceMono' },
  dayXp: { color: '#10b981', fontSize: 12, fontFamily: 'SpaceMono' },
  card: { backgroundColor: '#18181b', borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: '#27272a', borderLeftWidth: 4 },
  name: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  quest: { color: '#a1a1aa', fontSize: 11, marginTop: 2 },
  sets: { color: '#d4d4d8', fontSize: 12, fontFamily: 'SpaceMono', marginTop: 8 },
});
