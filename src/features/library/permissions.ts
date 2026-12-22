import Constants, { ExecutionEnvironment } from 'expo-constants';
import { PermissionsAndroid, Platform } from 'react-native';

export function isExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

async function checkAndroidAudioPermission(): Promise<boolean> {
  if (Number(Platform.Version) >= 33) {
    return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO);
  }
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
}

async function requestAndroidAudioPermission(): Promise<boolean> {
  if (Number(Platform.Version) >= 33) {
    const audio = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO);
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    return audio === PermissionsAndroid.RESULTS.GRANTED;
  }

  const storage = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
  return storage === PermissionsAndroid.RESULTS.GRANTED;
}

export async function getLibraryPermission(): Promise<boolean> {
  if (Platform.OS === 'web' || isExpoGo()) {
    return false;
  }

  try {
    if (Platform.OS === 'android') {
      return checkAndroidAudioPermission();
    }

    const { getPermissionsAsync } = await import('expo-media-library/legacy');
    const current = await getPermissionsAsync(false, ['audio']);
    return current.granted;
  } catch {
    return false;
  }
}

export async function requestLibraryPermission(): Promise<boolean> {
  if (Platform.OS === 'web' || isExpoGo()) {
    return false;
  }

  try {
    if (Platform.OS === 'android') {
      return requestAndroidAudioPermission();
    }

    const { requestPermissionsAsync } = await import('expo-media-library/legacy');
    const result = await requestPermissionsAsync(false, ['audio']);
    return result.granted;
  } catch {
    return false;
  }
}
