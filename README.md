# Cadence

Cadence is an offline Android music player built with React Native and Expo. It is a resume project inspired by local players such as Musicolet: it scans songs already stored on the device, then organizes them into folders, albums, artists, playlists, and persistent queues.

Cadence does **not** stream, download, or search for music online.

## Features

- Local library scan with Android MediaStore tags and album art
- Musicolet-style section row: Player, Queue, Folders, Albums, Artists, Songs, Playlists
- Background playback with lock-screen / notification controls
- Multiple saved queues that resume from the last position
- Playlists, favorites, recently played, and most played
- Search, shuffle, repeat, sleep timer, light/dark theme
- SQLite persistence for library stats, playlists, queues, and settings

## Architecture

```
src/
  app/                 Expo Router screens
  core/                Domain types, SQLite, formatting, theme
  features/            Library, player, settings
  shared/              Reusable UI and hooks
modules/
  music-library/       Native MediaStore / MediaPlayer scanner
```

Playback uses `expo-audio` playlists. Library metadata is stored in SQLite through repository modules. UI state lives in Zustand stores.

## Run

This app uses native modules, so Expo Go is not enough. Create a development build:

```bash
npm install
npx expo run:android
```

Do not open this project in Expo Go. Local music permissions and the native MediaStore scanner require the Cadence development build.

Requirements:

- Android Studio / SDK
- NDK `27.1.12297006`
- JDK 17 or newer
- A device or emulator with local audio files

On first launch, grant audio access and scan the device library. Expo Go cannot load the native MediaStore module.

## Resume notes

Talk through:

1. Why a native module is required for MediaStore artist/album tags
2. How queues are persisted and restored
3. How background audio and lock-screen controls are configured
4. Offline-first storage with SQLite
