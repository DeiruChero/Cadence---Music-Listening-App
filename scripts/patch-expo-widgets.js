// Pass the current Android widget size into the widget layout environment.
const fs = require('fs');
const path = require('path');

const peekFile = path.join(
  __dirname,
  '..',
  'node_modules/expo-widgets/android/src/main/java/expo/modules/widgets/ExpoWidgetsPeekWidget.kt'
);

if (!fs.existsSync(peekFile)) {
  process.exit(0);
}

let source = fs.readFileSync(peekFile, 'utf8');
if (source.includes('widgetWidth')) {
  process.exit(0);
}

const original = '    val environment = getWidgetEnvironment(appContext)\n    val node = evaluateLayout(appContext, layout, props, environment)';
const patched = `    val environment = getWidgetEnvironment(appContext) + mapOf(
      "widgetWidth" to size.width.value.toDouble(),
      "widgetHeight" to size.height.value.toDouble()
    )
    val node = evaluateLayout(appContext, layout, props, environment)`;

if (!source.includes(original)) {
  throw new Error('expo-widgets peek widget source changed; update scripts/patch-expo-widgets.js');
}

fs.writeFileSync(peekFile, source.replace(original, patched));
