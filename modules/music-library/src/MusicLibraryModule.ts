import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { NativeAudioTrack } from './MusicLibrary.types';

declare class MusicLibraryModule extends NativeModule {
  getAudioTracks(): Promise<NativeAudioTrack[]>;
  getTrackArtwork?(trackId: string): Promise<string | null>;
  getPlaybackEnvironment?(): {
    volume: number;
    maxVolume: number;
    muted: boolean;
    inCall: boolean;
  };
  getTrackLyrics?(trackId: string): Promise<string | null>;
  setCustomArtwork?(trackId: string, sourceUri: string): Promise<string | null>;
  clearCustomArtwork?(trackId: string): void;
  saveImageToGallery?(sourceUri: string): Promise<boolean>;
  getAudioOutputs?(): string;
  attachEqualizer?(sessionId: number): string;
  applyEqualizer?(configJson: string): void;
  shareTracks?(uris: string[]): void;
}

export default requireOptionalNativeModule<MusicLibraryModule>('MusicLibrary');
