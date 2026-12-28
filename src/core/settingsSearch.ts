export type SettingsHit = {
  title: string;
  path: string;
  href:
    | '/settings/language'
    | '/settings/interface'
    | '/settings/theme'
    | '/settings/accent'
    | '/settings/tab-position'
    | '/settings/arrange-tabs'
    | '/settings/audio'
    | '/settings/headset'
    | '/settings/headset-double'
    | '/settings/headset-triple'
    | '/settings/widgets'
    | '/settings/widget-transparency'
    | '/settings/lock-screen'
    | '/settings/audio-focus'
    | '/settings/speed-pitch'
    | '/settings/fade-in'
    | '/settings/fade-out'
    | '/settings/volume';
  keywords: string[];
};

export const SETTINGS_INDEX: SettingsHit[] = [
  { title: 'Language', path: 'Settings', href: '/settings/language', keywords: ['language', 'english', 'hindi'] },
  { title: 'Interface', path: 'Settings', href: '/settings/interface', keywords: ['interface'] },
  { title: 'Theme', path: 'Settings › Interface', href: '/settings/theme', keywords: ['theme', 'dark', 'light', 'amoled'] },
  { title: 'Accent color', path: 'Settings › Interface › Theme', href: '/settings/accent', keywords: ['accent', 'color'] },
  { title: 'Tab position', path: 'Settings › Interface', href: '/settings/tab-position', keywords: ['tab', 'bottom', 'top'] },
  { title: 'Arrange tabs', path: 'Settings › Interface', href: '/settings/arrange-tabs', keywords: ['arrange', 'tabs'] },
  { title: 'Audio', path: 'Settings', href: '/settings/audio', keywords: ['audio'] },
  { title: 'Headset, Bluetooth & Speakers', path: 'Settings', href: '/settings/headset', keywords: ['headset', 'bluetooth', 'speaker', 'earphone'] },
  { title: 'Pause when disconnected', path: 'Settings › Headset, Bluetooth & Speakers', href: '/settings/headset', keywords: ['disconnect', 'pause'] },
  { title: 'Resume on bluetooth connect', path: 'Settings › Headset, Bluetooth & Speakers', href: '/settings/headset', keywords: ['bluetooth', 'resume'] },
  { title: "Earphone button's Double-press action", path: 'Settings › Headset, Bluetooth & Speakers', href: '/settings/headset-double', keywords: ['earphone', 'double'] },
  { title: "Earphone button's Triple-press action", path: 'Settings › Headset, Bluetooth & Speakers', href: '/settings/headset-triple', keywords: ['earphone', 'triple'] },
  { title: 'HomeScreen widgets', path: 'Settings', href: '/settings/widgets', keywords: ['widget', 'homescreen'] },
  { title: 'Widget theme', path: 'Settings › HomeScreen widgets', href: '/settings/widgets', keywords: ['widget', 'theme'] },
  { title: 'Transparency', path: 'Settings › HomeScreen widgets', href: '/settings/widget-transparency', keywords: ['widget', 'transparency'] },
  { title: 'Cadence lock-screen', path: 'Settings', href: '/settings/lock-screen', keywords: ['lock', 'screen', 'lockscreen'] },
  { title: 'Play speed and Pitch', path: 'Settings › Audio', href: '/settings/speed-pitch', keywords: ['speed', 'pitch'] },
  { title: 'Audio focus', path: 'Settings › Audio', href: '/settings/audio-focus', keywords: ['focus', 'call'] },
  { title: 'Pause music during phone calls', path: 'Settings › Audio › Audio focus', href: '/settings/audio-focus', keywords: ['call', 'phone', 'pause'] },
  { title: 'Resume after call ends', path: 'Settings › Audio › Audio focus', href: '/settings/audio-focus', keywords: ['resume', 'call'] },
  { title: 'Audio level', path: 'Settings › Audio › Audio focus', href: '/settings/audio-focus', keywords: ['level', 'call'] },
  { title: 'Gapless playback', path: 'Settings › Audio', href: '/settings/audio', keywords: ['gapless'] },
  { title: 'Fade-in volume when play', path: 'Settings › Audio', href: '/settings/fade-in', keywords: ['fade', 'in'] },
  { title: 'Fade-out volume when play', path: 'Settings › Audio', href: '/settings/fade-out', keywords: ['fade', 'out'] },
  { title: 'Volume', path: 'Settings › Audio', href: '/settings/volume', keywords: ['volume', 'mute'] },
  { title: 'Do not allow playback if audio volume is 0', path: 'Settings › Audio › Volume', href: '/settings/volume', keywords: ['volume', 'zero'] },
  { title: 'Pause when audio is muted', path: 'Settings › Audio › Volume', href: '/settings/volume', keywords: ['mute', 'pause'] },
  { title: 'Resume when audio is un-muted', path: 'Settings › Audio › Volume', href: '/settings/volume', keywords: ['unmute', 'resume'] },
];

export function searchSettings(query: string, tr: (phrase: string) => string = (phrase) => phrase): SettingsHit[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [];
  }
  return SETTINGS_INDEX.flatMap((item) => {
    const title = tr(item.title);
    const path = item.path.split(' › ').map((part) => tr(part)).join(' › ');
    const matches = [title, path, item.title, item.path, ...item.keywords].some((value) => value.toLowerCase().includes(needle));
    return matches ? [{ ...item, title, path }] : [];
  });
}
