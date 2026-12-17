import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { ModalCard } from '@/components/common/ModalCard';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { RoundButton } from '@/components/common/RoundButton';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import { ToggleSwitch } from '@/components/common/ToggleSwitch';
import { VolumeSlider } from '@/components/common/VolumeSlider';
import { Gradients, Palette, Radius, Shadows, Spacing } from '@/constants/theme';
import { TOTAL_LEVELS } from '@/game/constants';
import { getCompletedCount, getTotalStars } from '@/game/engine/progression';
import { THEMES } from '@/game/levels/themes';
import { useT } from '@/i18n/useTranslation';
import { audioManager } from '@/services/audio/audio-manager';
import { haptics } from '@/services/haptics';
import { useProgressStore } from '@/stores/progress.store';
import { useSettingsStore } from '@/stores/settings.store';
import type { LanguagePreference } from '@/types/game';

const APP_VERSION = '1.0.0';
const LANGUAGE_OPTIONS: LanguagePreference[] = ['system', 'en', 'vi'];

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useT();
  const settings = useSettingsStore();
  const progress = useProgressStore((s) => s.progress);
  const resetProgress = useProgressStore((s) => s.resetProgress);
  const [confirmReset, setConfirmReset] = useState(false);

  const completed = getCompletedCount(progress);
  const stars = getTotalStars(progress);

  const doReset = () => {
    resetProgress();
    setConfirmReset(false);
    haptics.light();
  };

  const languageLabel = (option: LanguagePreference): string =>
    option === 'system'
      ? t('settings.languageSystem')
      : option === 'en'
        ? t('settings.languageEnglish')
        : t('settings.languageVietnamese');

  return (
    <ScreenBackground colors={Gradients.levels}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <RoundButton glyph="‹" onPress={() => router.back()} accessibilityLabel={t('common.back')} />
          <AppText variant="title" style={styles.headerTitle}>
            {t('settings.title')}
          </AppText>
          <View style={{ width: 46 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            {t('settings.playSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <SettingRow
              glyph="∞"
              glyphColor={Palette.sky}
              glyphBg={Palette.skySoft}
              title={t('settings.relaxedTitle')}
              subtitle={t('settings.relaxedSubtitle')}
            >
              <ToggleSwitch
                value={settings.relaxedMode}
                onValueChange={settings.setRelaxedMode}
                accent={Palette.sky}
                accessibilityLabel={t('settings.relaxedA11y')}
              />
            </SettingRow>
          </View>

          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            {t('settings.soundSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <SettingRow
              glyph="♪"
              glyphColor={Palette.coral}
              glyphBg={Palette.coralSoft}
              title={t('settings.musicTitle')}
              subtitle={t('settings.musicSubtitle')}
            >
              <ToggleSwitch
                value={settings.musicEnabled}
                onValueChange={(v) => {
                  settings.setMusicEnabled(v);
                  if (v) audioManager.playSfx('tap');
                }}
                accent={Palette.coral}
                accessibilityLabel={t('settings.musicEnabledA11y')}
              />
            </SettingRow>
            {settings.musicEnabled && (
              <View style={styles.sliderWrap}>
                <View style={styles.sliderLabelRow}>
                  <AppText variant="caption" color={Palette.inkSoft}>
                    {t('settings.musicVolume')}
                  </AppText>
                  <AppText variant="caption" color={Palette.ink}>
                    {Math.round(settings.musicVolume * 100)}%
                  </AppText>
                </View>
                <VolumeSlider
                  value={settings.musicVolume}
                  onChange={settings.setMusicVolume}
                  color={Palette.coral}
                  accessibilityLabel={t('settings.musicVolume')}
                />
              </View>
            )}

            <View style={styles.divider} />

            <SettingRow
              glyph="✦"
              glyphColor={Palette.success}
              glyphBg={Palette.mintSoft}
              title={t('settings.sfxTitle')}
              subtitle={t('settings.sfxSubtitle')}
            >
              <ToggleSwitch
                value={settings.sfxEnabled}
                onValueChange={(v) => {
                  settings.setSfxEnabled(v);
                  if (v) audioManager.playSfx('tap');
                }}
                accent={Palette.mint}
                accessibilityLabel={t('settings.sfxEnabledA11y')}
              />
            </SettingRow>
            {settings.sfxEnabled && (
              <View style={styles.sliderWrap}>
                <View style={styles.sliderLabelRow}>
                  <AppText variant="caption" color={Palette.inkSoft}>
                    {t('settings.sfxVolume')}
                  </AppText>
                  <AppText variant="caption" color={Palette.ink}>
                    {Math.round(settings.sfxVolume * 100)}%
                  </AppText>
                </View>
                <VolumeSlider
                  value={settings.sfxVolume}
                  onChange={(v) => {
                    settings.setSfxVolume(v);
                    audioManager.playSfx('tap');
                  }}
                  color={Palette.mint}
                  accessibilityLabel={t('settings.sfxVolumeA11y')}
                />
              </View>
            )}

            <View style={styles.divider} />

            <SettingRow
              glyph="≈"
              glyphColor={Palette.lavender}
              glyphBg={Palette.lavenderSoft}
              title={t('settings.hapticsTitle')}
              subtitle={t('settings.hapticsSubtitle')}
            >
              <ToggleSwitch
                value={settings.hapticsEnabled}
                onValueChange={(v) => {
                  settings.setHapticsEnabled(v);
                  if (v) haptics.light();
                }}
                accent={Palette.lavender}
                accessibilityLabel={t('settings.hapticsEnabledA11y')}
              />
            </SettingRow>
          </View>

          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            {t('settings.languageTitle')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body">{t('settings.languageTitle')}</AppText>
            <AppText variant="caption" color={Palette.inkSoft} style={{ marginTop: 1, marginBottom: Spacing.sm }}>
              {t('settings.languageSubtitle')}
            </AppText>
            <View style={styles.languageRow} accessibilityLabel={t('settings.languageA11y')}>
              {LANGUAGE_OPTIONS.map((option) => {
                const selected = settings.language === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      settings.setLanguage(option);
                      haptics.light();
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={languageLabel(option)}
                    style={({ pressed }) => [
                      styles.languageOption,
                      selected && styles.languageOptionSelected,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      color={selected ? '#FFFFFF' : Palette.ink}
                      style={styles.languageOptionText}
                      numberOfLines={2}
                    >
                      {languageLabel(option)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            {t('settings.progressSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <View style={styles.progressInfo}>
              <View style={{ flex: 1 }}>
                <AppText variant="body">{t('settings.savedProgressTitle')}</AppText>
                <AppText variant="caption" color={Palette.inkSoft} style={{ marginTop: 2 }}>
                  {t('settings.savedProgressSummary', {
                    completed,
                    total: TOTAL_LEVELS,
                    stars,
                    maxStars: TOTAL_LEVELS * 3,
                  })}
                </AppText>
              </View>
            </View>
            <Pressable
              onPress={() => setConfirmReset(true)}
              accessibilityRole="button"
              accessibilityLabel={t('settings.resetProgress')}
              style={({ pressed }) => [styles.dangerButton, pressed && { opacity: 0.8 }]}
            >
              <AppText variant="label" color={Palette.danger}>
                {t('settings.resetProgress')}
              </AppText>
            </Pressable>
          </View>

          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            {t('settings.aboutSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body">{t('settings.version', { version: APP_VERSION })}</AppText>
            <AppText variant="caption" color={Palette.inkSoft} style={{ marginTop: 4, lineHeight: 18 }}>
              {t('settings.aboutBody', { levels: TOTAL_LEVELS, themes: Object.keys(THEMES).length })}
            </AppText>
            <Pressable
              onPress={() => router.push('/privacy')}
              accessibilityRole="button"
              accessibilityLabel={t('settings.privacyPolicy')}
              style={({ pressed }) => [styles.privacyLink, pressed && { opacity: 0.7 }]}
            >
              <AppText variant="label" color={Palette.coralDark}>
                {t('settings.privacyPolicy')}
              </AppText>
              <AppText variant="body" color={Palette.inkSoft}>
                ›
              </AppText>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>

      <ModalCard visible={confirmReset} onRequestClose={() => setConfirmReset(false)}>
        <View style={{ alignItems: 'center' }}>
          <AppText variant="title" style={{ textAlign: 'center' }}>
            {t('settings.resetModalTitle')}
          </AppText>
          <AppText variant="body" color={Palette.inkSoft} style={{ textAlign: 'center', marginTop: 8 }}>
            {t('settings.resetModalBody', { totalLevels: TOTAL_LEVELS })}
          </AppText>
          <View style={styles.modalRow}>
            <PrimaryButton
              title={t('common.cancel')}
              onPress={() => setConfirmReset(false)}
              variant="ghost"
              size="md"
              style={{ flex: 1 }}
            />
            <PrimaryButton
              title={t('common.reset')}
              onPress={doReset}
              variant="coral"
              size="md"
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </ModalCard>
    </ScreenBackground>
  );
}

function SettingRow({
  glyph,
  glyphColor,
  glyphBg,
  title,
  subtitle,
  children,
}: {
  glyph: string;
  glyphColor: string;
  glyphBg: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: glyphBg }]}>
        <AppText style={{ fontSize: 18, lineHeight: 22, fontWeight: '900', color: glyphColor }}>{glyph}</AppText>
      </View>
      <View style={styles.rowText}>
        <AppText variant="body">{title}</AppText>
        <AppText variant="caption" color={Palette.inkSoft} style={{ marginTop: 1 }}>
          {subtitle}
        </AppText>
      </View>
      {children}
    </View>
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
  sectionLabel: { marginTop: Spacing.lg, marginBottom: Spacing.sm, marginLeft: 4 },
  card: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48 },
  rowIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1 },
  sliderWrap: { marginTop: Spacing.sm, paddingLeft: 38 + Spacing.md - 2 },
  sliderLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  divider: { height: 1, backgroundColor: Palette.creamDeep, marginVertical: Spacing.md },
  languageRow: { flexDirection: 'row', gap: 8 },
  languageOption: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Palette.creamDeep,
    backgroundColor: Palette.cream,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  languageOptionSelected: {
    backgroundColor: Palette.coral,
    borderColor: Palette.coral,
  },
  languageOptionText: { fontWeight: '700', textAlign: 'center', lineHeight: 17 },
  progressInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  dangerButton: {
    height: 46,
    borderRadius: Radius.pill,
    backgroundColor: Palette.roseSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.creamDeep,
  },
  modalRow: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl, width: '100%' },
});
