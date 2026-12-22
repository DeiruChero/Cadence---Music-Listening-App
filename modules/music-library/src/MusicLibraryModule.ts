import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { NativeAudioTrack } from './MusicLibrary.types';

declare class MusicLibraryModule extends NativeModule {
  getAudioTracks(): Promise<NativeAudioTrack[]>;
}

export default requireOptionalNativeModule<MusicLibraryModule>('MusicLibrary');
