import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LANGUAGES } from '@/core/i18n';
import { searchSettings } from '@/core/settingsSearch';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { t, tr } = useI18n();
  const language = useSettingsStore((state) => state.language);
  const languageLabel = LANGUAGES.find((item) => item.id === language)?.label ?? 'English';
  const [query, setQuery] = useState('');
  const hits = useMemo(() => searchSettings(query, tr), [query, tr]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <View style={styles.search}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchSettings')}
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
        />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled">
        {query.trim() ? (
          hits.map((hit) => (
            <SettingsRow key={`${hit.href}-${hit.title}`} title={hit.title} subtitle={hit.path} onPress={() => router.push(hit.href)} />
          ))
        ) : (
          <>
            <SettingsRow title={t('language')} subtitle={languageLabel} onPress={() => router.push('/settings/language')} />
            <SettingsRow title={t('interface')} onPress={() => router.push('/settings/interface')} />
            <SettingsRow title={t('audio')} onPress={() => router.push('/settings/audio')} />
            <SettingsRow title={t('headsetBluetoothSpeakers')} onPress={() => router.push('/settings/headset')} />
            <SettingsRow title={t('homeScreenWidgets')} onPress={() => router.push('/settings/widgets')} />
            <SettingsRow title={t('cadenceLockScreen')} onPress={() => router.push('/settings/lock-screen')} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: 16, paddingVertical: 10 },
  input: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
});
