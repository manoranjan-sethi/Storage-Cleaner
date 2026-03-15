// Dark-first design: deep navy/charcoal
export const COLORS = {
  background: '#0f172a',
  surface: '#1e293b',
  surfaceElevated: '#334155',
  card: '#1e293b',
  border: '#334155',
  text: '#f8fafc',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  tint: '#38bdf8',
  tintSecondary: '#818cf8',
  // Category colors for storage breakdown
  apps: '#f472b6',
  photos: '#a78bfa',
  videos: '#fb923c',
  audio: '#34d399',
  documents: '#60a5fa',
  downloads: '#fbbf24',
  cache: '#f87171',
  system: '#64748b',
  other: '#94a3b8',
  free: '#22c55e',
  used: '#ef4444',
} as const;

// For Themed.tsx (light/dark keys)
const tintColorLight = '#0ea5e9';
const tintColorDark = '#38bdf8';
export default {
  light: {
    text: COLORS.text,
    background: COLORS.background,
    tint: tintColorLight,
    tabIconDefault: COLORS.textMuted,
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: COLORS.text,
    background: COLORS.background,
    tint: tintColorDark,
    tabIconDefault: COLORS.textMuted,
    tabIconSelected: tintColorDark,
  },
};
