import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { toDateKey } from '../utils/dates';
import { loadGame, PlayerData } from '../utils/storage';

// The current save, reloaded whenever the screen gains focus or the app returns
// to the foreground, so a phone left open overnight shows the right day.
export function usePlayer() {
  const [state, setState] = useState<{ player: PlayerData | null; today: string; failed: boolean }>(
    () => ({ player: null, today: toDateKey(), failed: false })
  );

  const reload = useCallback(async () => {
    try {
      const player = await loadGame();
      setState({ player, today: toDateKey(), failed: false });
    } catch (e) {
      console.error('Could not read the save file.', e);
      setState((prev) => ({ ...prev, failed: true }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
      const subscription = AppState.addEventListener('change', (status) => {
        if (status === 'active') reload();
      });
      return () => subscription.remove();
    }, [reload])
  );

  return { ...state, reload };
}
