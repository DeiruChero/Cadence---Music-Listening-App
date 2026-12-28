import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { NativeAudioTrack } from './MusicLibrary.types';

declare class MusicLibraryModule extends NativeModule {
  getAudioTracks(): Promise<NativeAudioTrack[]>;
  getTrackArtwork?(trackId: string): Promise<string | null>;
  writeWidgetArtwork?(sourceUri: string, destinationUri: string, size: number): Promise<boolean>;
  getArtworkColor?(sourceUri: string): Promise<string | null>;
  setAppShortcuts?(search: string, shuffle: string, resume: string): void;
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
  startHeadsetMonitor?(): void;
  consumeHeadsetAction?(): string;
  updateLockScreenState?(stateJson: string): void;
  consumeLockScreenLaunch?(): boolean;
  ensureLockScreenAccess?(): boolean;
  isKeyguardLocked?(): boolean;
  setLockScreenWindow?(keepScreenOn: boolean, overLockScreen: boolean): void;
  leaveLockScreen?(): void;
  dismissLockScreen?(): void;
  attachEqualizer?(sessionId: number): string;
  applyEqualizer?(configJson: string): void;
  shareTracks?(uris: string[]): void;
  getTrackDetails?(trackId: string): Promise<string>;
  writeTrackTags?(trackId: string, payload: string): Promise<string>;
  hideTrackArtwork?(trackId: string): void;
  writeCacheFile?(name: string, contents: string): string;
  shareFile?(fileUri: string, mime: string): void;
}

export default requireOptionalNativeModule<MusicLibraryModule>('MusicLibrary');
