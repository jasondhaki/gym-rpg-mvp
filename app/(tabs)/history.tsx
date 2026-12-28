import React, { useState } from 'react';
import { Modal, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import SaveErrorScreen from '../../src/components/SaveErrorScreen';
import { EXERCISES, QUESTS } from '../../src/data/codex';
import { usePlayer } from '../../src/hooks/usePlayer';
import { addDays } from '../../src/utils/dates';
import { buzz } from '../../src/utils/haptics';
import { deleteEntry, formatSet, isTimedHold } from '../../src/utils/progression';
import { HistoryEntry, updateGame } from '../../src/utils/storage';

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
  const [toDelete, setToDelete] = useState<HistoryEntry | null>(null); // Kept while the dialog fades out
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  if (failed) return <SaveErrorScreen onRetry={reload} />;
  if (!player) return <View style={styles.container} />;

  const closeDialog = () => setIsDialogOpen(false);
  const handleDelete = async () => {
    if (!toDelete || !isDialogOpen) return;
    closeDialog();
    try {
      await updateGame((save) => deleteEntry(save, toDelete));
      buzz.medium();
    } catch (e) {
      console.error('Could not delete the log entry.', e);
      buzz.error();
    }
    await reload();
  };

  const dayLabel = (date: string) =>
    date === today ? 'TODAY' : date === addDays(today, -1) ? 'YESTERDAY' : date;

  return (
    <>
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
        const name = exercise?.name ?? 'Unknown exercise';
        const quest = QUESTS.find((q) => q.id === item.questId);
        const sets = item.sets.filter((set) => set.reps > 0);
        return (
          <View style={[styles.card, { borderLeftColor: quest?.color ?? '#10b981' }]}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{name}</Text>
              <TouchableOpacity onPress={() => { setToDelete(item); setIsDialogOpen(true); }} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Delete ${name}`}>
                <Ionicons name="trash-outline" size={18} color="#71717a" />
              </TouchableOpacity>
            </View>
            <Text style={styles.quest}>{quest?.title}</Text>
            {exercise && sets.length > 0 && (
              <Text style={styles.sets}>{sets.map((set) => formatSet(set, isTimedHold(exercise))).join('   ')}</Text>
            )}
          </View>
        );
      }}
    />
    <Modal visible={isDialogOpen} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={closeDialog}>
      <View style={styles.dialogOverlay}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.dialogIcon}>
            <Ionicons name="trash" size={26} color="#ef4444" />
          </View>
          <Text style={styles.dialogTitle}>DELETE ENTRY?</Text>
          <Text style={styles.dialogName}>{EXERCISES.find((ex) => ex.id === toDelete?.exerciseId)?.name ?? 'Unknown exercise'}</Text>
          <Text style={styles.dialogBody}>Its sets and any record they set are removed. You keep the XP.</Text>
          <View style={styles.dialogButtons}>
            <TouchableOpacity style={styles.dialogButton} onPress={closeDialog} accessibilityRole="button">
              <Text style={styles.dialogButtonText}>CANCEL</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.dialogButton, styles.dialogDelete]} onPress={handleDelete} accessibilityRole="button">
              <Text style={[styles.dialogButtonText, { color: '#ef4444' }]}>DELETE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
    </>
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
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1, color: 'white', fontSize: 16, fontWeight: 'bold' },
  quest: { color: '#a1a1aa', fontSize: 11, marginTop: 2 },
  dialogOverlay: { flex: 1, backgroundColor: 'rgba(9, 9, 11, 0.9)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 400, backgroundColor: '#18181b', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#27272a' },
  dialogIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderWidth: 1, borderColor: '#ef4444', marginBottom: 16 },
  dialogTitle: { color: 'white', fontSize: 22, fontFamily: 'CyberpunkFont', letterSpacing: 1, textAlign: 'center' },
  dialogName: { color: '#d4d4d8', fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginTop: 10 },
  dialogBody: { color: '#a1a1aa', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 6, marginBottom: 24 },
  dialogButtons: { alignSelf: 'stretch', flexDirection: 'row', gap: 12 },
  dialogButton: { flex: 1, paddingVertical: 15, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#3f3f46' },
  dialogDelete: { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444' },
  dialogButtonText: { color: '#d4d4d8', fontSize: 14, fontWeight: 'bold', letterSpacing: 2, fontFamily: 'monospace' },
  sets: { color: '#d4d4d8', fontSize: 12, fontFamily: 'SpaceMono', marginTop: 8 },
});
