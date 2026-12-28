const { withFinalizedMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const locales = require('./widgetLocales.json');

const WIDGETS = ['cadence_simple', 'cadence_advanced', 'cadence_queue', 'cadence_actions'];
// Older Android versions look up Indonesian under its legacy code.
const QUALIFIERS = { id: ['id', 'in'] };

function escapeAndroidString(value) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/^([@?])/, '\\$1')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Adds preview images and translated picker labels to the files expo-widgets generates.
function withCadenceWidgets(config) {
  return withFinalizedMod(config, [
    'android',
    async (config) => {
      const res = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
      const drawables = path.join(res, 'drawable-nodpi');
      const layouts = path.join(res, 'layout');
      fs.mkdirSync(drawables, { recursive: true });
      fs.mkdirSync(layouts, { recursive: true });

      for (const widget of WIDGETS) {
        const info = path.join(res, 'xml', `${widget}_info.xml`);
        if (!fs.existsSync(info)) {
          throw new Error(`withCadenceWidgets: missing ${widget}_info.xml`);
        }
        fs.copyFileSync(
          path.join(config.modRequest.projectRoot, 'assets/widgets', `${widget}.png`),
          path.join(drawables, `${widget}_preview.png`)
        );
        fs.writeFileSync(
          path.join(layouts, `${widget}_preview.xml`),
          `<?xml version="1.0" encoding="utf-8"?>
<ImageView xmlns:android="http://schemas.android.com/apk/res/android"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:scaleType="fitCenter"
  android:src="@drawable/${widget}_preview" />
`
        );
        const xml = fs.readFileSync(info, 'utf8');
        if (!xml.includes('android:previewImage')) {
          fs.writeFileSync(
            info,
            xml.replace(
              '  android:initialLayout=',
              `  android:previewImage="@drawable/${widget}_preview"\n  android:previewLayout="@layout/${widget}_preview"\n  android:initialLayout=`
            )
          );
        }
      }

      for (const [language, strings] of Object.entries(locales)) {
        const body = Object.entries(strings)
          .map(([name, value]) => `  <string name="${name}">${escapeAndroidString(value)}</string>`)
          .join('\n');
        for (const qualifier of QUALIFIERS[language] ?? [language]) {
          const dir = path.join(res, `values-${qualifier}`);
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(
            path.join(dir, 'cadence_widgets.xml'),
            `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${body}\n</resources>\n`
          );
        }
      }
      return config;
    },
  ]);
}

module.exports = withCadenceWidgets;
