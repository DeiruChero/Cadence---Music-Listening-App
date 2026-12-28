import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_BLURB, HELP_EMAIL } from '@/features/help/helpContent';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { currentI18n, useI18n } from '@/shared/hooks/useI18n';
import { PressableScale } from '@/shared/ui/PressableScale';
import { SettingsRow } from '@/shared/ui/SettingsRow';

type Social = {
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  handle?: string;
  url?: string;
};

const SOCIALS: Social[] = [
  { name: 'Instagram', icon: 'logo-instagram', handle: '@nitansh_koshta', url: 'https://www.instagram.com/nitansh_koshta' },
  { name: 'X', icon: 'logo-x', handle: '@Deiru_Chero', url: 'https://x.com/Deiru_Chero' },
  { name: 'Facebook', icon: 'logo-facebook', handle: 'Nitansh Koshta', url: 'https://www.facebook.com/share/1EVyCx3W6E/' },
  {
    name: 'LinkedIn',
    icon: 'logo-linkedin',
    handle: 'Nitansh Koshta',
    url: 'https://www.linkedin.com/in/nitansh-koshta-3a171224a',
  },
  { name: 'YouTube', icon: 'logo-youtube' },
];

async function openSocial(social: Social) {
  if (!social.url) {
    return;
  }
  try {
    await Linking.openURL(social.url);
  } catch {
    Alert.alert(currentI18n().tr('Could not open {name}', { name: social.name }), social.url);
  }
}

async function openMail(subject: string, body: string) {
  const url = `mailto:${HELP_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  try {
    await Linking.openURL(url);
  } catch {
    const { tr } = currentI18n();
    Alert.alert(tr('No email app found'), tr('Send your message to {email}.', { email: HELP_EMAIL }));
  }
}

export default function HelpScreen() {
  const { tr } = useI18n();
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
            {tr('Version {version} · Build {build}', { version, build })}
          </Text>
        </View>

        <Text style={[styles.blurb, { color: colors.text }]}>{tr(APP_BLURB)}</Text>

        <SettingsRow title={tr('What\'s new')} onPress={() => router.push('/help/whats-new')} />
        <SettingsRow title={tr('Frequently asked questions')} onPress={() => router.push('/help/faq')} />

        <Text style={[styles.section, { color: colors.muted }]}>{tr('Follow')}</Text>
        {SOCIALS.map((item) => (
          <PressableScale
            key={item.name}
            disabled={!item.url}
            accessibilityRole="link"
            accessibilityLabel={item.url ? `${item.name}, ${item.handle}` : `${item.name}, ${tr('Link coming later')}`}
            onPress={() => void openSocial(item)}
            style={[styles.social, { borderBottomColor: colors.border }]}>
            <Ionicons name={item.icon} size={20} color={colors.text} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.socialName, { color: colors.text }]}>{item.name}</Text>
              <Text style={{ color: colors.muted }}>{item.handle ?? tr('Link coming later')}</Text>
            </View>
            {item.url ? <Ionicons name="open-outline" size={18} color={colors.muted} /> : null}
          </PressableScale>
        ))}

        <SettingsRow title={tr('Like this app?')} subtitle={tr('Coming later')} onPress={() => undefined} />
        <SettingsRow
          title={tr('Share')}
          onPress={() => {
            void Share.share({
              message: tr('Cadence is a music listening app focused on efficiency, performance, and simplicity.'),
            });
          }}
        />
        <SettingsRow
          title={tr('Feedback')}
          subtitle={HELP_EMAIL}
          onPress={() => void openMail(tr('Cadence feedback'), `${tr('Hi Nitansh,')}\n\n`)}
        />
        <SettingsRow
          title={tr('Report Bugs')}
          subtitle={HELP_EMAIL}
          onPress={() => void openMail(tr('Cadence bug report'), `${tr('What happened:')}\n\n${tr('Steps to reproduce:')}\n\n`)}
        />
        <SettingsRow title={tr('Our Community')} onPress={() => router.push('/help/community')} />
        <SettingsRow title={tr('Open source license')} onPress={() => router.push('/help/license')} />
        <SettingsRow title={tr('Privacy Policy')} onPress={() => router.push('/help/privacy')} />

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
