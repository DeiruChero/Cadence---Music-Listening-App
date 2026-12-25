const { withAndroidManifest } = require('@expo/config-plugins');

function withCadenceLockScreen(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const application = manifest.application?.[0];
    if (!application) {
      return config;
    }

    const activity = application.activity?.find((item) => item.$?.['android:name'] === '.MainActivity');
    if (activity?.$) {
      activity.$['android:showWhenLocked'] = 'false';
      activity.$['android:turnScreenOn'] = 'false';
    }

    application.service = application.service ?? [];
    const serviceName = 'expo.modules.musiclibrary.LockScreenService';
    if (!application.service.some((item) => item.$?.['android:name'] === serviceName)) {
      application.service.push({
        $: {
          'android:name': serviceName,
          'android:exported': 'false',
          'android:foregroundServiceType': 'specialUse',
        },
        property: [
          {
            $: {
              'android:name': 'android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE',
              'android:value': 'Shows Cadence music controls above the lock screen',
            },
          },
        ],
      });
    }

    manifest['uses-permission'] = manifest['uses-permission'] ?? [];
    const permissions = [
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
      'android.permission.WAKE_LOCK',
      'android.permission.USE_FULL_SCREEN_INTENT',
    ];
    for (const permission of permissions) {
      if (!manifest['uses-permission'].some((item) => item.$?.['android:name'] === permission)) {
        manifest['uses-permission'].push({ $: { 'android:name': permission } });
      }
    }

    return config;
  });
}

module.exports = withCadenceLockScreen;
