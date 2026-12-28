import type { AccentColorId, ThemePreference } from '@/core/types';

export const palette = {
  dark: {
    bg: '#101418',
    surface: '#181E24',
    card: '#212930',
    border: '#2C353E',
    text: '#F4F1EA',
    muted: '#9AA3AD',
    accent: '#E2A14A',
    accentSoft: '#3A2E1C',
    success: '#3DDC97',
    danger: '#E36A6A',
    overlay: 'rgba(8, 10, 12, 0.72)',
  },
  amoled: {
    bg: '#000000',
    surface: '#0A0A0A',
    card: '#141414',
    border: '#242424',
    text: '#F5F5F5',
    muted: '#A3A3A3',
    accent: '#E2A14A',
    accentSoft: '#2A2114',
    success: '#3DDC97',
    danger: '#E36A6A',
    overlay: 'rgba(0, 0, 0, 0.78)',
  },
  light: {
    bg: '#F6F3EE',
    surface: '#FFFFFF',
    card: '#EFEAE3',
    border: '#DDD6CC',
    text: '#1B1F24',
    muted: '#66707A',
    accent: '#B5792A',
    accentSoft: '#F3E4CC',
    success: '#1F9D6A',
    danger: '#C44747',
    overlay: 'rgba(20, 16, 12, 0.45)',
  },
} as const;

export type ThemeScheme = 'light' | 'dark' | 'amoled';
export type ThemeColors = {
  bg: string;
  surface: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  success: string;
  danger: string;
  overlay: string;
};

export const ACCENTS: Record<
  AccentColorId,
  { color: string; onAccent: string; soft: Record<ThemeScheme, string> }
> = {
  golden: { color: '#E2A14A', onAccent: '#1B1F24', soft: { light: '#F3E4CC', dark: '#3A2E1C', amoled: '#2A2114' } },
  red: { color: '#E53935', onAccent: '#FFFFFF', soft: { light: '#F8D4D3', dark: '#3A1C1C', amoled: '#2A1212' } },
  blue: { color: '#1E88E5', onAccent: '#FFFFFF', soft: { light: '#D4E8F8', dark: '#1A2C3A', amoled: '#101C28' } },
  green: { color: '#43A047', onAccent: '#FFFFFF', soft: { light: '#D7EED8', dark: '#1C3320', amoled: '#122016' } },
  yellow: { color: '#FDD835', onAccent: '#1B1F24', soft: { light: '#F8F0C4', dark: '#3A3418', amoled: '#242010' } },
  silver: { color: '#B0BEC5', onAccent: '#1B1F24', soft: { light: '#E4EAED', dark: '#2A3136', amoled: '#1A1E20' } },
  purple: { color: '#8E24AA', onAccent: '#FFFFFF', soft: { light: '#EBD4F1', dark: '#321A38', amoled: '#221226' } },
  magenta: { color: '#D81B60', onAccent: '#FFFFFF', soft: { light: '#F6D0DE', dark: '#3A1A28', amoled: '#261018' } },
  cyan: { color: '#00ACC1', onAccent: '#FFFFFF', soft: { light: '#CDEFF3', dark: '#163338', amoled: '#0E2226' } },
  orange: { color: '#FB8C00', onAccent: '#1B1F24', soft: { light: '#F8E2C4', dark: '#3A2A14', amoled: '#261C0E' } },
};

export function resolveScheme(
  preference: ThemePreference,
  system: string | null | undefined,
  hour: number,
): ThemeScheme {
  if (preference === 'light') return 'light';
  if (preference === 'dark') return 'dark';
  if (preference === 'amoled') return 'amoled';
  if (preference === 'dayNight') return hour >= 6 && hour < 18 ? 'light' : 'amoled';
  return system === 'light' ? 'light' : 'amoled';
}

export const ACCENT_LABELS: Record<AccentColorId, string> = {
  golden: 'Golden',
  red: 'Red',
  blue: 'Blue',
  green: 'Green',
  yellow: 'Yellow',
  silver: 'Silver',
  purple: 'Purple',
  magenta: 'Magenta',
  cyan: 'Cyan',
  orange: 'Orange',
};
