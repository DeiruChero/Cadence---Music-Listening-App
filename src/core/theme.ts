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

export type ThemeColors = (typeof palette)['dark'] | (typeof palette)['light'];
