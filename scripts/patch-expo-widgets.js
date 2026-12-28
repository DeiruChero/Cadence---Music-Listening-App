// Pass the current Android widget size into the widget layout environment and cap widget bitmaps.
const fs = require('fs');
const path = require('path');

const widgetsDir = path.join(__dirname, '..', 'node_modules/expo-widgets/android/src/main/java/expo/modules/widgets');
const peekFile = path.join(widgetsDir, 'ExpoWidgetsPeekWidget.kt');
const imageFile = path.join(widgetsDir, 'WidgetImageLoader.kt');

if (!fs.existsSync(peekFile)) {
  process.exit(0);
}

function patch(file, marker, original, patched) {
  const source = fs.readFileSync(file, 'utf8');
  if (source.includes(marker)) {
    return;
  }
  if (!source.includes(original)) {
    throw new Error(`expo-widgets source changed in ${path.basename(file)}; update scripts/patch-expo-widgets.js`);
  }
  fs.writeFileSync(file, source.replace(original, patched));
}

patch(
  peekFile,
  'widgetWidth',
  '    val environment = getWidgetEnvironment(appContext)\n    val node = evaluateLayout(appContext, layout, props, environment)',
  `    val environment = getWidgetEnvironment(appContext) + mapOf(
      "widgetWidth" to size.width.value.toDouble(),
      "widgetHeight" to size.height.value.toDouble()
    )
    val node = evaluateLayout(appContext, layout, props, environment)`
);

// Large bitmaps push the widget update past Android's binder transaction limit.
patch(
  imageFile,
  'MAX_WIDGET_IMAGE_PIXELS = 65_536L',
  'MAX_WIDGET_IMAGE_PIXELS = 1_048_576L',
  'MAX_WIDGET_IMAGE_PIXELS = 65_536L'
);
