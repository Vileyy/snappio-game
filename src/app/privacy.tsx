import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { RoundButton } from '@/components/common/RoundButton';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import {
  Gradients,
  Palette,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
import type { TranslationKey } from '@/i18n';
import { useT } from '@/i18n/useTranslation';

const SECTIONS: { title: TranslationKey; paragraphs: TranslationKey[] }[] = [
  {
    title: 'privacy.s1t',
    paragraphs: ['privacy.s1p1'],
  },
  {
    title: 'privacy.s2t',
    paragraphs: ['privacy.s2p1', 'privacy.s2p2'],
  },
  {
    title: 'privacy.s3t',
    paragraphs: ['privacy.s3p1', 'privacy.s3p2'],
  },
  {
    title: 'privacy.s4t',
    paragraphs: ['privacy.s4p1'],
  },
  {
    title: 'privacy.s5t',
    paragraphs: ['privacy.s5p1'],
  },
  {
    title: 'privacy.s6t',
    paragraphs: ['privacy.s6p1'],
  },
];

export default function PrivacyScreen() {
  const router = useRouter();
  const { t } = useT();

  return (
    <ScreenBackground colors={Gradients.levels}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <RoundButton
            glyph="‹"
            onPress={() => router.back()}
            accessibilityLabel={t('common.back')}
          />
          <AppText variant="title" style={styles.headerTitle}>
            {t('privacy.title')}
          </AppText>
          <View style={{ width: 46 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <AppText
            variant="caption"
            color={Palette.inkSoft}
            style={styles.effective}
          >
            {t('privacy.effective')}
          </AppText>
          {SECTIONS.map((section) => (
            <View key={section.title} style={[styles.card, Shadows.soft]}>
              <AppText variant="label">{t(section.title)}</AppText>
              {section.paragraphs.map((paragraph) => (
                <AppText
                  key={paragraph}
                  variant="caption"
                  color={Palette.inkSoft}
                  style={styles.paragraph}
                >
                  {t(paragraph)}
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
  headerTitle: { textAlign: 'center', flexShrink: 1 },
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
