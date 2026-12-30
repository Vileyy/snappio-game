import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SantaHat } from '@/components/common/SantaHat';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import { ToggleSwitch } from '@/components/common/ToggleSwitch';
import { TOTAL_LEVELS } from '@/game/constants';
import {
  displayStreak,
  generateDailyLevel,
  isDailyCompleted,
  localDateKey,
} from '@/game/daily';
import { buildAlbum, summarizeAlbum } from '@/game/album';
import { evaluateDailyGoals } from '@/game/daily-goals';
import {
  WEEKLY_TRAY_COUNT,
  hasWeeklyBadge,
  localWeekKey,
  weeklyNextTray,
  weeklyProgressFor,
} from '@/game/weekly';
import {
  getChallengeCompletedCount,
  getChallengeStars,
  getCompletedCount,
  getContinueLevelId,
  getTotalStars,
} from '@/game/engine/progression';
import { getLevelById } from '@/game/levels/levels';
import { THEMES, getTheme } from '@/game/levels/themes';
import { getItemAsset } from '@/game/objects/item-assets';
import { isHolidaySeason } from '@/game/seasonal';
import {
  Gradients,
  Holiday,
  Palette,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { audioManager } from '@/services/audio/audio-manager';
import { haptics } from '@/services/haptics';
import { useDailyStore } from '@/stores/daily.store';
import { useProgressStore } from '@/stores/progress.store';

const LOGO = require('../../assets/images/icon.png') as number;
const PREVIEW_ROTATIONS = [-9, 7, -5, 10, -7, 6, -8, 9];
const PREVIEW_OFFSETS = [0, 4, -3, 3, -4, 2, -2, 4];

export default function HomeScreen() {
  const router = useRouter();
  const { t, themeName, levelName } = useT();
  const progress = useProgressStore((s) => s.progress);
  const syncDailyGoals = useProgressStore((s) => s.syncDailyGoals);
  const daily = useDailyStore((s) => s.daily);
  const todayKey = localDateKey();
  const dailyDone = isDailyCompleted(daily, todayKey);
  const dailyStreak = displayStreak(daily, todayKey);
  const dailyGoals = evaluateDailyGoals(progress, todayKey);
  const goalsDoneCount = dailyGoals.filter((goal) => goal.done).length;
  useEffect(() => {
    syncDailyGoals(todayKey, dailyDone);
  }, [syncDailyGoals, todayKey, dailyDone]);
  const dailyLevel = generateDailyLevel(todayKey, { streak: dailyStreak });
  const [dailyHard, setDailyHard] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const dailyTheme = getTheme(dailyLevel.theme);
  const dailyThemeName = themeName(dailyLevel.theme, dailyTheme.name);
  const totalStars = getTotalStars(progress);
  const completed = getCompletedCount(progress);
  const challengeCompleted = getChallengeCompletedCount(progress);
  const challengeStars = getChallengeStars(progress);
  const continueId = getContinueLevelId(progress, TOTAL_LEVELS);
  const continueLevel = getLevelById(continueId);
  const theme = getTheme(continueLevel?.theme ?? 'study');
  const previewModels = (continueLevel?.items ?? []).map((item) => item.model);
  const previewRows =
    previewModels.length <= 4
      ? [previewModels]
      : [
          previewModels.slice(0, Math.ceil(previewModels.length / 2)),
          previewModels.slice(Math.ceil(previewModels.length / 2)),
        ];
  const album = summarizeAlbum(buildAlbum(progress));
  const weekKey = localWeekKey();
  const weekly = weeklyProgressFor(progress, weekKey);
  const weeklyDone = weekly.completed.length;
  const weeklyNext = weeklyNextTray(progress, weekKey);
  const weeklyHasBadge = hasWeeklyBadge(progress, weekKey);
  const weeklyCaption = t('weekly.progress', {
    done: weeklyDone,
    total: WEEKLY_TRAY_COUNT,
  });
  const endlessBest = progress.endlessBest;
  const endlessCaption = endlessBest
    ? t('endless.bestShort', { score: endlessBest.totalScore })
    : t('endless.noBest');
  const endlessA11y = endlessBest
    ? t('endless.bestA11y', {
        trays: endlessBest.traysCleared,
        score: endlessBest.totalScore,
        stars: endlessBest.totalStars,
      })
    : t('endless.noBest');
  const holiday = isHolidaySeason(new Date());

  useEffect(() => {
    audioManager.setMusicTrack('calm');
  }, []);

  const goPlay = () => {
    audioManager.playSfx('tap');
    haptics.light();
    router.push({ pathname: '/game/[id]', params: { id: String(continueId) } });
  };
  const goLevels = () => {
    audioManager.playSfx('tap');
    router.push('/levels');
  };
  const goAlbum = () => {
    audioManager.playSfx('tap');
    router.push('/album');
  };
  const goDaily = () => {
    audioManager.playSfx('tap');
    haptics.light();
    router.push({
      pathname: '/game/[id]',
      params: { id: 'daily', hard: dailyHard ? '1' : '0' },
    });
  };
  const goWeekly = () => {
    audioManager.playSfx('tap');
    haptics.light();
    router.push({
      pathname: '/game/[id]',
      params: { id: 'weekly', tray: String(weeklyNext) },
    });
  };
  const goEndless = () => {
    audioManager.playSfx('tap');
    haptics.light();
    router.push({ pathname: '/game/[id]', params: { id: 'endless' } });
  };
  const goSettings = () => {
    audioManager.playSfx('tap');
    router.push('/settings');
  };
  const goAchievements = () => {
    audioManager.playSfx('tap');
    router.push('/achievements');
  };

  return (
    <ScreenBackground colors={Gradients.home}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.topRow}>
            <View style={styles.brand}>
              <View style={styles.logoWrap}>
                <Image source={LOGO} style={styles.logo} resizeMode="contain" />
                {holiday && <SantaHat size={22} style={styles.logoHat} />}
              </View>
              <View style={styles.brandText}>
                <AppText
                  variant="heading"
                  color={Palette.coralDark}
                  numberOfLines={1}
                >
                  SNAPPIO
                </AppText>
                {holiday && (
                  <AppText
                    variant="tiny"
                    color={Holiday.redInk}
                    numberOfLines={2}
                  >
                    {t('home.holidayGreeting')}
                  </AppText>
                )}
              </View>
            </View>
            <PrimaryButton
              title={t('home.settings')}
              onPress={goSettings}
              variant="ghost"
              size="sm"
            />
          </View>

          <View style={[styles.card, styles.heroCard, Shadows.soft]}>
            <View style={styles.progressHeader}>
              <AppText variant="label" color={Palette.ink}>
                {t('home.progressTitle')}
              </AppText>
              <AppText variant="label" color={Palette.inkSoft}>
                {completed}/{TOTAL_LEVELS}
              </AppText>
            </View>
            <ProgressBar
              value={completed / TOTAL_LEVELS}
              color={theme.accent}
              trackColor={Palette.creamDeep}
              height={10}
            />
            <View style={styles.nextRow}>
              <View
                style={[styles.themeDot, { backgroundColor: theme.accent }]}
              />
              <AppText
                variant="caption"
                color={Palette.inkSoft}
                style={{ flex: 1 }}
                numberOfLines={2}
              >
                {completed >= TOTAL_LEVELS
                  ? t('home.allComplete')
                  : t('home.upNext', {
                      theme: themeName(
                        continueLevel?.theme ?? 'study',
                        theme.name,
                      ),
                      level: levelName(continueId, continueLevel?.name ?? ''),
                    })}
              </AppText>
              <AppText variant="caption" color={Palette.inkSoft}>
                ★ {totalStars}/{TOTAL_LEVELS * 3}
              </AppText>
            </View>
            {challengeCompleted > 0 && (
              <AppText variant="tiny" color={Palette.coralDark}>
                {t('home.challengeProgress', {
                  completed: challengeCompleted,
                  total: TOTAL_LEVELS,
                  stars: challengeStars,
                })}
              </AppText>
            )}
            {previewModels.length > 0 && (
              <View
                style={[styles.preview, { backgroundColor: theme.accentSoft }]}
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
              >
                {previewRows.map((row, rowIndex) => (
                  <View key={rowIndex} style={styles.previewRow}>
                    {row.map((model, index) => {
                      const slot = (rowIndex * 4 + index) % 8;
                      return (
                        <Image
                          key={`${model}-${index}`}
                          source={getItemAsset(model)}
                          style={[
                            styles.previewItem,
                            {
                              transform: [
                                {
                                  rotate: `${PREVIEW_ROTATIONS[slot]}deg`,
                                },
                                { translateY: PREVIEW_OFFSETS[slot] },
                              ],
                            },
                          ]}
                          resizeMode="contain"
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
            )}
            <PrimaryButton
              title={
                completed >= TOTAL_LEVELS
                  ? t('home.playAgain')
                  : t('home.playLevel', { id: continueId })
              }
              onPress={goPlay}
              variant="coral"
              size="lg"
              icon={<PlayTriangle />}
              style={styles.playButton}
            />
          </View>

          <View style={[styles.card, Shadows.soft]}>
            <View style={styles.modeRow}>
              <View style={styles.modeInfo}>
                <View style={styles.modeHeader}>
                  <AppText
                    variant="label"
                    color={Palette.ink}
                    numberOfLines={1}
                  >
                    {t('daily.title')}
                  </AppText>
                  {dailyStreak > 0 && (
                    <View
                      style={[
                        styles.pill,
                        { backgroundColor: `${dailyTheme.accent}1F` },
                      ]}
                    >
                      <AppText variant="caption" color={dailyTheme.accent}>
                        {dailyStreak}
                      </AppText>
                    </View>
                  )}
                </View>
                <AppText
                  variant="caption"
                  color={Palette.inkSoft}
                  style={styles.modeSubtitle}
                  numberOfLines={2}
                >
                  {dailyDone
                    ? t('daily.doneSubtitle', { theme: dailyThemeName })
                    : t('daily.subtitle', { theme: dailyThemeName })}
                </AppText>
              </View>
              <PrimaryButton
                title={dailyDone ? t('daily.replay') : t('daily.play')}
                onPress={goDaily}
                variant="ghost"
                size="sm"
              />
            </View>
            <View style={styles.hardRow}>
              <AppText variant="caption" color={Palette.inkSoft}>
                {t('daily.hardToggle')}
              </AppText>
              <ToggleSwitch
                value={dailyHard}
                onValueChange={setDailyHard}
                accent={dailyTheme.accent}
                accessibilityLabel={t('daily.hardA11y')}
              />
            </View>

            <View style={styles.tileRow}>
              <Pressable
                onPress={goWeekly}
                accessibilityRole="button"
                accessibilityLabel={`${t('weekly.title')} · ${weeklyCaption}`}
                style={({ pressed }) => [
                  styles.modeTile,
                  pressed && styles.pressed,
                ]}
              >
                <AppText
                  variant="caption"
                  color={Palette.ink}
                  style={styles.tileTitle}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {t('weekly.title')}
                </AppText>
                <View style={styles.tileStatusRow}>
                  <AppText
                    variant="caption"
                    color={weeklyHasBadge ? Palette.success : Palette.inkSoft}
                    style={styles.tileStatus}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {weeklyCaption}
                  </AppText>
                  <AppText variant="caption" color={Palette.inkSoft}>
                    ›
                  </AppText>
                </View>
              </Pressable>
              <Pressable
                onPress={goEndless}
                accessibilityRole="button"
                accessibilityLabel={`${t('endless.title')} · ${endlessA11y}`}
                style={({ pressed }) => [
                  styles.modeTile,
                  pressed && styles.pressed,
                ]}
              >
                <AppText
                  variant="caption"
                  color={Palette.ink}
                  style={styles.tileTitle}
                  numberOfLines={1}
                >
                  {t('endless.title')}
                </AppText>
                <View style={styles.tileStatusRow}>
                  <AppText
                    variant="caption"
                    color={endlessBest ? Palette.success : Palette.inkFaint}
                    style={styles.tileStatus}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {endlessCaption}
                  </AppText>
                  <AppText variant="caption" color={Palette.inkSoft}>
                    ›
                  </AppText>
                </View>
              </Pressable>
            </View>
          </View>

          <View style={styles.quietCard}>
            <Pressable
              onPress={() => setGoalsOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityLabel={`${t('goals.title')}, ${goalsDoneCount}/${dailyGoals.length}`}
              accessibilityState={{ expanded: goalsOpen }}
              style={({ pressed }) => [
                styles.goalsHeader,
                pressed && styles.pressed,
              ]}
            >
              <AppText
                variant="label"
                color={Palette.ink}
                style={styles.goalsTitle}
              >
                {t('goals.title')}
              </AppText>
              <View
                style={[
                  styles.pill,
                  {
                    backgroundColor:
                      goalsDoneCount === dailyGoals.length
                        ? Palette.mintSoft
                        : Palette.sunSoft,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  color={
                    goalsDoneCount === dailyGoals.length
                      ? Palette.success
                      : '#8A6215'
                  }
                >
                  {goalsDoneCount}/{dailyGoals.length}
                </AppText>
              </View>
              <AppText variant="caption" color={Palette.inkSoft}>
                {goalsOpen ? '▴' : '▾'}
              </AppText>
            </Pressable>
            {goalsOpen && (
              <View style={styles.goalsList}>
                {goalsDoneCount === dailyGoals.length && (
                  <AppText
                    variant="caption"
                    color={Palette.success}
                    style={{ marginTop: 2 }}
                  >
                    {t('goals.allDone')}
                  </AppText>
                )}
                {dailyGoals.map((goal) => {
                  const title = t(`goal.${goal.id}.title`);
                  const status = goal.done ? t('goals.done') : t('goals.todo');
                  return (
                    <View
                      key={goal.id}
                      accessible
                      accessibilityLabel={t('goals.a11y', {
                        title,
                        progress: `${goal.current}/${goal.target}`,
                        status,
                      })}
                      style={styles.goalRow}
                    >
                      <AppText
                        style={styles.goalGlyph}
                        color={goal.done ? Palette.success : Palette.inkFaint}
                      >
                        {goal.done ? '✓' : '○'}
                      </AppText>
                      <AppText
                        variant="caption"
                        color={goal.done ? Palette.inkSoft : Palette.ink}
                        style={styles.goalTitle}
                      >
                        {title}
                      </AppText>
                      <AppText
                        variant="caption"
                        color={goal.done ? Palette.success : Palette.inkSoft}
                      >
                        {goal.current}/{goal.target}
                      </AppText>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.navRow}>
            <Pressable
              onPress={goLevels}
              accessibilityRole="button"
              accessibilityLabel={t('common.allLevels')}
              style={({ pressed }) => [
                styles.navChip,
                pressed && styles.pressed,
              ]}
            >
              <AppText
                variant="caption"
                color={Palette.ink}
                style={styles.navChipText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {t('home.navLevels')}
              </AppText>
              <AppText variant="tiny" color={Palette.inkSoft} numberOfLines={1}>
                {completed}/{TOTAL_LEVELS}
              </AppText>
            </Pressable>
            <Pressable
              onPress={goAlbum}
              accessibilityRole="button"
              accessibilityLabel={t('home.albumButton', {
                stamps: album.stamps,
                total: album.total,
              })}
              style={({ pressed }) => [
                styles.navChip,
                pressed && styles.pressed,
              ]}
            >
              <AppText
                variant="caption"
                color={Palette.ink}
                style={styles.navChipText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {t('home.navAlbum', {
                  stamps: album.stamps,
                  total: album.total,
                })}
              </AppText>
              <AppText variant="tiny" color={Palette.inkSoft} numberOfLines={1}>
                ★ {totalStars}
              </AppText>
            </Pressable>
            <Pressable
              onPress={goAchievements}
              accessibilityRole="button"
              accessibilityLabel={t('home.achievementsButton')}
              style={({ pressed }) => [
                styles.navChip,
                pressed && styles.pressed,
              ]}
            >
              <AppText
                variant="caption"
                color={Palette.ink}
                style={styles.navChipText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {t('home.navAchievements')}
              </AppText>
              <AppText variant="tiny" color={Palette.inkSoft} numberOfLines={1}>
                {t('home.navRooms', {
                  count: Object.keys(THEMES).length,
                })}
              </AppText>
            </Pressable>
          </View>

          <View style={[styles.footer, holiday && styles.footerHoliday]}>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={styles.footerText}
            >
              {t('splash.tagline')}
            </AppText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function PlayTriangle() {
  return <View style={styles.playTriangle} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 1,
  },
  brandText: { flexShrink: 1 },
  logoWrap: { width: 40, height: 40 },
  logo: { width: 40, height: 40, borderRadius: 12 },
  logoHat: {
    position: 'absolute',
    top: -10,
    right: -10,
    transform: [{ rotate: '16deg' }],
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  themeDot: { width: 9, height: 9, borderRadius: 5 },
  heroCard: { flexGrow: 1 },
  preview: {
    flexGrow: 1,
    minHeight: 136,
    marginTop: Spacing.md,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  previewItem: { width: 52, height: 52 },
  playButton: { marginTop: Spacing.md },
  quietCard: {
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  goalsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
  },
  goalsTitle: { flex: 1 },
  goalsList: { paddingBottom: Spacing.sm },
  pill: {
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 30,
    marginTop: 2,
  },
  goalGlyph: {
    width: 18,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 20,
  },
  goalTitle: { flex: 1, fontWeight: '600', lineHeight: 17 },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 56,
  },
  modeInfo: { flex: 1 },
  modeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modeSubtitle: { marginTop: 2, lineHeight: 16 },
  hardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    minHeight: 32,
  },
  tileRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  modeTile: {
    flex: 1,
    minHeight: 52,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: Palette.creamDeep,
    paddingHorizontal: 10,
    paddingVertical: Spacing.sm,
    justifyContent: 'center',
    gap: 2,
  },
  tileTitle: { fontWeight: '800', lineHeight: 16 },
  tileStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tileStatus: { flex: 1, lineHeight: 16 },
  navRow: { flexDirection: 'row', gap: Spacing.sm },
  navChip: {
    flex: 1,
    minHeight: 54,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: Palette.creamDeep,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 2,
  },
  navChipText: {
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 16,
  },
  pressed: { opacity: 0.78 },
  footer: {
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Seasonal backdrop tree/Santa sit at the bottom corners; keep them clear of the nav row.
  footerHoliday: { height: 104 },
  footerText: { textAlign: 'center' },
  playTriangle: {
    width: 0,
    height: 0,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderLeftWidth: 11,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#FFFFFF',
    marginRight: 2,
  },
});
