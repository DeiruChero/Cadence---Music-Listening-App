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
  shareTracks?(uris: string[]): void;
}

export default requireOptionalNativeModule<MusicLibraryModule>('MusicLibrary');
