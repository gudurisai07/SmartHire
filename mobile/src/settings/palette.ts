import { colors } from '@/constants/theme';

/** Light (Sandal & Navy) and Dark (Midnight Navy & Sandal) palettes with Orange (#F38C2B) accent. */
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
  background: '#101933',
  surface: '#1B274A',
  surfaceAlt: '#243463',
  text: '#FAF3E6',
  textMuted: '#E7D7BA',
  line: '#314273',
  accent: '#F38C2B',
  accentSoft: '#2B2B3F',
  onAccent: '#1B274A',
  danger: '#FF8DA4',
  dangerSoft: '#3A1F2E',
  success: '#45E0A8',
  successSoft: '#15342C',
  statusBarStyle: 'light' as const,
};

export function paletteFor(darkMode: boolean): Palette {
  return darkMode ? darkPalette : lightPalette;
}
