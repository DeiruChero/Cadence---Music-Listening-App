import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_BLURB, HELP_EMAIL } from '@/features/help/helpContent';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { SettingsRow } from '@/shared/ui/SettingsRow';

const SOCIALS = [
  { name: 'Instagram', icon: 'logo-instagram' as const },
  { name: 'X', icon: 'logo-twitter' as const },
  { name: 'Facebook', icon: 'logo-facebook' as const },
  { name: 'YouTube', icon: 'logo-youtube' as const },
];

async function openMail(subject: string, body: string) {
  const url = `mailto:${HELP_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('No email app found', `Send your message to ${HELP_EMAIL}.`);
  }
}

export default function HelpScreen() {
  const { colors } = useAppTheme();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const build = Constants.expoConfig?.android?.versionCode ?? Constants.platform?.android?.versionCode ?? 1;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.hero}>
          <Image source={require('../../../assets/images/icon.png')} style={styles.icon} contentFit="cover" />
          <Text style={[styles.name, { color: colors.text }]}>Cadence</Text>
          <Text style={{ color: colors.muted }}>
            Version {version} · Build {build}
          </Text>
        </View>

        <Text style={[styles.blurb, { color: colors.text }]}>{APP_BLURB}</Text>

        <SettingsRow title="What's new" onPress={() => router.push('/help/whats-new')} />
        <SettingsRow title="Frequently asked questions" onPress={() => router.push('/help/faq')} />

        <Text style={[styles.section, { color: colors.muted }]}>Follow</Text>
        {SOCIALS.map((item) => (
          <View key={item.name} style={[styles.social, { borderBottomColor: colors.border }]}>
            <Ionicons name={item.icon} size={20} color={colors.text} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.socialName, { color: colors.text }]}>{item.name}</Text>
              <Text style={{ color: colors.muted }}>Link coming later</Text>
            </View>
          </View>
        ))}

        <SettingsRow title="Like this app?" subtitle="Coming later" onPress={() => undefined} />
        <SettingsRow
          title="Share"
          onPress={() => {
            void Share.share({
              message: 'Cadence is a music listening app focused on efficiency, performance, and simplicity.',
            });
          }}
        />
        <SettingsRow
          title="Feedback"
          subtitle={HELP_EMAIL}
          onPress={() => void openMail('Cadence feedback', 'Hi Nitansh,\n\n')}
        />
        <SettingsRow
          title="Report Bugs"
          subtitle={HELP_EMAIL}
          onPress={() => void openMail('Cadence bug report', 'What happened:\n\nSteps to reproduce:\n\n')}
        />
        <SettingsRow title="Our Community" onPress={() => router.push('/help/community')} />
        <SettingsRow title="Open source license" onPress={() => router.push('/help/license')} />
        <SettingsRow title="Privacy Policy" onPress={() => router.push('/help/privacy')} />

        <View style={styles.credit}>
          <View style={[styles.avatar, { backgroundColor: colors.card }]}>
            <Ionicons name="person" size={22} color={colors.muted} />
          </View>
          <View>
            <Text style={[styles.creditName, { color: colors.text }]}>Nitansh Koshta</Text>
            <Text style={{ color: colors.muted }}>@nitanshkoshta</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 28 },
  hero: { alignItems: 'center', paddingTop: 20, paddingHorizontal: 20, gap: 6 },
  icon: { width: 84, height: 84, borderRadius: 22 },
  name: { fontSize: 28, fontWeight: '800' },
  blurb: { fontSize: 15, lineHeight: 22, paddingHorizontal: 20, paddingVertical: 16 },
  section: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6, fontWeight: '700' },
  social: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  socialName: { fontSize: 16, fontWeight: '600' },
  credit: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 24 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  creditName: { fontSize: 16, fontWeight: '800' },
});
