export type NativeAudioTrack = {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  albumId: string;
  artistId: string;
  durationMs: number;
  trackNumber: number;
  year: number;
  folderPath: string;
  folderName: string;
  filename: string;
  artworkUri: string | null;
  genre: string;
  dateAdded: number;
};
