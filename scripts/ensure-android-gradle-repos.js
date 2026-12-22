const fs = require('fs');
const path = require('path');

const MARKER = 'cadenceGradleRepos';

const INCLUDED_PLUGIN_SETTINGS = `pluginManagement {
  repositories {
    mavenCentral()
    google()
    gradlePluginPortal()
  }
}

rootProject.name = "expo-module-gradle-plugin"
`;

function ensureIncludedPluginSettings(projectRoot) {
  const pluginDir = path.join(
    projectRoot,
    'node_modules',
    'expo-modules-core',
    'expo-module-gradle-plugin'
  );
  if (!fs.existsSync(pluginDir)) {
    return;
  }

  const settingsPath = path.join(pluginDir, 'settings.gradle.kts');
  const current = fs.existsSync(settingsPath) ? fs.readFileSync(settingsPath, 'utf8') : '';
  if (!current.includes('mavenCentral()')) {
    fs.writeFileSync(settingsPath, INCLUDED_PLUGIN_SETTINGS);
  }
}

function ensureRootSettingsRepos(projectRoot) {
  const settingsPath = path.join(projectRoot, 'android', 'settings.gradle');
  if (!fs.existsSync(settingsPath)) {
    return;
  }

  let contents = fs.readFileSync(settingsPath, 'utf8');
  if (contents.includes(MARKER)) {
    return;
  }

  if (!contents.includes('pluginManagement {')) {
    return;
  }

  contents = contents.replace(
    'pluginManagement {',
    `pluginManagement {
  // ${MARKER}: resolve Kotlin and other Gradle plugins from Maven Central.
  repositories {
    mavenCentral()
    google()
    gradlePluginPortal()
  }`
  );
  fs.writeFileSync(settingsPath, contents);
}

function ensureAndroidGradleRepos(projectRoot = process.cwd()) {
  ensureIncludedPluginSettings(projectRoot);
  ensureRootSettingsRepos(projectRoot);
}

module.exports = {
  MARKER,
  INCLUDED_PLUGIN_SETTINGS,
  ensureAndroidGradleRepos,
  ensureIncludedPluginSettings,
  ensureRootSettingsRepos,
};

if (require.main === module) {
  ensureAndroidGradleRepos(path.resolve(__dirname, '..'));
}
