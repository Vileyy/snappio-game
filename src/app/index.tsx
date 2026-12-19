import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ProgressBar } from '@/components/common/ProgressBar';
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
  weeklyBadgeCount,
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
import {
  Gradients,
  Palette,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { useMotionPlan } from '@/services/motion';
import { audioManager } from '@/services/audio/audio-manager';
import { haptics } from '@/services/haptics';
import { useDailyStore } from '@/stores/daily.store';
import { useProgressStore } from '@/stores/progress.store';

const LOGO = require('../../assets/images/icon.png') as number;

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
  const dailyTheme = getTheme(dailyLevel.theme);
  const dailyThemeName = themeName(dailyLevel.theme, dailyTheme.name);
  const totalStars = getTotalStars(progress);
  const completed = getCompletedCount(progress);
  const challengeCompleted = getChallengeCompletedCount(progress);
  const challengeStars = getChallengeStars(progress);
  const continueId = getContinueLevelId(progress, TOTAL_LEVELS);
  const continueLevel = getLevelById(continueId);
  const theme = getTheme(continueLevel?.theme ?? 'study');
  const album = summarizeAlbum(buildAlbum(progress));
  const weekKey = localWeekKey();
  const weekly = weeklyProgressFor(progress, weekKey);
  const weeklyDone = weekly.completed.length;
  const weeklyNext = weeklyNextTray(progress, weekKey);
  const weeklyComplete = weeklyDone >= WEEKLY_TRAY_COUNT;
  const weeklyHasBadge = hasWeeklyBadge(progress, weekKey);
  const weeklyBadges = weeklyBadgeCount(progress);

  useEffect(() => {
    audioManager.setMusicTrack('calm');
  }, []);
  const intro = useRef(new Animated.Value(0)).current;
  const motion = useMotionPlan();
  useEffect(() => {
    if (!motion.springs) {
      intro.setValue(1);
      return;
    }
    Animated.spring(intro, {
      toValue: 1,
      useNativeDriver: true,
      speed: 9,
      bounciness: 6,
    }).start();
  }, [intro, motion.springs]);

  const translateY = intro.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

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
            <View style={[styles.starPill, Shadows.soft]}>
              <AppText style={styles.starGlyph}>★</AppText>
              <AppText variant="label" color={Palette.ink}>
                {totalStars}
                <AppText variant="caption" color={Palette.inkSoft}>
                  /{TOTAL_LEVELS * 3}
                </AppText>
              </AppText>
            </View>
            <PrimaryButton
              title={t('home.settings')}
              onPress={goSettings}
              variant="ghost"
              size="sm"
            />
          </View>

          <Animated.View
            style={[
              styles.hero,
              { opacity: intro, transform: [{ translateY }] },
            ]}
          >
            <View style={styles.logoHalo}>
              <Image source={LOGO} style={styles.logo} resizeMode="contain" />
            </View>
            <AppText
              variant="hero"
              color={Palette.coralDark}
              style={styles.logoText}
            >
              SNAPPIO
            </AppText>
            <AppText
              variant="tiny"
              color={Palette.inkSoft}
              style={styles.tagline}
            >
              {t('splash.tagline')}
            </AppText>
          </Animated.View>

          <View style={[styles.progressCard, Shadows.soft]}>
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
              height={12}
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
          </View>

          <View style={[styles.dailyCard, Shadows.soft]}>
            <View style={styles.dailyTitleRow}>
              <AppText variant="body" color={Palette.ink}>
                {t('daily.title')}
              </AppText>
              {dailyStreak > 0 && (
                <View
                  style={[
                    styles.streakPill,
                    { backgroundColor: `${dailyTheme.accent}1F` },
                  ]}
                >
                  <AppText variant="caption" color={dailyTheme.accent}>
                    {t('daily.streak', { count: dailyStreak })}
                  </AppText>
                </View>
              )}
            </View>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 2 }}
            >
              {dailyDone
                ? t('daily.doneSubtitle', { theme: dailyThemeName })
                : t('daily.subtitle', { theme: dailyThemeName })}
            </AppText>
            <View style={styles.dailyHardRow}>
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
            <PrimaryButton
              title={dailyDone ? t('daily.replay') : t('daily.play')}
              onPress={goDaily}
              variant={dailyDone ? 'ghost' : 'mint'}
              size="md"
              style={{ marginTop: Spacing.md }}
            />
          </View>

          <View style={[styles.dailyCard, Shadows.soft]}>
            <View style={styles.dailyTitleRow}>
              <AppText variant="body" color={Palette.ink}>
                {t('goals.title')}
              </AppText>
              <View
                style={[
                  styles.streakPill,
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
            </View>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 2, marginBottom: 6 }}
            >
              {goalsDoneCount === dailyGoals.length
                ? t('goals.allDone')
                : t('goals.subtitle')}
            </AppText>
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
                    variant="tiny"
                    color={goal.done ? Palette.success : Palette.inkSoft}
                  >
                    {goal.current}/{goal.target}
                  </AppText>
                </View>
              );
            })}
          </View>

          <View style={[styles.dailyCard, Shadows.soft]}>
            <View style={styles.dailyTitleRow}>
              <AppText variant="body" color={Palette.ink}>
                {t('weekly.title')}
              </AppText>
              <View
                style={[
                  styles.streakPill,
                  { backgroundColor: Palette.lavenderSoft },
                ]}
              >
                <AppText variant="caption" color={Palette.lavender}>
                  {t('weekly.progress', {
                    done: weeklyDone,
                    total: WEEKLY_TRAY_COUNT,
                  })}
                </AppText>
              </View>
            </View>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 2 }}
            >
              {t('weekly.subtitle')}
            </AppText>
            <AppText
              variant="tiny"
              color={weeklyHasBadge ? Palette.success : Palette.inkSoft}
              style={{ marginTop: 4 }}
            >
              {weeklyHasBadge
                ? `${t('weekly.badge')} · ${t('weekly.badges', { count: weeklyBadges })}`
                : t('weekly.badgeHint')}
            </AppText>
            <PrimaryButton
              title={
                weeklyComplete
                  ? t('weekly.replay')
                  : t('weekly.play', { tray: weeklyNext + 1 })
              }
              onPress={goWeekly}
              variant="mint"
              size="md"
              style={{ marginTop: Spacing.md }}
            />
          </View>

          <View style={[styles.dailyCard, Shadows.soft]}>
            <AppText variant="body" color={Palette.ink}>
              {t('endless.title')}
            </AppText>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={{ marginTop: 2 }}
            >
              {t('endless.subtitle')}
            </AppText>
            <PrimaryButton
              title={t('endless.play')}
              onPress={goEndless}
              variant="mint"
              size="md"
              style={{ marginTop: Spacing.md }}
            />
          </View>

          <View style={styles.actions}>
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
            <PrimaryButton
              title={t('common.allLevels')}
              onPress={goLevels}
              variant="ghost"
              size="md"
            />
            <PrimaryButton
              title={t('home.albumButton', {
                stamps: album.stamps,
                total: album.total,
              })}
              onPress={goAlbum}
              variant="ghost"
              size="md"
            />
            <PrimaryButton
              title={t('home.achievementsButton')}
              onPress={goAchievements}
              variant="ghost"
              size="md"
            />
          </View>

          <AppText
            variant="caption"
            color={Palette.inkFaint}
            style={styles.footer}
          >
            {t('home.footer', {
              levels: TOTAL_LEVELS,
              themes: Object.keys(THEMES).length,
            })}
          </AppText>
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
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    height: 42,
  },
  starGlyph: {
    color: Palette.sun,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  hero: {
    alignItems: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  logoHalo: {
    width: 136,
    height: 136,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.9)',
    ...Shadows.card,
  },
  logo: { width: 128, height: 128, borderRadius: 36 },
  logoText: {
    marginTop: 10,
    textShadowColor: 'rgba(255,255,255,0.85)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 0,
  },
  tagline: { marginTop: 4, letterSpacing: 2.2 },
  progressCard: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  themeDot: { width: 9, height: 9, borderRadius: 5 },
  dailyCard: {
    marginTop: Spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 34,
  },
  goalGlyph: { width: 20, textAlign: 'center', fontSize: 17, lineHeight: 22 },
  goalTitle: { flex: 1, fontWeight: '600' },
  dailyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  streakPill: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dailyHardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    minHeight: 36,
  },
  actions: { marginTop: Spacing.xl, gap: Spacing.md },
  playButton: { marginBottom: 2 },
  playTriangle: {
    width: 0,
    height: 0,
    borderTopWidth: 8,
    borderBottomWidth: 8,
    borderLeftWidth: 13,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#FFFFFF',
    marginRight: 2,
  },
  footer: { textAlign: 'center', marginTop: 'auto', paddingTop: Spacing.xl },
});
