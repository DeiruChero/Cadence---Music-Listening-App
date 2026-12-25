export type CadenceWidgetProps = {
  title: string;
  artist: string;
  playing: boolean;
  favorite: boolean;
  artworkUri: string;
  background: string;
  text: string;
  muted: string;
  showArt: boolean;
  showPlaylist: boolean;
  showFavorite: boolean;
  showSeek: boolean;
  queueText: string;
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
};
