import { BADGES } from '../data/codex';
import { PlayerData } from './storage';

export const awardBadges = (player: PlayerData): PlayerData => {
  const earned = BADGES.filter(({ id, requirement: { field, value } }) => {
    const current = player[field];
    return !player.unlockedBadges.includes(id) && (Array.isArray(current) ? current.length : current) >= value;
  });
  return earned.length === 0
    ? player
    : { ...player, unlockedBadges: [...player.unlockedBadges, ...earned.map((b) => b.id)] };
};
