import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { ModalCard } from '@/components/common/ModalCard';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { RoundButton } from '@/components/common/RoundButton';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import { ToggleSwitch } from '@/components/common/ToggleSwitch';
import { VolumeSlider } from '@/components/common/VolumeSlider';
import {
  Fonts,
  Gradients,
  Palette,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
import { TOTAL_LEVELS } from '@/game/constants';
import {
  PALETTES,
  STICKERS,
  isRequirementMet,
  unlockStats,
  type UnlockRequirement,
} from '@/game/unlockables';
import { getCompletedCount, getTotalStars } from '@/game/engine/progression';
import { THEMES } from '@/game/levels/themes';
import { useT } from '@/i18n/useTranslation';
import { audioManager } from '@/services/audio/audio-manager';
import {
  createBackup,
  parseBackup,
  type BackupError,
  type BackupSnapshot,
  type BackupSummary,
} from '@/services/persistence/backup';
import { haptics } from '@/services/haptics';
import { useDailyStore } from '@/stores/daily.store';
import { useProgressStore } from '@/stores/progress.store';
import { useSettingsStore } from '@/stores/settings.store';
import type {
  LanguagePreference,
  MusicTrackPreference,
  SettingsData,
} from '@/types/game';

const APP_VERSION = '1.0.10';
const LANGUAGE_OPTIONS: LanguagePreference[] = ['system', 'en', 'vi'];
const MUSIC_TRACK_OPTIONS: MusicTrackPreference[] = [
  'auto',
  'calm',
  'cozy',
  'bright',
];

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useT();
  const settings = useSettingsStore();
  const progress = useProgressStore((s) => s.progress);
  const resetProgress = useProgressStore((s) => s.resetProgress);
  const replaceProgress = useProgressStore((s) => s.replaceProgress);
  const resetDaily = useDailyStore((s) => s.resetDaily);
  const replaceSettings = useSettingsStore((s) => s.replaceSettings);
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<BackupError | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupSnapshot | null>(
    null,
  );
  const [importSummary, setImportSummary] = useState<BackupSummary | null>(
    null,
  );
  const [importDone, setImportDone] = useState(false);

  const completed = getCompletedCount(progress);
  const stars = getTotalStars(progress);
  const unlocks = unlockStats(progress);
  const requirementLabel = (req: UnlockRequirement): string => {
    if (req.kind === 'stars')
      return t('cosmetic.lockedStars', { count: req.value });
    if (req.kind === 'stamps')
      return t('cosmetic.lockedStamps', { count: req.value });
    return t('cosmetic.unlocked');
  };

  const doReset = () => {
    resetProgress();
    resetDaily();
    setConfirmReset(false);
    haptics.light();
  };

  const currentSettings = (): SettingsData => ({
    version: settings.version,
    musicEnabled: settings.musicEnabled,
    musicTrack: settings.musicTrack,
    sfxEnabled: settings.sfxEnabled,
    musicVolume: settings.musicVolume,
    sfxVolume: settings.sfxVolume,
    hapticsEnabled: settings.hapticsEnabled,
    relaxedMode: settings.relaxedMode,
    challengeMode: settings.challengeMode,
    gentleSnap: settings.gentleSnap === true,
    relaxedNudgeSeen: settings.relaxedNudgeSeen,
    language: settings.language,
  });

  const doExport = async () => {
    setBackupError(null);
    try {
      const message = createBackup(progress, currentSettings(), {
        appVersion: APP_VERSION,
      });
      await Share.share({ title: t('settings.backupShareTitle'), message });
    } catch {
      setBackupError(t('settings.backupExportFailed'));
    }
  };

  const closeImport = () => {
    setImportOpen(false);
    setImportText('');
    setImportError(null);
    setPendingBackup(null);
    setImportSummary(null);
    setImportDone(false);
  };

  const openImport = () => {
    setImportText('');
    setImportError(null);
    setPendingBackup(null);
    setImportSummary(null);
    setImportDone(false);
    setImportOpen(true);
  };

  const checkImport = () => {
    const result = parseBackup(importText);
    if (!result.ok) {
      setImportError(result.error);
      setPendingBackup(null);
      setImportSummary(null);
      return;
    }
    setImportError(null);
    setPendingBackup(result.snapshot);
    setImportSummary(result.summary);
  };

  const confirmImport = () => {
    if (!pendingBackup) return;
    replaceProgress(pendingBackup.progress);
    replaceSettings(pendingBackup.settings);
    haptics.light();
    setPendingBackup(null);
    setImportDone(true);
  };

  const backupErrorText = (error: BackupError): string => {
    switch (error) {
      case 'invalid-json':
        return t('settings.backupErrorInvalidJson');
      case 'invalid-format':
        return t('settings.backupErrorInvalidFormat');
      case 'unsupported-version':
        return t('settings.backupErrorUnsupportedVersion');
      case 'invalid-progress':
        return t('settings.backupErrorInvalidProgress');
      case 'invalid-settings':
        return t('settings.backupErrorInvalidSettings');
    }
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
          <RoundButton
            glyph="‹"
            onPress={() => router.back()}
            accessibilityLabel={t('common.back')}
          />
          <AppText variant="title" style={styles.headerTitle}>
            {t('settings.title')}
          </AppText>
          <View style={{ width: 46 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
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
                disabled={settings.challengeMode}
              />
            </SettingRow>
            <View style={styles.divider} />
            <SettingRow
              glyph="⚑"
              glyphColor={Palette.coralDark}
              glyphBg={Palette.coralSoft}
              title={t('settings.challengeTitle')}
              subtitle={t('settings.challengeSubtitle')}
            >
              <ToggleSwitch
                value={settings.challengeMode}
                onValueChange={settings.setChallengeMode}
                accent={Palette.coral}
                accessibilityLabel={t('settings.challengeA11y')}
              />
            </SettingRow>
            <View style={styles.divider} />
            <SettingRow
              glyph="◎"
              glyphColor={Palette.lavender}
              glyphBg={Palette.lavenderSoft}
              title={t('settings.gentleSnapTitle')}
              subtitle={t('settings.gentleSnapSubtitle')}
            >
              <ToggleSwitch
                value={settings.gentleSnap === true}
                onValueChange={settings.setGentleSnap}
                accent={Palette.lavender}
                accessibilityLabel={t('settings.gentleSnapA11y')}
              />
            </SettingRow>
          </View>

          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
            {t('settings.appearanceSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body">{t('settings.paletteTitle')}</AppText>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 1 }}
            >
              {t('settings.paletteSubtitle')}
            </AppText>
            <View style={styles.cosmeticGrid}>
              {PALETTES.map((item) => {
                const unlocked = isRequirementMet(item.requirement, unlocks);
                const selected =
                  (progress.selectedPalette ?? 'default') === item.id;
                const name = t(`palette.${item.id}`);
                const status = unlocked
                  ? selected
                    ? t('cosmetic.selected')
                    : t('cosmetic.unlocked')
                  : requirementLabel(item.requirement);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      if (!unlocked) return;
                      useProgressStore.getState().setPalette(item.id);
                      haptics.light();
                    }}
                    disabled={!unlocked}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !unlocked, selected }}
                    accessibilityLabel={`${name}, ${status}`}
                    style={({ pressed }) => [
                      styles.cosmeticOption,
                      selected && styles.cosmeticSelected,
                      !unlocked && styles.cosmeticLocked,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <View style={styles.swatchRow}>
                      <View
                        style={[
                          styles.swatch,
                          {
                            backgroundColor:
                              item.frame ??
                              (item.id === 'default'
                                ? Palette.coral
                                : Palette.inkSoft),
                          },
                        ]}
                      />
                      <View
                        style={[
                          styles.swatch,
                          {
                            backgroundColor:
                              item.insert ??
                              (item.id === 'default'
                                ? Palette.cream
                                : Palette.creamDeep),
                          },
                        ]}
                      />
                    </View>
                    <AppText
                      variant="caption"
                      color={unlocked ? Palette.ink : Palette.inkSoft}
                      style={{ fontWeight: '700', textAlign: 'center' }}
                    >
                      {name}
                    </AppText>
                    <AppText
                      variant="caption"
                      color={selected ? Palette.coralDark : Palette.inkSoft}
                      style={{ textAlign: 'center', lineHeight: 16 }}
                    >
                      {status}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.divider} />

            <AppText variant="body">{t('settings.stickerTitle')}</AppText>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 1 }}
            >
              {t('settings.stickerSubtitle')}
            </AppText>
            <View style={styles.stickerList}>
              {STICKERS.map((item) => {
                const unlocked = isRequirementMet(item.requirement, unlocks);
                const selected =
                  (progress.selectedSticker ?? 'star') === item.id;
                const name = t(`sticker.${item.id}`);
                const status = unlocked
                  ? selected
                    ? t('cosmetic.selected')
                    : t('cosmetic.unlocked')
                  : requirementLabel(item.requirement);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      if (!unlocked) return;
                      useProgressStore.getState().setSticker(item.id);
                      haptics.light();
                    }}
                    disabled={!unlocked}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !unlocked, selected }}
                    accessibilityLabel={`${name}, ${status}`}
                    style={({ pressed }) => [
                      styles.stickerRow,
                      selected && styles.cosmeticSelected,
                      !unlocked && styles.cosmeticLocked,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <View
                      style={[
                        styles.stickerBadge,
                        {
                          backgroundColor: selected
                            ? Palette.lavender
                            : Palette.lavenderSoft,
                        },
                      ]}
                    >
                      <AppText
                        style={[
                          styles.stickerGlyph,
                          {
                            color: selected
                              ? '#FFFFFF'
                              : unlocked
                                ? Palette.lavender
                                : Palette.inkFaint,
                          },
                        ]}
                      >
                        {item.glyph}
                      </AppText>
                    </View>
                    <View style={styles.stickerText}>
                      <AppText
                        variant="label"
                        color={unlocked ? Palette.ink : Palette.inkSoft}
                      >
                        {name}
                      </AppText>
                      <AppText
                        variant="caption"
                        color={selected ? Palette.coralDark : Palette.inkSoft}
                        style={{ lineHeight: 17 }}
                      >
                        {status}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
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
            <View style={styles.sliderWrap}>
              <AppText variant="caption" color={Palette.inkSoft}>
                {t('settings.musicTrackTitle')}
              </AppText>
              <AppText
                variant="caption"
                color={Palette.inkSoft}
                style={{ lineHeight: 16, marginTop: 1 }}
              >
                {t('settings.musicTrackSubtitle')}
              </AppText>
              <View
                style={styles.trackRow}
                accessibilityLabel={t('settings.musicTrackA11y')}
              >
                {MUSIC_TRACK_OPTIONS.map((option) => {
                  const selected = settings.musicTrack === option;
                  const label = t(`musicTrack.${option}`);
                  return (
                    <Pressable
                      key={option}
                      onPress={() => {
                        settings.setMusicTrack(option);
                        haptics.light();
                        if (settings.musicEnabled) audioManager.playSfx('tap');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={label}
                      style={({ pressed }) => [
                        styles.trackOption,
                        selected && styles.trackOptionSelected,
                        pressed && { opacity: 0.8 },
                      ]}
                    >
                      <AppText
                        variant="caption"
                        color={selected ? Palette.coralDark : Palette.ink}
                        style={styles.trackOptionText}
                      >
                        {label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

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

          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
            {t('settings.languageTitle')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body">{t('settings.languageTitle')}</AppText>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 1, marginBottom: Spacing.sm }}
            >
              {t('settings.languageSubtitle')}
            </AppText>
            <View
              style={styles.languageRow}
              accessibilityLabel={t('settings.languageA11y')}
            >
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

          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
            {t('settings.progressSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <View style={styles.progressInfo}>
              <View style={{ flex: 1 }}>
                <AppText variant="body">
                  {t('settings.savedProgressTitle')}
                </AppText>
                <AppText
                  variant="caption"
                  color={Palette.inkSoft}
                  style={{ marginTop: 2 }}
                >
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
              style={({ pressed }) => [
                styles.dangerButton,
                pressed && { opacity: 0.8 },
              ]}
            >
              <AppText variant="label" color={Palette.danger}>
                {t('settings.resetProgress')}
              </AppText>
            </Pressable>
          </View>

          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
            {t('settings.backupSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body">{t('settings.backupTitle')}</AppText>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 2 }}
            >
              {t('settings.backupSubtitle')}
            </AppText>
            {backupError && (
              <AppText
                variant="caption"
                color={Palette.danger}
                style={{ marginTop: Spacing.sm }}
              >
                {backupError}
              </AppText>
            )}
            <View style={styles.backupButtons}>
              <PrimaryButton
                title={t('settings.backupExport')}
                onPress={() => void doExport()}
                variant="ghost"
                size="md"
              />
              <PrimaryButton
                title={t('settings.backupImport')}
                onPress={openImport}
                variant="ghost"
                size="md"
              />
            </View>
          </View>

          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
            {t('settings.aboutSection')}
          </AppText>
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body">
              {t('settings.version', { version: APP_VERSION })}
            </AppText>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 4, lineHeight: 18 }}
            >
              {t('settings.aboutBody', {
                levels: TOTAL_LEVELS,
                themes: Object.keys(THEMES).length,
              })}
            </AppText>
            <Pressable
              onPress={() => router.push('/privacy')}
              accessibilityRole="button"
              accessibilityLabel={t('settings.privacyPolicy')}
              style={({ pressed }) => [
                styles.privacyLink,
                pressed && { opacity: 0.7 },
              ]}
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

      <ModalCard
        visible={confirmReset}
        onRequestClose={() => setConfirmReset(false)}
      >
        <View style={{ alignItems: 'center' }}>
          <AppText variant="title" style={{ textAlign: 'center' }}>
            {t('settings.resetModalTitle')}
          </AppText>
          <AppText
            variant="body"
            color={Palette.inkSoft}
            style={{ textAlign: 'center', marginTop: 8 }}
          >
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

      <ModalCard
        visible={importOpen}
        onRequestClose={closeImport}
        keyboardAware
      >
        {importDone ? (
          <View style={styles.backupModal}>
            <AppText variant="title" style={{ textAlign: 'center' }}>
              {t('settings.backupImportDoneTitle')}
            </AppText>
            <AppText
              variant="body"
              color={Palette.inkSoft}
              style={{ textAlign: 'center', marginTop: 8 }}
            >
              {t('settings.backupImportDoneBody')}
            </AppText>
            <PrimaryButton
              title={t('settings.backupDone')}
              onPress={closeImport}
              variant="coral"
              size="md"
              style={{ marginTop: Spacing.xl, alignSelf: 'stretch' }}
            />
          </View>
        ) : pendingBackup && importSummary ? (
          <View style={styles.backupModal}>
            <AppText variant="title" style={{ textAlign: 'center' }}>
              {t('settings.backupImportConfirmTitle')}
            </AppText>
            <AppText
              variant="body"
              color={Palette.inkSoft}
              style={{ textAlign: 'center', marginTop: 8 }}
            >
              {t('settings.backupImportSummary', {
                completed: importSummary.completed,
                total: importSummary.totalLevels,
                stars: importSummary.stars,
                maxStars: importSummary.maxStars,
                date: importSummary.exportedAt.slice(0, 10) || '—',
              })}
            </AppText>
            <View style={styles.modalRow}>
              <PrimaryButton
                title={t('common.cancel')}
                onPress={closeImport}
                variant="ghost"
                size="md"
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title={t('settings.backupImportConfirm')}
                onPress={confirmImport}
                variant="coral"
                size="md"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : (
          <View style={styles.backupModal}>
            <AppText variant="title" style={{ textAlign: 'center' }}>
              {t('settings.backupImportTitle')}
            </AppText>
            <AppText
              variant="body"
              color={Palette.inkSoft}
              style={{ textAlign: 'center', marginTop: 8 }}
            >
              {t('settings.backupImportHint')}
            </AppText>
            <TextInput
              value={importText}
              onChangeText={(value) => {
                setImportText(value);
                if (importError) setImportError(null);
              }}
              multiline
              placeholder={t('settings.backupPlaceholder')}
              placeholderTextColor={Palette.inkSoft}
              style={styles.backupInput}
              textAlignVertical="top"
              accessibilityLabel={t('settings.backupImportHint')}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {importError && (
              <AppText
                variant="caption"
                color={Palette.danger}
                style={{ marginTop: Spacing.sm }}
              >
                {backupErrorText(importError)}
              </AppText>
            )}
            <View style={styles.modalRow}>
              <PrimaryButton
                title={t('common.cancel')}
                onPress={closeImport}
                variant="ghost"
                size="md"
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title={t('settings.backupCheck')}
                onPress={checkImport}
                variant="coral"
                size="md"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        )}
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
        <AppText
          style={{
            fontSize: 18,
            lineHeight: 22,
            fontWeight: '900',
            color: glyphColor,
          }}
        >
          {glyph}
        </AppText>
      </View>
      <View style={styles.rowText}>
        <AppText variant="body">{title}</AppText>
        <AppText
          variant="caption"
          color={Palette.inkSoft}
          style={{ marginTop: 1 }}
        >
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
  sectionLabel: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    marginLeft: 4,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 48,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1 },
  cosmeticGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  cosmeticOption: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 132,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Palette.creamDeep,
    backgroundColor: Palette.cream,
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cosmeticSelected: {
    borderColor: Palette.coral,
    backgroundColor: Palette.coralSoft,
  },
  cosmeticLocked: { opacity: 0.68 },
  swatchRow: { flexDirection: 'row', gap: 3 },
  swatch: { width: 16, height: 16, borderRadius: 8 },
  stickerList: { marginTop: Spacing.sm, gap: Spacing.sm },
  stickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 58,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Palette.creamDeep,
    backgroundColor: Palette.cream,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  stickerBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerGlyph: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
  },
  stickerText: { flex: 1, gap: 1 },
  sliderWrap: { marginTop: Spacing.sm, paddingLeft: 38 + Spacing.md - 2 },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  trackRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  trackOption: {
    flexGrow: 1,
    flexBasis: '47%',
    minHeight: 42,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Palette.creamDeep,
    backgroundColor: Palette.cream,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  trackOptionSelected: {
    backgroundColor: Palette.coralSoft,
    borderColor: Palette.coral,
  },
  trackOptionText: { fontWeight: '700', textAlign: 'center', lineHeight: 16 },
  divider: {
    height: 1,
    backgroundColor: Palette.creamDeep,
    marginVertical: Spacing.md,
  },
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
  languageOptionText: {
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 17,
  },
  progressInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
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
  modalRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xl,
    width: '100%',
  },
  backupButtons: { marginTop: Spacing.md, gap: Spacing.sm },
  backupModal: { alignItems: 'center', width: '100%' },
  backupInput: {
    alignSelf: 'stretch',
    marginTop: Spacing.md,
    minHeight: 120,
    maxHeight: 200,
    borderWidth: 1.5,
    borderColor: Palette.creamDeep,
    borderRadius: Radius.md,
    backgroundColor: Palette.cream,
    padding: 12,
    color: Palette.ink,
    fontSize: 13,
  },
});
