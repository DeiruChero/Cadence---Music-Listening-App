const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SHORTCUTS_XML = `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <shortcut
    android:shortcutId="search"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/cadence_shortcut_search"
    android:shortcutLongLabel="@string/cadence_shortcut_search">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="app.cadence.music"
      android:targetClass="app.cadence.music.MainActivity"
      android:data="cadence://search" />
  </shortcut>
  <shortcut
    android:shortcutId="shuffle"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/cadence_shortcut_shuffle"
    android:shortcutLongLabel="@string/cadence_shortcut_shuffle">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="app.cadence.music"
      android:targetClass="app.cadence.music.MainActivity"
      android:data="cadence://shuffle" />
  </shortcut>
  <shortcut
    android:shortcutId="resume"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/cadence_shortcut_resume"
    android:shortcutLongLabel="@string/cadence_shortcut_resume">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="app.cadence.music"
      android:targetClass="app.cadence.music.MainActivity"
      android:data="cadence://resume" />
  </shortcut>
</shortcuts>
`;

function withCadenceShortcuts(config) {
  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const xmlDir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      const valuesDir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/values');
      fs.mkdirSync(xmlDir, { recursive: true });
      fs.mkdirSync(valuesDir, { recursive: true });
      fs.writeFileSync(path.join(xmlDir, 'cadence_shortcuts.xml'), SHORTCUTS_XML);
      fs.writeFileSync(
        path.join(valuesDir, 'cadence_shortcuts.xml'),
        `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="cadence_shortcut_search">Search</string>
  <string name="cadence_shortcut_shuffle">Shuffle all</string>
  <string name="cadence_shortcut_resume">Resume playback</string>
</resources>
`
      );
      return config;
    },
  ]);

  return withAndroidManifest(config, (config) => {
    const application = config.modResults.manifest.application?.[0];
    const activity = application?.activity?.find((item) => item.$?.['android:name'] === '.MainActivity');
    if (!activity) {
      return config;
    }
    activity['meta-data'] = activity['meta-data'] ?? [];
    const exists = activity['meta-data'].some((item) => item.$?.['android:name'] === 'android.app.shortcuts');
    if (!exists) {
      activity['meta-data'].push({
        $: {
          'android:name': 'android.app.shortcuts',
          'android:resource': '@xml/cadence_shortcuts',
        },
      });
    }
    return config;
  });
}

module.exports = withCadenceShortcuts;
