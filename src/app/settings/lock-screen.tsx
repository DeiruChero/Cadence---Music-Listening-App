import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MusicLibrary from '../../../modules/music-library';
import type { LockScreenBackground } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsCheckbox } from '@/shared/ui/SettingsCheckbox';
import { SettingsRow } from '@/shared/ui/SettingsRow';
import { SettingsToggle } from '@/shared/ui/SettingsToggle';

const BACKGROUNDS: { id: LockScreenBackground; label: 'albumArt' | 'blackAmoled' | 'lockScreenWallpaper' }[] = [
  { id: 'album', label: 'albumArt' },
  { id: 'amoled', label: 'blackAmoled' },
  { id: 'wallpaper', label: 'lockScreenWallpaper' },
];

export default function LockScreenSettingsScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const settings = useSettingsStore();
  const setLockScreen = useSettingsStore((state) => state.setLockScreen);

  const pickWallpaper = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const uri = result.canceled ? null : result.assets[0]?.uri;
    if (!uri) {
      return;
    }
    try {
      const destination = new File(Paths.document, 'cadence-lock-wallpaper.jpg');
      if (destination.exists) {
        destination.delete();
      }
      await new File(uri).copy(destination);
      await setLockScreen({ lockScreenWallpaperUri: destination.uri, lockScreenBackground: 'wallpaper' });
    } catch {
      await setLockScreen({ lockScreenWallpaperUri: uri, lockScreenBackground: 'wallpaper' });
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <Text style={[styles.intro, { color: colors.text }]}>{t('cadenceLockScreenIntro')}</Text>
        <Text style={[styles.note, { color: colors.muted }]}>{t('cadenceLockScreenNote')}</Text>
        <SettingsToggle
          title={t('cadenceLockScreenToggle')}
          value={settings.lockScreenEnabled}
          onValueChange={(lockScreenEnabled) => {
            void setLockScreen({ lockScreenEnabled });
            if (lockScreenEnabled) {
              MusicLibrary?.ensureLockScreenAccess?.();
            }
          }}
        />
        <Text style={[styles.heading, { color: colors.accent }]}>{t('lockScreenBackground')}</Text>
        {BACKGROUNDS.map((item) => (
          <SettingsRow
            key={item.id}
            title={t(item.label)}
            selected={settings.lockScreenBackground === item.id}
            onPress={() => void setLockScreen({ lockScreenBackground: item.id })}
          />
        ))}
        <Pressable onPress={() => void pickWallpaper()} style={[styles.wallpaper, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{t('lockScreenWallpaper')}</Text>
        </Pressable>
        <SettingsCheckbox
          title={t('lockScreenSwipeTracks')}
          value={settings.lockScreenSwipeTracks}
          onValueChange={(lockScreenSwipeTracks) => void setLockScreen({ lockScreenSwipeTracks })}
        />
        <SettingsCheckbox
          title={t('lockScreenShowQueueLyrics')}
          value={settings.lockScreenShowQueueLyrics}
          onValueChange={(lockScreenShowQueueLyrics) => void setLockScreen({ lockScreenShowQueueLyrics })}
        />
        <SettingsCheckbox
          title={t('seekButtons')}
          value={settings.lockScreenSeekButtons}
          onValueChange={(lockScreenSeekButtons) => void setLockScreen({ lockScreenSeekButtons })}
        />
        <SettingsCheckbox
          title={t('lockScreenPlaylistInsteadOfClose')}
          value={settings.lockScreenPlaylistInsteadOfClose}
          onValueChange={(lockScreenPlaylistInsteadOfClose) => void setLockScreen({ lockScreenPlaylistInsteadOfClose })}
        />
        <SettingsCheckbox
          title={t('lockScreenHideIfPaused')}
          value={settings.lockScreenHideIfPaused}
          onValueChange={(lockScreenHideIfPaused) => void setLockScreen({ lockScreenHideIfPaused })}
        />
        <SettingsCheckbox
          title={t('lockScreenHideIfUnlocked')}
          subtitle={t('lockScreenHideIfUnlockedHint')}
          value={settings.lockScreenHideIfUnlocked}
          onValueChange={(lockScreenHideIfUnlocked) => void setLockScreen({ lockScreenHideIfUnlocked })}
        />
        <SettingsCheckbox
          title={t('lockScreenKeepAwake')}
          value={settings.lockScreenKeepAwake}
          onValueChange={(lockScreenKeepAwake) => void setLockScreen({ lockScreenKeepAwake })}
        />
        <SettingsCheckbox
          title={t('lockScreenLyricsKeepAwake')}
          value={settings.lockScreenLyricsKeepAwake}
          onValueChange={(lockScreenLyricsKeepAwake) => void setLockScreen({ lockScreenLyricsKeepAwake })}
        />
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  intro: { paddingHorizontal: 16, paddingTop: 16, fontSize: 16, lineHeight: 22 },
  note: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, fontSize: 14, lineHeight: 20 },
  heading: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6, fontSize: 13, fontWeight: '800' },
  wallpaper: { marginHorizontal: 16, marginVertical: 12, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12 },
});
