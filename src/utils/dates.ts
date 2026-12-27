// Calendar days are stored as local YYYY-MM-DD keys, which also sort correctly
// as plain strings. Built by hand because locale output varies by device.
export const toDateKey = (date: Date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const fromDateKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (key: string, days: number): string => {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};

// Rounded so a 23h or 25h daylight-saving day still counts as one day.
export const daysBetween = (earlier: string, later: string): number =>
  Math.round((fromDateKey(later).getTime() - fromDateKey(earlier).getTime()) / 86_400_000);

export const mondayOf = (key: string): string => addDays(key, -((fromDateKey(key).getDay() + 6) % 7));
