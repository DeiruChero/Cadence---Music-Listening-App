export type CadenceWidgetVariant = 'simple' | 'advanced' | 'queue';

export type CadenceWidgetProps = {
  variant: CadenceWidgetVariant;
  title: string;
  artist: string;
  playing: boolean;
  favorite: boolean;
  artworkUri: string;
  background: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  chip: string;
  divider: string;
  iconDir: string;
  showArt: boolean;
  showPlaylist: boolean;
  showFavorite: boolean;
  showSeek: boolean;
  queueName: string;
  queueIndex: number;
  queueCount: number;
  queueOffset: number;
  queueJson: string;
  labelsJson?: string;
};

export type CadenceWidgetEnvironment = {
  colorScheme?: 'light' | 'dark';
  widgetWidth?: number;
  widgetHeight?: number;
};

export type CadenceActionsProps = {
  playing: boolean;
  favorite: boolean;
  background: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  chip: string;
  iconDir: string;
  labelsJson?: string;
};

export const WIDGET_LABELS = [
  'Pause',
  'Play',
  'Previous',
  'Next',
  'Favourite',
  'Add to playlist',
  'Back 10 seconds',
  'Forward 10 seconds',
  'Current Queue',
  'Queue is empty',
  'Show earlier songs',
  'Now playing',
  'Show more songs',
  'Search songs',
  'Shuffle all',
  'Resume playback',
  'Search',
];

export function defaultCadenceWidgetProps(variant: CadenceWidgetVariant): CadenceWidgetProps {
  return {
    variant,
    title: 'Cadence',
    artist: 'Nothing playing',
    playing: false,
    favorite: false,
    artworkUri: '',
    background: '#101418E6',
    text: '#F4F1EA',
    muted: '#9AA3AD',
    accent: '#E2A14A',
    onAccent: '#1B1F24',
    chip: '#FFFFFF1F',
    divider: '#FFFFFF1A',
    iconDir: '',
    showArt: true,
    showPlaylist: variant !== 'simple',
    showFavorite: variant !== 'simple',
    showSeek: false,
    queueName: 'Current Queue',
    queueIndex: 0,
    queueCount: 0,
    queueOffset: 0,
    queueJson: '[]',
  };
}
