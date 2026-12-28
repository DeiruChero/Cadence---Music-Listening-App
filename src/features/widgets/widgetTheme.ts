import { Appearance } from 'react-native';

import type { Track, WidgetThemePreference } from '@/core/types';
import { artworkRevision, loadTrackArtwork } from '@/features/library/artwork';

import MusicLibrary from '../../../modules/music-library';

export type WidgetPalette = {
  background: string;
  text: string;
  muted: string;
  chip: string;
  divider: string;
  accent?: string;
  onAccent?: string;
};

const LIGHT: WidgetPalette = { background: '#F6F3EE', text: '#1B1F24', muted: '#66707A', chip: '#1B1F2414', divider: '#1B1F241A' };
const DARK: WidgetPalette = { background: '#101418', text: '#F4F1EA', muted: '#A7AFB8', chip: '#FFFFFF1F', divider: '#FFFFFF1A' };

const colorCache = new Map<string, Promise<string | null>>();

export function loadArtworkColor(track: Track | null): Promise<string | null> {
  if (!track || !MusicLibrary?.getArtworkColor) {
    return Promise.resolve(null);
  }
  const key = `${track.id}:${artworkRevision()}`;
  const cached = colorCache.get(key);
  if (cached) {
    return cached;
  }
  const next = loadTrackArtwork(track.id, track.artworkUri)
    .then((uri) => (uri ? (MusicLibrary?.getArtworkColor?.(uri) ?? null) : null))
    .catch(() => null);
  if (colorCache.size > 40) {
    colorCache.clear();
  }
  colorCache.set(key, next);
  return next;
}

function toHsl(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  const r = ((value >> 16) & 255) / 255;
  const g = ((value >> 8) & 255) / 255;
  const b = (value & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) {
    return [0, 0, l];
  }
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, g, b].map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

// Keeps the artwork's hue while fixing lightness so text stays readable.
function artworkPalette(color: string): WidgetPalette {
  const [h, s, l] = toHsl(color);
  const saturation = Math.min(s, 0.6);
  if (l > 0.68) {
    const background = fromHsl(h, saturation, 0.9);
    const text = fromHsl(h, saturation * 0.6, 0.12);
    return {
      background,
      text,
      muted: fromHsl(h, saturation * 0.4, 0.36),
      chip: `${text}14`,
      divider: `${text}1A`,
      accent: fromHsl(h, Math.min(s, 0.75), 0.34),
      onAccent: '#FFFFFF',
    };
  }
  return {
    background: fromHsl(h, saturation, 0.16),
    text: fromHsl(h, saturation * 0.5, 0.95),
    muted: fromHsl(h, saturation * 0.4, 0.74),
    chip: '#FFFFFF1F',
    divider: '#FFFFFF1A',
    accent: fromHsl(h, Math.min(Math.max(s, s > 0.1 ? 0.45 : 0), 0.8), 0.72),
    onAccent: fromHsl(h, saturation, 0.12),
  };
}

export function widgetPalette(theme: WidgetThemePreference, artworkColor: string | null): WidgetPalette {
  if (theme === 'album') {
    return artworkColor ? artworkPalette(artworkColor) : DARK;
  }
  const systemDark = Appearance.getColorScheme() !== 'light';
  return theme === 'dark' || (theme === 'system' && systemDark) ? DARK : LIGHT;
}
