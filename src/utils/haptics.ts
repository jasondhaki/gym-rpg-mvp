import * as Haptics from 'expo-haptics';

// Fire-and-forget: a missing vibration motor must never block a save or navigation.
const ignore = () => {};
export const buzz = {
  light: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore); },
  medium: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(ignore); },
  heavy: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(ignore); },
  success: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore); },
  error: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(ignore); },
};
