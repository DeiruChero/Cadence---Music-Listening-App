export const HELP_EMAIL = 'nitanshkoshta6@gmail.com';

export const APP_BLURB =
  'Cadence is a music listening app focused on efficiency, performance, and simplicity. It plays songs already stored on this device, with a clean library, smooth playback, and no clutter.';

export const WHATS_NEW = [
  'Smoother tab changes from the bottom bar and from left or right swipes.',
  'Album art on every song list, plus song info and tag editing from Now playing.',
  'Share songs and export selected songs as an .M3U playlist.',
  'Equalizer with device profiles, and a custom sleep timer for minutes or song count.',
  'Album art hold menu, image viewer, and lyrics from the playing song.',
];

export const FAQ_GROUPS: { title: string; items: { question: string; answer: string }[] }[] = [
  {
    title: 'Music playback',
    items: [
      {
        question: 'Does Cadence stream or download music?',
        answer: 'No. Cadence plays audio files that are already on this device.',
      },
      {
        question: 'How do I start playing?',
        answer: 'Open Songs, Folders, Albums, Artists, Genres, or a playlist, then tap a song or Play all.',
      },
      {
        question: 'Where are playback controls?',
        answer: 'Use the mini player, or open the Now playing tab for seek, shuffle, repeat, speed, and the queue name.',
      },
      {
        question: 'Can I change sound and speed?',
        answer: 'Yes. Equalizer, play speed and pitch, fade, volume, and audio focus are in the overflow menu and Audio settings.',
      },
    ],
  },
  {
    title: 'Song library',
    items: [
      {
        question: 'How does Cadence find my songs?',
        answer: 'Grant music access, then use Scan. Cadence indexes local audio and shows album art from each file when it is available.',
      },
      {
        question: 'Can I search the library?',
        answer: 'Yes. Search from the overflow menu, or use the search field on a song list.',
      },
      {
        question: 'Can I edit song details?',
        answer: 'Open a song’s info or the edit button on Now playing to change the name, album, artist, artwork, and lyrics.',
      },
      {
        question: 'Can I share songs?',
        answer: 'Yes. Share a song, or select songs and use Share or Export as .M3U.',
      },
    ],
  },
  {
    title: 'Queues and playlists',
    items: [
      {
        question: 'What is a queue?',
        answer: 'Playing a folder, album, artist, or playlist creates a queue. The Queues tab shows the current queue and saved queues.',
      },
      {
        question: 'How do playlists work?',
        answer: 'Create a playlist, then add songs from a song list or from Now playing. Playlist songs stay on this device.',
      },
      {
        question: 'Can I play next or add to the queue?',
        answer: 'Yes. Open a song’s menu and choose Play next or Add to queue.',
      },
    ],
  },
  {
    title: 'More about Cadence',
    items: [
      {
        question: 'Is Cadence free?',
        answer: 'Yes. Cadence is completely free and has no ads.',
      },
      {
        question: 'What permissions does it need?',
        answer: 'Cadence asks only for the permissions required to read local music, play in the background, and show playback notifications.',
      },
      {
        question: 'Does Cadence collect personal information?',
        answer: 'No. Cadence does not collect your personal information and does not share it.',
      },
      {
        question: 'How do I send feedback or report a bug?',
        answer: 'Use Feedback or Report Bugs on Help and info. Both open an email to the developer.',
      },
    ],
  },
];

export const COMMUNITY_POINTS = [
  'Cadence always remains completely free.',
  'There are no ads.',
  'The app asks only for the minimum permissions it needs.',
  'Cadence never collects your personal information.',
  'Cadence never shares your personal information.',
  'Your library, playlists, and playback stay on this device.',
];

export const PRIVACY_SECTIONS = [
  {
    title: 'Local listening',
    body: 'Cadence is an offline music player. It reads audio files stored on this device so it can show your library and play songs. It does not upload your music.',
  },
  {
    title: 'No personal data collection',
    body: 'Cadence never collects your personal information. It does not create an account, and it does not send listening history, contacts, or device identity to a server.',
  },
  {
    title: 'No sharing',
    body: 'Cadence never shares your personal information. Share and export actions run only when you choose them, and they use the Android share sheet on this device.',
  },
  {
    title: 'Permissions',
    body: 'Cadence requests the minimum permissions required to access local audio, keep playback running, and show media controls. Photo access is used only when you choose a new album image.',
  },
  {
    title: 'Contact',
    body: 'Questions about privacy can be sent to nitanshkoshta6@gmail.com.',
  },
];

export const LICENSE_SECTIONS = [
  {
    title: 'Cadence',
    body: 'Cadence is provided as a free music listening app. The Cadence name, icon, and original app code belong to Nitansh Koshta.',
  },
  {
    title: 'Open source software',
    body: 'Cadence is built with open source software, including Expo, React Native, React, and other libraries. Those components remain under their own licenses, including the MIT License used by Expo and React Native.',
  },
  {
    title: 'MIT License notice',
    body: 'Permission is granted, free of charge, to use, copy, modify, and distribute the open source software included with Cadence, subject to the copyright and permission notices of each project. The software is provided as is, without warranty of any kind.',
  },
];
