const { withAppBuildGradle } = require('@expo/config-plugins');

const MARKER = 'cadenceReleaseSigning';

// Signs release builds with the keystore described in credentials/keystore.properties.
function withCadenceSigning(config) {
  return withAppBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (contents.includes(MARKER)) {
      return modConfig;
    }
    const configsAnchor = '    signingConfigs {\n';
    const releaseAnchor = /(\n        release \{\n(?:\s*\/\/.*\n)*)\s*signingConfig signingConfigs\.debug/;
    if (!contents.includes(configsAnchor) || !releaseAnchor.test(contents)) {
      throw new Error('withCadenceSigning: could not find the Android signing configuration.');
    }
    contents = contents.replace(
      configsAnchor,
      `    // ${MARKER}
    def cadenceSigningFile = rootProject.file('../credentials/keystore.properties')
    def cadenceSigning = new Properties()
    if (cadenceSigningFile.exists()) {
        cadenceSigningFile.withInputStream { cadenceSigning.load(it) }
    }
    signingConfigs {
        if (cadenceSigningFile.exists()) {
            release {
                storeFile new File(cadenceSigningFile.parentFile, cadenceSigning['storeFile'])
                storePassword cadenceSigning['storePassword']
                keyAlias cadenceSigning['keyAlias']
                keyPassword cadenceSigning['keyPassword']
            }
        }
`
    );
    contents = contents.replace(
      releaseAnchor,
      '$1            signingConfig cadenceSigningFile.exists() ? signingConfigs.release : signingConfigs.debug'
    );
    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

module.exports = withCadenceSigning;
