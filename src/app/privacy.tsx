import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { RoundButton } from '@/components/common/RoundButton';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import { Gradients, Palette, Radius, Shadows, Spacing } from '@/constants/theme';

const PRIVACY_EFFECTIVE_DATE = '15 December 2026';

const SECTIONS: { title: string; paragraphs: string[] }[] = [
  {
    title: 'What we collect',
    paragraphs: [
      'Nothing. SNAPPIO has no accounts, no analytics, no advertising SDKs, no crash reporting service and no server. The game does not transmit personal data.',
    ],
  },
  {
    title: 'What is stored on your device',
    paragraphs: [
      'SNAPPIO stores your level progress, stars, best scores, best moves and play time, plus your audio settings (music/SFX toggles and volumes) and haptics preference locally on your device using Android app storage.',
      'SNAPPIO does not transmit this information off your device. It is not readable by other apps. Progress is removed when you uninstall SNAPPIO or use Settings → Reset Progress; audio and haptics settings are removed when you uninstall the app.',
    ],
  },
  {
    title: 'Permissions',
    paragraphs: [
      'SNAPPIO does not request runtime permissions. The app manifest declares normal permissions used by Android/Expo runtime components: VIBRATE (optional haptic feedback), MODIFY_AUDIO_SETTINGS (game audio), WAKE_LOCK (bundled audio playback), and INTERNET / ACCESS_NETWORK_STATE (included by the React Native/Expo runtime but unused by gameplay).',
      'No camera, microphone, location, contacts, storage or advertising identifiers are used. The app does not read files outside its own private storage.',
    ],
  },
  {
    title: 'Children and third parties',
    paragraphs: [
      'The game contains no user-generated content, no chat, no external links and no third-party data collection. It is suitable for a general audience.',
    ],
  },
  {
    title: 'Changes',
    paragraphs: ['If this policy changes, the updated text will ship with a new app version and list a new effective date.'],
  },
  {
    title: 'Contact',
    paragraphs: [
      'For privacy questions, contact the developer at doanquochieu2104@gmail.com.',
    ],
  },
];

export default function PrivacyScreen() {
  const router = useRouter();

  return (
    <ScreenBackground colors={Gradients.levels}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <RoundButton glyph="‹" onPress={() => router.back()} accessibilityLabel="Go back" />
          <AppText variant="title" style={styles.headerTitle}>
            Privacy Policy
          </AppText>
          <View style={{ width: 46 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppText variant="caption" color={Palette.inkSoft} style={styles.effective}>
            Effective date: {PRIVACY_EFFECTIVE_DATE}
          </AppText>
          {SECTIONS.map((section) => (
            <View key={section.title} style={[styles.card, Shadows.soft]}>
              <AppText variant="label">{section.title}</AppText>
              {section.paragraphs.map((paragraph) => (
                <AppText
                  key={paragraph}
                  variant="caption"
                  color={Palette.inkSoft}
                  style={styles.paragraph}
                >
                  {paragraph}
                </AppText>
              ))}
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  headerTitle: { textAlign: 'center' },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },
  effective: { marginLeft: 4, marginBottom: Spacing.sm },
  card: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  paragraph: { marginTop: Spacing.sm, lineHeight: 18 },
});
