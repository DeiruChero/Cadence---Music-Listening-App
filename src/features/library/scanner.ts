import { Platform } from 'react-native';
import * as MediaLibrary from 'expo-media-library/legacy';

import MusicLibrary, { type NativeAudioTrack } from '../../../modules/music-library';

import { replaceLibrary } from '@/core/db/libraryRepo';

import { isExpoGo } from './permissions';

function filenameTitle(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '') || filename;
}

function folderFromUri(uri: string): { folderPath: string; folderName: string } {
  const normalized = decodeURIComponent(uri).replace(/\\/g, '/');
  const withoutScheme = normalized.replace(/^file:\/\//, '');
  const parts = withoutScheme.split('/');
  parts.pop();
  const folderPath = parts.join('/') || 'Storage';
  const folderName = parts[parts.length - 1] || 'Storage';
  return { folderPath, folderName };
}

async function scanWithMediaLibrary(): Promise<NativeAudioTrack[]> {
  const tracks: NativeAudioTrack[] = [];
  let after: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const page = await MediaLibrary.getAssetsAsync({
      mediaType: MediaLibrary.MediaType.audio,
      first: 200,
      after,
    });

    for (const asset of page.assets) {
      if ((asset.duration ?? 0) * 1000 < 15000) {
        continue;
      }
      const folder = folderFromUri(asset.uri);
      tracks.push({
        id: asset.id,
        uri: asset.uri,
        title: filenameTitle(asset.filename),
        artist: 'Unknown artist',
        album: 'Unknown album',
        albumId: asset.albumId ?? '0',
        artistId: '0',
        durationMs: Math.round((asset.duration ?? 0) * 1000),
        trackNumber: 0,
        year: 0,
        folderPath: folder.folderPath,
        folderName: folder.folderName,
        filename: asset.filename,
        artworkUri: null,
        genre: 'Unknown genre',
        composer: 'Unknown composer',
        dateModified: asset.modificationTime ?? Date.now(),
        dateAdded: asset.creationTime ?? Date.now(),
      });
    }

    hasNextPage = page.hasNextPage;
    after = page.endCursor;
  }

  return tracks;
}

export async function scanDeviceLibrary(): Promise<number> {
  if (Platform.OS === 'web' || isExpoGo()) {
    await replaceLibrary([]);
    return 0;
  }

  let tracks: NativeAudioTrack[] = [];
  if (MusicLibrary?.getAudioTracks) {
    tracks = await MusicLibrary.getAudioTracks();
  } else {
    tracks = await scanWithMediaLibrary();
  }

  await replaceLibrary(tracks);
  return tracks.length;
}
