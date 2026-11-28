// All days are keyed by the device's local calendar date (YYYY-MM-DD).

export const dkey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const today0 = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export const dateLabel = (d: Date) => {
  const diff = Math.round((today0().getTime() - d.getTime()) / 864e5);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long' });
};

export const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export const longDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
export const weekdayShort = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short' });
export const weekdayNarrow = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'narrow' });
