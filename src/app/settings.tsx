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
import { audioManager } from '@/services/audio/audio-manager';
import { haptics } from '@/services/haptics';
import { useProgressStore } from '@/stores/progress.store';
import { useSettingsStore } from '@/stores/settings.store';

const APP_VERSION = '1.0.0';

export default function SettingsScreen() {
  const router = useRouter();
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

  return (
    <ScreenBackground colors={Gradients.levels}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <RoundButton glyph="‹" onPress={() => router.back()} accessibilityLabel="Go back" />
          <AppText variant="title" style={styles.headerTitle}>
            Settings
          </AppText>
          <View style={{ width: 46 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            Play
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <SettingRow
              glyph="∞"
              glyphColor={Palette.sky}
              glyphBg={Palette.skySoft}
              title="Relaxed mode"
              subtitle="No countdown — tidy at your own pace"
            >
              <ToggleSwitch
                value={settings.relaxedMode}
                onValueChange={settings.setRelaxedMode}
                accent={Palette.sky}
                accessibilityLabel="Relaxed mode, no countdown"
              />
            </SettingRow>
          </View>

          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            Sound &amp; feel
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <SettingRow
              glyph="♪"
              glyphColor={Palette.coral}
              glyphBg={Palette.coralSoft}
              title="Music"
              subtitle="Calm looping soundtrack"
            >
              <ToggleSwitch
                value={settings.musicEnabled}
                onValueChange={(v) => {
                  settings.setMusicEnabled(v);
                  if (v) audioManager.playSfx('tap');
                }}
                accent={Palette.coral}
                accessibilityLabel="Music enabled"
              />
            </SettingRow>
            {settings.musicEnabled && (
              <View style={styles.sliderWrap}>
                <View style={styles.sliderLabelRow}>
                  <AppText variant="caption" color={Palette.inkSoft}>
                    Music volume
                  </AppText>
                  <AppText variant="caption" color={Palette.ink}>
                    {Math.round(settings.musicVolume * 100)}%
                  </AppText>
                </View>
                <VolumeSlider
                  value={settings.musicVolume}
                  onChange={settings.setMusicVolume}
                  color={Palette.coral}
                  accessibilityLabel="Music volume"
                />
              </View>
            )}

            <View style={styles.divider} />

            <SettingRow
              glyph="✦"
              glyphColor={Palette.success}
              glyphBg={Palette.mintSoft}
              title="Sound effects"
              subtitle="Pops, snaps and chimes"
            >
              <ToggleSwitch
                value={settings.sfxEnabled}
                onValueChange={(v) => {
                  settings.setSfxEnabled(v);
                  if (v) audioManager.playSfx('tap');
                }}
                accent={Palette.mint}
                accessibilityLabel="Sound effects enabled"
              />
            </SettingRow>
            {settings.sfxEnabled && (
              <View style={styles.sliderWrap}>
                <View style={styles.sliderLabelRow}>
                  <AppText variant="caption" color={Palette.inkSoft}>
                    Effects volume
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
                  accessibilityLabel="Sound effects volume"
                />
              </View>
            )}

            <View style={styles.divider} />

            <SettingRow
              glyph="≈"
              glyphColor={Palette.lavender}
              glyphBg={Palette.lavenderSoft}
              title="Haptics"
              subtitle="Gentle vibration on snap and select"
            >
              <ToggleSwitch
                value={settings.hapticsEnabled}
                onValueChange={(v) => {
                  settings.setHapticsEnabled(v);
                  if (v) haptics.light();
                }}
                accent={Palette.lavender}
                accessibilityLabel="Haptics enabled"
              />
            </SettingRow>
          </View>

          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            Progress
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <View style={styles.progressInfo}>
              <View style={{ flex: 1 }}>
                <AppText variant="body">Your saved progress</AppText>
                <AppText variant="caption" color={Palette.inkSoft} style={{ marginTop: 2 }}>
                  {completed} of {TOTAL_LEVELS} levels · {stars} of {TOTAL_LEVELS * 3} stars
                </AppText>
              </View>
            </View>
            <Pressable
              onPress={() => setConfirmReset(true)}
              accessibilityRole="button"
              accessibilityLabel="Reset progress"
              style={({ pressed }) => [styles.dangerButton, pressed && { opacity: 0.8 }]}
            >
              <AppText variant="label" color={Palette.danger}>
                Reset Progress
              </AppText>
            </Pressable>
          </View>

          <AppText variant="tiny" color={Palette.inkSoft} style={styles.sectionLabel}>
            About
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body">SNAPPIO · Version {APP_VERSION}</AppText>
            <AppText variant="caption" color={Palette.inkSoft} style={{ marginTop: 4, lineHeight: 18 }}>
              {`${TOTAL_LEVELS} cozy organizing puzzles across ${Object.keys(THEMES).length} themed rooms. Works offline. No ads, no accounts, no tracking.`}
            </AppText>
            <Pressable
              onPress={() => router.push('/privacy')}
              accessibilityRole="button"
              accessibilityLabel="Privacy Policy"
              style={({ pressed }) => [styles.privacyLink, pressed && { opacity: 0.7 }]}
            >
              <AppText variant="label" color={Palette.coralDark}>
                Privacy Policy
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
            Reset all progress?
          </AppText>
          <AppText variant="body" color={Palette.inkSoft} style={{ textAlign: 'center', marginTop: 8 }}>
            This clears every star and best score and re-locks levels 2–{TOTAL_LEVELS}. Your audio and haptics
            settings are kept.
          </AppText>
          <View style={styles.modalRow}>
            <PrimaryButton
              title="Cancel"
              onPress={() => setConfirmReset(false)}
              variant="ghost"
              size="md"
              style={{ flex: 1 }}
            />
            <PrimaryButton title="Reset" onPress={doReset} variant="coral" size="md" style={{ flex: 1 }} />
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
