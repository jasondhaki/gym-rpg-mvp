import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import SaveErrorScreen from '../../src/components/SaveErrorScreen';
import { usePlayer } from '../../src/hooks/usePlayer';
import { addDays, mondayOf, toDateKey } from '../../src/utils/dates';
import { buzz } from '../../src/utils/haptics';
import {
  activateShield, getLiveStreak, getRequiredXp, getShieldStatus, getStreakDates, ShieldStatus, STREAK_BONUS_DAYS,
} from '../../src/utils/progression';
import { updateGame } from '../../src/utils/storage';
import LevelUpModal from '../../src/components/LevelUpModal';
import { BADGES } from '../../src/data/codex';

const ARCHETYPE_INFO: Record<string, { title: string; tagline: string; icon: any; color: string }> = {
  Aesthetic: { title: 'AESTHETIC', tagline: 'Hypertrophy & Symmetry', icon: 'body', color: '#a855f7' },
  Juggernaut: { title: 'JUGGERNAUT', tagline: 'Raw Power & Mass', icon: 'barbell', color: '#ef4444' },
  Athlete: { title: 'ATHLETE', tagline: 'Endurance & Agility', icon: 'flash', color: '#3b82f6' },
};

const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const SHIELD_LABEL: Record<ShieldStatus, string> = {
  ready: 'ACTIVATE 24H STREAK PROTECTOR',
  active: 'SHIELD ACTIVE TODAY',
  trained: 'STREAK ALREADY SAFE TODAY',
  'no-streak': 'NO STREAK TO PROTECT YET',
  empty: 'REFILLS ON MONDAY',
};

const BioTile = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.bioTile}>
    <Text style={styles.bioTileLabel}>{label}</Text>
    <Text style={styles.bioTileValue}>{value}</Text>
  </View>
);

const getRankDetails = (level: number) => {
  if (level < 10) return { title: 'ROOKIE LIFTER', icon: 'shield-half-outline', color: '#a1a1aa', border: '#3f3f46', glow: 0 };
  if (level < 25) return { title: 'IRON WARRIOR', icon: 'shield', color: '#94a3b8', border: '#64748b', glow: 0.2 };
  if (level < 50) return { title: 'STEEL VANGUARD', icon: 'shield-checkmark', color: '#fbbf24', border: '#b45309', glow: 0.5 };
  return { title: 'APEX TITAN', icon: 'diamond', color: '#10b981', border: '#047857', glow: 0.8 };
};

const StatBar = ({ iconName, current, max, color }: { iconName: any, current: number, max: number, color: string }) => {
  const fillPercentage = Math.min((current / max) * 100, 100);
  return (
    <View style={styles.statRow}>
      <View style={styles.iconWrapper}>
        <Ionicons name={iconName} size={22} color={color} />
      </View>
      <View style={styles.statTrack}>
        <View style={[styles.statFill, { width: `${fillPercentage}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
};

const DetailedStatBar = ({ label, current, max, color }: { label: string, current: number, max: number, color: string }) => {
  const fillPercentage = Math.min((current / max) * 100, 100);
  return (
    <View style={styles.detailedStatContainer}>
      <View style={styles.detailedStatHeader}>
        <Text style={[styles.detailedStatLabel, { color }]}>{label}</Text>
        <Text style={styles.detailedStatNumbers}>{current} <Text style={{color: '#71717a'}}>/ {max}</Text></Text>
      </View>
      <View style={styles.statTrack}>
        <View style={[styles.statFill, { width: `${fillPercentage}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
};

export default function HubScreen() {
  const router = useRouter();
  const { player, today, failed, reload } = usePlayer();

  const [levelsGained, setLevelsGained] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [showAttributesModal, setShowAttributesModal] = useState(false);
  const lastSeenLevel = useRef<number | null>(null);

  const level = player?.level;
  useEffect(() => {
    if (level === undefined) return;
    if (lastSeenLevel.current !== null && level > lastSeenLevel.current) {
      setLevelsGained(level - lastSeenLevel.current);
      setShowLevelUp(true);
    }
    lastSeenLevel.current = level;
  }, [level]);

  const needsOnboarding = player !== null && !player.hasCompletedOnboarding;
  useEffect(() => {
    if (needsOnboarding) router.replace('/onboarding');
  }, [needsOnboarding, router]);

  const handleShield = async () => {
    try {
      await updateGame((save) => activateShield(save, toDateKey()));
      buzz.success();
    } catch (e) {
      console.error('Could not save the rest shield.', e);
      buzz.error();
    }
    await reload();
  };

  if (failed) return <SaveErrorScreen onRetry={reload} />;
  if (!player || needsOnboarding) return <View style={styles.loadingContainer} />;

  const currentRealtimeStreak = getLiveStreak(player, today);
  const isMultiplierActive = currentRealtimeStreak >= STREAK_BONUS_DAYS;
  const streakDates = getStreakDates(player, today);
  const shieldStatus = getShieldStatus(player, today);
  const monday = mondayOf(today);

  const requiredXP = getRequiredXp(player.level);
  const xpPercentage = Math.min((player.totalXp / requiredXP) * 100, 100);

  const rankInfo = getRankDetails(player.level);
  const strMax = Math.max(100, Math.ceil((player.str || 10) / 100) * 100);
  const endMax = Math.max(100, Math.ceil((player.end || 10) / 100) * 100);
  const volMax = Math.max(10000, Math.ceil((player.lifetimeVolume || 0) / 10000) * 10000);
  const heightM = (player.height || 175) / 100;
  const bmi = heightM > 0 ? (player.weight || 70) / (heightM * heightM) : 0;
  const archetypeInfo = player.targetArchetype ? ARCHETYPE_INFO[player.targetArchetype] : null;

  return (
    <View style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        <View style={styles.header}>
          <View style={[styles.avatarCircle, { borderColor: rankInfo.border, shadowColor: rankInfo.color, shadowOpacity: rankInfo.glow, elevation: rankInfo.glow > 0 ? 10 : 0 }]}>
            <Ionicons name={rankInfo.icon as any} size={40} color={rankInfo.color} />
          </View>
          <View style={styles.headerText}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.username} numberOfLines={1}>{player.playerName}</Text>
              {isMultiplierActive && (
                <View style={styles.globalMultiplierBadge}>
                  <Ionicons name="flame" size={14} color="#09090b" />
                  <Text style={styles.globalMultiplierText}>1.2x XP</Text>
                </View>
              )}
            </View>
            <Text style={[styles.rank, { color: rankInfo.color }]}>{rankInfo.title}</Text>
          </View>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.levelRow}>
            <Text style={styles.levelText}>Level {player.level}</Text>
            <Text style={styles.xpText}>{player.totalXp} / {requiredXP} XP</Text>
          </View>
          <View style={styles.xpBarBackground}>
            <View style={[styles.xpBarFill, { width: `${xpPercentage}%` }]} />
          </View>
        </View>

        <View style={styles.restCard}>
          <View style={styles.restHeader}>
            <View>
              <Text style={styles.restTitle}>REST SHIELDS</Text>
              <Text style={styles.restSubtext}>{player.restTokens} CHARGES REMAINING</Text>
            </View>
            <Ionicons name="shield-checkmark" size={32} color={player.restTokens > 0 ? "#3b82f6" : "#3f3f46"} />
          </View>
          <TouchableOpacity 
            activeOpacity={0.7}
            style={[styles.useTokenButton, shieldStatus !== 'ready' && { opacity: 0.6 }]}
            onPress={handleShield}
            disabled={shieldStatus !== 'ready'}
            accessibilityRole="button"
          >
            <Text style={styles.useTokenText}>{SHIELD_LABEL[shieldStatus]}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.trophyCard}>
          <Text style={styles.sectionTitle}>MEDAL CASE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 20 }}>
            {BADGES.map((badge) => {
              const isUnlocked = player.unlockedBadges?.includes(badge.id);
              return (
                <View key={badge.id} style={[styles.badgeContainer, !isUnlocked && styles.badgeLocked]}>
                  <View style={[styles.badgeIconWrapper, isUnlocked ? { backgroundColor: badge.color + '20', borderColor: badge.color } : styles.badgeIconLocked]}>
                    <Ionicons name={badge.icon as any} size={32} color={isUnlocked ? badge.color : '#3f3f46'} />
                  </View>
                  <Text style={[styles.badgeName, !isUnlocked && styles.badgeNameLocked]} numberOfLines={1}>{badge.name}</Text>
                  <Text style={styles.badgeDesc} numberOfLines={3}>{badge.description}</Text>
                </View>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.streakCard}>
          <View style={styles.streakHeaderRow}>
            <Text style={styles.sectionTitleWithoutMargin}>SYSTEM UPTIME</Text>
            <Text style={[styles.streakCountText, { color: currentRealtimeStreak > 0 ? '#10b981' : '#71717a' }]}>
              {currentRealtimeStreak} DAY STREAK
            </Text>
          </View>
          
          <View style={styles.weekRow}>
            {WEEK_DAYS.map((dayName, index) => {
              const date = addDays(monday, index);
              const active = streakDates.includes(date);
              const resting = player.restDaysUsed.includes(date);
              return (
                <View key={index} style={[
                    styles.dayNode, 
                    active && styles.dayNodeActive,
                    resting && styles.dayNodeResting // Blue color takes visual priority
                ]}>
                  <Text style={[
                      styles.dayText, 
                      active && styles.dayTextActive,
                      resting && styles.dayTextResting
                  ]}>{dayName}</Text>
                </View>
              );
            })}
          </View>
          
          <Text style={styles.streakSubtext}>
            {isMultiplierActive ? 'XP Boost ACTIVE. Shield prevents streak loss.' : `Multiplier starts at ${STREAK_BONUS_DAYS} days.`}
          </Text>
        </View>

        <TouchableOpacity 
          style={styles.attributesCard} 
          activeOpacity={0.8}
          onPress={() => setShowAttributesModal(true)}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <Text style={styles.sectionTitleWithoutMargin}>COMBAT ATTRIBUTES</Text>
            <Ionicons name="scan-outline" size={20} color="#71717a" />
          </View>
          <StatBar iconName="barbell" current={player.str || 10} max={strMax} color="#ef4444" />
          <StatBar iconName="heart-half" current={player.end || 10} max={endMax} color="#3b82f6" />
          <StatBar iconName="layers" current={player.lifetimeVolume || 0} max={volMax} color="#10b981" />
          <StatBar iconName="flame" current={currentRealtimeStreak} max={30} color="#eab308" />
        </TouchableOpacity>
        
        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={showAttributesModal} transparent={true} animationType="slide" onRequestClose={() => setShowAttributesModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.detailedModalCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.modalTitleText}>CHARACTER SHEET</Text>
              <Ionicons name="analytics" size={24} color="#10b981" />
            </View>

            {archetypeInfo && (
              <View style={[styles.archetypeBanner, { borderColor: archetypeInfo.color }]}>
                <View style={[styles.archetypeIconBox, { backgroundColor: archetypeInfo.color + '20' }]}>
                  <Ionicons name={archetypeInfo.icon} size={22} color={archetypeInfo.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.archetypeTitle, { color: archetypeInfo.color }]}>{archetypeInfo.title}</Text>
                  <Text style={styles.archetypeTagline}>{archetypeInfo.tagline}</Text>
                </View>
              </View>
            )}

            <View style={styles.bioRow}>
              <BioTile label="AGE" value={`${player.age || '--'}`} />
              <BioTile label="WEIGHT" value={`${player.weight || '--'} kg`} />
              <BioTile label="HEIGHT" value={`${player.height || '--'} cm`} />
              <BioTile label="BMI" value={bmi > 0 ? bmi.toFixed(1) : '--'} />
            </View>

            <DetailedStatBar label="STRENGTH" current={player.str || 10} max={strMax} color="#ef4444" />
            <DetailedStatBar label="ENDURANCE" current={player.end || 10} max={endMax} color="#3b82f6" />
            <DetailedStatBar label="LIFETIME VOLUME" current={player.lifetimeVolume || 0} max={volMax} color="#10b981" />
            <DetailedStatBar label="CONSISTENCY" current={currentRealtimeStreak} max={30} color="#eab308" />
            <TouchableOpacity
              style={styles.editProfileButton}
              accessibilityRole="button"
              onPress={() => { setShowAttributesModal(false); router.push('/onboarding'); }}
            >
              <Text style={styles.editProfileText}>EDIT PROFILE</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setShowAttributesModal(false)}>
              <Text style={styles.closeModalText}>CLOSE DATABANK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <LevelUpModal isVisible={showLevelUp} newLevel={player.level} levelsGained={levelsGained} onClose={() => setShowLevelUp(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#09090b' },
  loadingContainer: { flex: 1, backgroundColor: '#09090b' },
  container: { flex: 1, padding: 20, paddingTop: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 40 },
  avatarCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#18181b', borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginRight: 16, shadowOffset: { width: 0, height: 0 }, shadowRadius: 15 },
  headerText: { flex: 1 },
  username: { flexShrink: 1, color: 'white', fontSize: 28, fontWeight: 'bold' },
  rank: { fontSize: 16, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4, fontFamily: 'CyberpunkFont' },
  globalMultiplierBadge: { backgroundColor: '#10b981', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginLeft: 12 },
  globalMultiplierText: { color: '#09090b', fontWeight: 'bold', fontSize: 12, marginLeft: 4, fontFamily: 'monospace' },
  statsCard: { backgroundColor: '#18181b', borderRadius: 16, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: '#27272a' },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  levelText: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  xpText: { color: '#a1a1aa', fontSize: 14, fontWeight: '500', fontFamily: 'monospace' },
  xpBarBackground: { height: 12, backgroundColor: '#27272a', borderRadius: 6, overflow: 'hidden' },
  xpBarFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 6 }, 
  restCard: { backgroundColor: '#18181b', borderRadius: 16, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#27272a' },
  restHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  restTitle: { color: '#71717a', fontSize: 12, letterSpacing: 3, fontWeight: 'bold', fontFamily: 'monospace' },
  restSubtext: { color: 'white', fontSize: 16, fontWeight: 'bold', marginTop: 4 },
  useTokenButton: { backgroundColor: '#1e1b4b', paddingVertical: 12, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#3b82f6' },
  useTokenText: { color: '#3b82f6', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
  trophyCard: { backgroundColor: '#18181b', borderRadius: 16, paddingVertical: 20, paddingLeft: 20, marginBottom: 20, borderWidth: 1, borderColor: '#27272a' },
  badgeContainer: { width: 120, marginRight: 16, alignItems: 'center' },
  badgeLocked: { opacity: 0.75 },
  badgeIconWrapper: { width: 70, height: 70, borderRadius: 35, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  badgeIconLocked: { backgroundColor: '#09090b', borderColor: '#27272a', borderStyle: 'dashed' },
  badgeName: { color: 'white', fontSize: 14, fontWeight: 'bold', fontFamily: 'CyberpunkFont', textAlign: 'center', marginBottom: 4 },
  badgeNameLocked: { color: '#71717a' },
  badgeDesc: { color: '#a1a1aa', fontSize: 10, textAlign: 'center', lineHeight: 14 },
  streakCard: { backgroundColor: '#18181b', borderRadius: 16, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#27272a' },
  streakHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  streakCountText: { fontSize: 16, fontWeight: 'bold', fontFamily: 'CyberpunkFont' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  dayNode: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#111113', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#3f3f46' },
  dayNodeActive: { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10b981', shadowColor: '#10b981', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 5 },
  dayNodeResting: { backgroundColor: 'rgba(59, 130, 246, 0.15)', borderColor: '#3b82f6', shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 5 },
  dayText: { color: '#71717a', fontSize: 14, fontWeight: 'bold', fontFamily: 'monospace' },
  dayTextActive: { color: '#10b981' },
  dayTextResting: { color: '#3b82f6' },
  streakSubtext: { color: '#a1a1aa', fontSize: 12, fontStyle: 'italic', textAlign: 'center' },
  attributesCard: { backgroundColor: '#18181b', borderRadius: 16, padding: 20, marginBottom: 10, borderWidth: 1, borderColor: '#27272a' },
  sectionTitle: { color: '#71717a', fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 20, fontFamily: 'monospace', fontWeight: 'bold' },
  sectionTitleWithoutMargin: { color: '#71717a', fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, fontFamily: 'monospace', fontWeight: 'bold' },
  statRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  iconWrapper: { width: 30, alignItems: 'center', justifyContent: 'center' },
  statTrack: { flex: 1, height: 8, backgroundColor: '#27272a', borderRadius: 4, marginHorizontal: 12, overflow: 'hidden' },
  statFill: { height: '100%', borderRadius: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(9, 9, 11, 0.9)', justifyContent: 'flex-end' },
  detailedModalCard: { backgroundColor: '#18181b', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 30, paddingBottom: 50, borderWidth: 1, borderColor: '#27272a', borderBottomWidth: 0 },
  modalTitleText: { color: 'white', fontSize: 24, fontWeight: 'bold', fontFamily: 'CyberpunkFont', letterSpacing: 1 },
  archetypeBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#09090b', borderRadius: 14, padding: 14, borderWidth: 1, marginBottom: 16 },
  archetypeIconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  archetypeTitle: { fontSize: 14, fontWeight: 'bold', fontFamily: 'CyberpunkFont', letterSpacing: 1 },
  archetypeTagline: { color: '#71717a', fontSize: 11, marginTop: 2, fontFamily: 'monospace' },
  bioRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  bioTile: { flex: 1, backgroundColor: '#09090b', borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: '#27272a' },
  bioTileLabel: { color: '#71717a', fontSize: 8, fontWeight: 'bold', letterSpacing: 1, marginBottom: 4, fontFamily: 'monospace' },
  bioTileValue: { color: 'white', fontSize: 14, fontWeight: 'bold', fontFamily: 'monospace' },
  detailedStatContainer: { marginBottom: 24 },
  detailedStatHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 12 },
  detailedStatLabel: { fontSize: 14, fontWeight: 'bold', fontFamily: 'monospace', letterSpacing: 1 },
  detailedStatNumbers: { color: 'white', fontSize: 14, fontWeight: 'bold', fontFamily: 'monospace' },
  editProfileButton: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#3f3f46' },
  editProfileText: { color: '#d4d4d8', fontSize: 14, fontWeight: 'bold', letterSpacing: 2, fontFamily: 'monospace' },
  closeModalButton: { marginTop: 12, backgroundColor: 'rgba(16, 185, 129, 0.1)', paddingVertical: 15, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#10b981' },
  closeModalText: { color: '#10b981', fontSize: 14, fontWeight: 'bold', letterSpacing: 2, fontFamily: 'monospace' },
});