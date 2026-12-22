const { withAppBuildGradle, withProjectBuildGradle } = require('@expo/config-plugins');

const MARKER = 'cadenceShortNativePaths';

const ROOT_GRADLE_SNIPPET = `
// ${MARKER}: keep CMake/Ninja object paths under the Windows MAX_PATH limit.
def cadenceApplyShortNativePaths = { subproject ->
    if (subproject.name == "app") {
        return
    }

    def androidExt = subproject.extensions.findByName("android")
    if (androidExt == null) {
        return
    }

    try {
        def cmakeArgs = androidExt.defaultConfig.externalNativeBuild.cmake.arguments
        if (cmakeArgs != null && !cmakeArgs.contains("-DCMAKE_OBJECT_PATH_MAX=250")) {
            cmakeArgs.add("-DCMAKE_OBJECT_PATH_MAX=250")
        }
    } catch (Throwable ignored) {
    }

    try {
        def stagingName = subproject.name == "app" ? "a" : Integer.toHexString(subproject.name.hashCode())
        androidExt.externalNativeBuild.cmake.buildStagingDirectory = new File(rootProject.projectDir.parentFile, ".cxx/" + stagingName)
    } catch (Throwable ignored) {
    }
}

subprojects { subproject ->
    if (subproject.state.executed) {
        cadenceApplyShortNativePaths(subproject)
    } else {
        subproject.afterEvaluate { cadenceApplyShortNativePaths(subproject) }
    }
}
`;

function withShortNativePaths(config) {
  config = withProjectBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      return modConfig;
    }
    if (!modConfig.modResults.contents.includes(MARKER)) {
      modConfig.modResults.contents += ROOT_GRADLE_SNIPPET;
    }
    return modConfig;
  });

  return withAppBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      return modConfig;
    }
    if (modConfig.modResults.contents.includes(MARKER)) {
      return modConfig;
    }

    modConfig.modResults.contents = modConfig.modResults.contents.replace(
      'namespace \'app.cadence.music\'',
      `namespace 'app.cadence.music'
    // ${MARKER}
    defaultConfig {
        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=250"
            }
        }
    }
    externalNativeBuild {
        cmake {
            buildStagingDirectory file("\${rootDir}/../.cxx/a")
        }
    }`
    );
    return modConfig;
  });
}

module.exports = withShortNativePaths;
