const fs = require('fs');
const path = require('path');
const { withDangerousMod, withGradleProperties, withSettingsGradle } = require('@expo/config-plugins');
const { MARKER, ensureIncludedPluginSettings } = require('../scripts/ensure-android-gradle-repos');

const PROPERTY_VALUES = {
  'org.gradle.jvmargs':
    '-Xmx2048m -XX:MaxMetaspaceSize=512m -Djava.net.preferIPv4Stack=true -Dorg.gradle.workers.max=2',
  'systemProp.java.net.preferIPv4Stack': 'true',
  'systemProp.org.gradle.internal.http.connectionTimeout': '120000',
  'systemProp.org.gradle.internal.http.socketTimeout': '120000',
  'org.gradle.workers.max': '2',
};

function upsertProperty(properties, key, value) {
  const existing = properties.find((item) => item.type === 'property' && item.key === key);
  if (existing) {
    existing.value = value;
    return;
  }
  properties.push({ type: 'property', key, value });
}

function withAndroidGradleRepos(config) {
  config = withSettingsGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      return modConfig;
    }
    if (modConfig.modResults.contents.includes(MARKER)) {
      return modConfig;
    }
    if (!modConfig.modResults.contents.includes('pluginManagement {')) {
      return modConfig;
    }

    modConfig.modResults.contents = modConfig.modResults.contents.replace(
      'pluginManagement {',
      `pluginManagement {
  // ${MARKER}: resolve Kotlin and other Gradle plugins from Maven Central.
  repositories {
    mavenCentral()
    google()
    gradlePluginPortal()
  }`
    );
    return modConfig;
  });

  config = withGradleProperties(config, (modConfig) => {
    Object.entries(PROPERTY_VALUES).forEach(([key, value]) => {
      upsertProperty(modConfig.modResults, key, value);
    });
    return modConfig;
  });

  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      ensureIncludedPluginSettings(modConfig.modRequest.projectRoot);

      const wrapperPath = path.join(
        modConfig.modRequest.platformProjectRoot,
        'gradle',
        'wrapper',
        'gradle-wrapper.properties'
      );
      if (fs.existsSync(wrapperPath)) {
        const wrapper = fs.readFileSync(wrapperPath, 'utf8');
        const next = wrapper.includes('networkTimeout=')
          ? wrapper.replace(/networkTimeout=\d+/, 'networkTimeout=120000')
          : `${wrapper.trim()}\nnetworkTimeout=120000\n`;
        fs.writeFileSync(wrapperPath, next);
      }

      return modConfig;
    },
  ]);
}

module.exports = withAndroidGradleRepos;
