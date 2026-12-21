import { colors } from '@/constants/theme';

/** Light and dark palettes sharing the SmartHire brand identity. */
export type Palette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  line: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  statusBarStyle: 'dark' | 'light';
};

export const lightPalette: Palette = {
  background: colors.background,
  surface: colors.paper,
  surfaceAlt: colors.limeSoft,
  text: colors.midnight,
  textMuted: colors.muted,
  line: colors.line,
  accent: colors.green,
  accentSoft: colors.limeSoft,
  onAccent: colors.white,
  danger: colors.danger,
  dangerSoft: colors.dangerSoft,
  success: colors.success,
  successSoft: colors.successSoft,
  statusBarStyle: 'dark' as const,
};

export const darkPalette: Palette = {
  background: '#0b1020',
  surface: '#161c33',
  surfaceAlt: '#1d2540',
  text: '#f0f2fb',
  textMuted: '#9aa3c0',
  line: '#2a3352',
  accent: '#8b92ff',
  accentSoft: '#232a4d',
  onAccent: '#0b1020',
  danger: '#e58a97',
  dangerSoft: '#33202a',
  success: '#5ecfa4',
  successSoft: '#16302b',
  statusBarStyle: 'light' as const,
};

export function paletteFor(darkMode: boolean): Palette {
  return darkMode ? darkPalette : lightPalette;
}
