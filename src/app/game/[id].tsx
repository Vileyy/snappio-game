import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ProgressBar } from '@/components/common/ProgressBar';
import { TOTAL_LEVELS } from '@/game/constants';
import {
  DAILY_TIME_LIMIT_MS,
  displayStreak,
  generateDailyLevel,
  localDateKey,
} from '@/game/daily';
import {
  advanceEndlessRun,
  createEndlessRun,
  generateEndlessTray,
  type EndlessRun,
} from '@/game/endless';
import { getNextLevelId, isLevelUnlocked } from '@/game/engine/progression';
import {
  WEEKLY_TIME_LIMITS_MS,
  WEEKLY_TRAY_COUNT,
  generateWeeklyLevel,
  localWeekKey,
  weeklyProgressFor,
} from '@/game/weekly';
import { speedMedal } from '@/game/medals';
import { newlyUnlockedIds } from '@/game/achievements';
import {
  applyDrop,
  computeResult,
  createSession,
  expireSession,
  isLimitedTwist,
  isOrderTwist,
  isReverseTwist,
  limitedCapacity,
  objectIdForIndex,
  objectIndexFromId,
  requestHint,
  timeLimitMs,
  type GameSessionState,
} from '@/game/engine/session';
import { generateLevelLayout, levelDistractors } from '@/game/levels/layout';
import { getLevelById } from '@/game/levels/levels';
import { getTheme } from '@/game/levels/themes';
import { musicTrackFor } from '@/game/audio-plan';
import {
  canRequestHint,
  challengeTimeLimitMs,
  levelForMode,
} from '@/game/challenge';
import { resolveTrayPalette } from '@/game/unlockables';
import { withToleranceForRun, type RunMode } from '@/game/tolerance';
import { getThemeAudio } from '@/game/levels/themeAudio';
import { FlatBoard } from '@/features/gameplay/FlatBoard';
import { CompletionModal } from '@/features/gameplay/CompletionModal';
import { CountdownPill } from '@/features/gameplay/CountdownPill';
import { PauseModal } from '@/features/gameplay/PauseModal';
import { TimeUpModal } from '@/features/gameplay/TimeUpModal';
import { TutorialCoach } from '@/features/gameplay/TutorialCoach';
import { tutorialStepIndex } from '@/features/gameplay/tutorial-placement';
import { Palette, Radius, Shadows } from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { audioManager } from '@/services/audio/audio-manager';
import { haptics } from '@/services/haptics';
import { shouldOfferRelaxedNudge } from '@/services/persistence/codec';
import { useDailyStore } from '@/stores/daily.store';
import { useProgressStore } from '@/stores/progress.store';
import { useSettingsStore } from '@/stores/settings.store';
import type { LevelDef, LevelResult } from '@/types/game';

export default function GameScreen() {
  const params = useLocalSearchParams<{
    id: string;
    hard?: string;
    tray?: string;
  }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const rawHard = Array.isArray(params.hard) ? params.hard[0] : params.hard;
  const rawTray = Array.isArray(params.tray) ? params.tray[0] : params.tray;
  const isDaily = rawId === 'daily';
  const isEndless = rawId === 'endless';
  const isWeekly = rawId === 'weekly';
  const weeklyKey = useMemo(
    () => (isWeekly ? localWeekKey() : null),
    [isWeekly],
  );
  const weeklyTray = Math.min(
    WEEKLY_TRAY_COUNT - 1,
    Math.max(
      0,
      Number.isFinite(Number(rawTray)) ? Math.floor(Number(rawTray)) : 0,
    ),
  );
  const dailyKey = useMemo(
    () => (isDaily ? localDateKey(new Date()) : null),
    [isDaily],
  );
  const daily = useDailyStore((s) => s.daily);
  const dailyOptions = useMemo(
    () =>
      isDaily && dailyKey
        ? { streak: displayStreak(daily, dailyKey), hard: rawHard === '1' }
        : {},
    [isDaily, dailyKey, daily, rawHard],
  );
  const levelId = Number(rawId);
  const level = isDaily
    ? generateDailyLevel(dailyKey as string, dailyOptions)
    : isWeekly
      ? generateWeeklyLevel(weeklyKey as string, weeklyTray)
      : Number.isInteger(levelId)
        ? getLevelById(levelId)
        : undefined;
  const router = useRouter();
  const { t } = useT();
  const progress = useProgressStore((s) => s.progress);

  if (isEndless) return <EndlessGame />;

  if (!isDaily && !isWeekly && level && !isLevelUnlocked(progress, level.id)) {
    return (
      <View style={styles.invalidRoot}>
        <AppText variant="title">{t('game.levelLockedTitle')}</AppText>
        <AppText
          variant="body"
          color={Palette.inkSoft}
          style={{ marginTop: 8, marginBottom: 20, textAlign: 'center' }}
        >
          {t('game.levelLockedBody', { id: level.id })}
        </AppText>
        <PrimaryButton
          title={t('game.backToLevels')}
          onPress={() => router.replace('/levels')}
          variant="coral"
          size="md"
        />
      </View>
    );
  }

  if (!level) {
    return (
      <View style={styles.invalidRoot}>
        <AppText variant="title">{t('game.levelNotFoundTitle')}</AppText>
        <AppText
          variant="body"
          color={Palette.inkSoft}
          style={{ marginTop: 8, marginBottom: 20 }}
        >
          {t('game.levelNotFoundBody')}
        </AppText>
        <PrimaryButton
          title={t('game.backToLevels')}
          onPress={() => router.replace('/levels')}
          variant="coral"
          size="md"
        />
      </View>
    );
  }
  return (
    <GameLevel
      key={
        isDaily
          ? `daily-${dailyKey}-${rawHard ?? '0'}`
          : isWeekly
            ? `weekly-${weeklyKey}-${weeklyTray}`
            : level.id
      }
      level={level}
      dailyKey={dailyKey ?? undefined}
      weekly={
        isWeekly && weeklyKey
          ? { weekKey: weeklyKey, tray: weeklyTray }
          : undefined
      }
    />
  );
}

function randomRunSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function EndlessGame() {
  const [run, setRun] = useState<EndlessRun>(() =>
    createEndlessRun(randomRunSeed()),
  );
  const tray = useMemo(
    () => generateEndlessTray(run.seed, run.tray),
    [run.seed, run.tray],
  );
  const handleNextTray = useCallback((result: LevelResult) => {
    setRun((current) => advanceEndlessRun(current, result));
  }, []);

  return (
    <GameLevel
      key={`endless-${run.seed}-${run.tray}`}
      level={tray}
      endless={{ run, onNextTray: handleNextTray }}
    />
  );
}

interface EndlessProps {
  run: EndlessRun;
  onNextTray: (result: LevelResult) => void;
}

function GameLevel({
  level,
  dailyKey,
  endless,
  weekly,
}: {
  level: LevelDef;
  dailyKey?: string;
  endless?: EndlessProps;
  weekly?: { weekKey: string; tray: number };
}) {
  const isDaily = dailyKey !== undefined;
  const isEndless = endless !== undefined;
  const isWeekly = weekly !== undefined;
  const theme = getTheme(level.theme);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, itemLabel, themeName, levelName } = useT();
  const localizedThemeName = themeName(theme.id, theme.name);
  const localizedLevelName = levelName(level.id, level.name);
  const trayLabel = isEndless
    ? t('endless.trayTitle', { tray: endless.run.tray + 1 })
    : isDaily
      ? t('daily.title')
      : isWeekly
        ? t('weekly.trayTitle', { tray: weekly.tray + 1 })
        : t('game.levelTitle', { id: level.id });
  const pauseTitle =
    isDaily || isEndless || isWeekly ? trayLabel : localizedLevelName;

  const progress = useProgressStore((s) => s.progress);
  const trayPalette = useMemo(
    () =>
      resolveTrayPalette(progress.selectedPalette, progress, {
        frame: theme.frame,
        insert: theme.insert,
      }),
    [progress, theme.frame, theme.insert],
  );
  const markTutorialSeen = useProgressStore((s) => s.markTutorialSeen);
  const tutorialSeen = progress.tutorialSeen === true;
  const relaxedMode = useSettingsStore((s) => s.relaxedMode);
  const challengeMode = useSettingsStore((s) => s.challengeMode);
  const gentleSnap = useSettingsStore((s) => s.gentleSnap === true);
  const relaxedNudgeSeen = useSettingsStore((s) => s.relaxedNudgeSeen);
  const setRelaxedMode = useSettingsStore((s) => s.setRelaxedMode);
  const setRelaxedNudgeSeen = useSettingsStore((s) => s.setRelaxedNudgeSeen);
  const nextLevelId =
    isDaily || isEndless || isWeekly
      ? null
      : getNextLevelId(progress, level.id, TOTAL_LEVELS);

  const ordered = isOrderTwist(level);
  const reverse = isReverseTwist(level);
  const themeAudio = getThemeAudio(level.theme);
  const runMode: RunMode = isEndless
    ? 'endless'
    : isDaily
      ? 'daily'
      : isWeekly
        ? 'weekly'
        : challengeMode
          ? 'challenge'
          : 'story';
  const effectiveLevel = useMemo(
    () =>
      withToleranceForRun(
        levelForMode(level, challengeMode),
        runMode,
        gentleSnap,
      ),
    [level, challengeMode, runMode, gentleSnap],
  );
  const layout = useMemo(
    () => generateLevelLayout(effectiveLevel),
    [effectiveLevel],
  );
  const limited = isLimitedTwist(effectiveLevel);
  const limitedCap = limited ? limitedCapacity(effectiveLevel) : null;
  const spareCount = levelDistractors(effectiveLevel).length;
  const baseLimitMs = isDaily
    ? (level.timeLimitMs ?? DAILY_TIME_LIMIT_MS)
    : isWeekly
      ? (level.timeLimitMs ?? WEEKLY_TIME_LIMITS_MS[weekly.tray])
      : isEndless
        ? 0
        : timeLimitMs(level.id);
  const limitMs = challengeMode
    ? challengeTimeLimitMs(baseLimitMs)
    : baseLimitMs;
  const sessionRef = useRef<GameSessionState>(createSession(level, Date.now()));
  const pausedRef = useRef(false);
  const completionShownRef = useRef(false);
  const failedRef = useRef(false);
  const completionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSelectedRef = useRef<string | null>(null);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);

  const [placed, setPlaced] = useState<Record<string, true>>({});
  const [hud, setHud] = useState({ placed: 0, total: level.items.length });
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<LevelResult | null>(null);
  const [completionVisible, setCompletionVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [relaxedNudge, setRelaxedNudge] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [hintLabel, setHintLabel] = useState<string | null>(null);
  const [hintObjectId, setHintObjectId] = useState<string | null>(null);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [endlessNewBest, setEndlessNewBest] = useState(false);

  const [replayCount, setReplayCount] = useState(0);

  useEffect(() => {
    audioManager.setMusicTrack(
      musicTrackFor({
        mode: isEndless ? 'endless' : isDaily ? 'daily' : 'story',
        themeId: level.theme,
        relaxed: relaxedMode,
        challenge: challengeMode,
        replay: replayCount,
      }),
    );
  }, [
    isEndless,
    isDaily,
    level.theme,
    relaxedMode,
    challengeMode,
    replayCount,
  ]);

  const clearHintTimer = useCallback(() => {
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  }, []);

  const showCompletion = useCallback(() => {
    if (completionShownRef.current) return;
    completionShownRef.current = true;
    const res = computeResult(sessionRef.current, effectiveLevel, Date.now());
    let unlocked: string[] = [];
    if (isEndless && endless) {
      // Endless never touches story or daily progress, only its personal best.
      const candidate = advanceEndlessRun(endless.run, res);
      setEndlessNewBest(
        useProgressStore.getState().recordEndlessBest(candidate),
      );
    } else if (weekly)
      useProgressStore.getState().completeWeekly(weekly.weekKey, weekly.tray);
    else if (dailyKey) {
      useDailyStore.getState().completeDaily(dailyKey);
      useProgressStore.getState().recordDailyTidy(dailyKey);
    } else if (challengeMode)
      useProgressStore.getState().completeChallengeLevel(res);
    else {
      const before = useProgressStore.getState().progress;
      const after = useProgressStore.getState().completeLevel(res);
      unlocked = newlyUnlockedIds(before, after);
    }
    setNewAchievements(unlocked);
    setResult(res);
    setCompletionVisible(true);
    audioManager.playSfx('complete');
    haptics.success();
  }, [effectiveLevel, dailyKey, isEndless, endless, weekly, challengeMode]);

  const openPause = useCallback(() => {
    if (pausedRef.current || completionShownRef.current || failedRef.current)
      return;
    pausedRef.current = true;
    setPaused(true);
    audioManager.playSfx('pause');
  }, []);

  const resume = useCallback(() => {
    pausedRef.current = false;
    setPaused(false);
    audioManager.playSfx('resume');
  }, []);

  const restart = useCallback(() => {
    clearHintTimer();
    if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
    completionShownRef.current = false;
    failedRef.current = false;
    sessionRef.current = createSession(level, Date.now());
    lastSelectedRef.current = null;
    setSelectedObjectId(null);
    setReplayCount((count) => count + 1);
    setTimerKey((k) => k + 1);
    setFailed(false);
    setRelaxedNudge(false);
    setResult(null);
    setCompletionVisible(false);
    setHintLabel(null);
    setHintObjectId(null);
    setNewAchievements([]);
    setEndlessNewBest(false);
    setPlaced({});
    setHud({ placed: 0, total: level.items.length });
    pausedRef.current = false;
    setPaused(false);
    audioManager.playSfx('tap');
  }, [level, clearHintTimer]);

  const goHome = useCallback(() => {
    audioManager.playSfx('tap');
    router.replace('/');
  }, [router]);

  const goLevels = useCallback(() => {
    audioManager.playSfx('tap');
    router.replace('/levels');
  }, [router]);

  const goNext = useCallback(() => {
    if (isEndless) {
      if (!result || !endless) return;
      audioManager.playSfx('transition');
      endless.onNextTray(result);
      return;
    }
    if (isWeekly && weekly) {
      if (weekly.tray + 1 >= WEEKLY_TRAY_COUNT) return;
      audioManager.playSfx('transition');
      router.replace({
        pathname: '/game/[id]',
        params: { id: 'weekly', tray: String(weekly.tray + 1) },
      });
      return;
    }
    if (nextLevelId == null) return;
    audioManager.playSfx('transition');
    router.replace({
      pathname: '/game/[id]',
      params: { id: String(nextLevelId) },
    });
  }, [isEndless, result, endless, isWeekly, weekly, nextLevelId, router]);

  const onSelect = useCallback((objectId: string) => {
    lastSelectedRef.current = objectId;
    setSelectedObjectId(objectId);
    audioManager.playSfx('select');
    haptics.light();
  }, []);

  const onDrop = useCallback(
    (objectId: string, x: number, z: number) => {
      if (pausedRef.current || completionShownRef.current) return null;
      const { state, outcome } = applyDrop(
        effectiveLevel,
        layout,
        sessionRef.current,
        {
          objectId,
          x,
          z,
        },
      );
      if (outcome.result === 'ignored') return outcome;
      sessionRef.current = state;
      setHud({ placed: state.snappedCount, total: state.totalObjects });

      if (outcome.result === 'snap') {
        setPlaced((prev) => ({ ...prev, [objectId]: true }));
        if (level.id === 1 && state.status === 'completed') markTutorialSeen();
        audioManager.playThemeSfx(level.theme, 'snap');
        audioManager.playThemeSfx(level.theme, 'correct');
        haptics[themeAudio.haptic]();
        clearHintTimer();
        setHintLabel(null);
        setHintObjectId(null);
        if (state.status === 'completed') {
          if (completionTimerRef.current)
            clearTimeout(completionTimerRef.current);
          completionTimerRef.current = setTimeout(showCompletion, 320);
        }
      } else {
        audioManager.playSfx(outcome.mistake ? 'wrong' : 'select');
        if (outcome.mistake) haptics.warning();
        if (
          outcome.result === 'reject' &&
          objectIndexFromId(objectId) >= level.items.length
        ) {
          clearHintTimer();
          setHintLabel(t('game.distractorReject'));
          hintTimerRef.current = setTimeout(() => setHintLabel(null), 2800);
        }
      }
      return outcome;
    },
    [
      effectiveLevel,
      level,
      layout,
      clearHintTimer,
      showCompletion,
      themeAudio.haptic,
      markTutorialSeen,
      t,
    ],
  );

  const onHint = useCallback(() => {
    if (pausedRef.current || completionShownRef.current) return;
    if (!canRequestHint(sessionRef.current.hintsUsed, challengeMode)) {
      clearHintTimer();
      setHintObjectId(null);
      setHintLabel(t('game.hintCapReached', { cap: 2 }));
      audioManager.playSfx('select');
      hintTimerRef.current = setTimeout(() => setHintLabel(null), 2800);
      return;
    }
    const { state, hint } = requestHint(
      sessionRef.current,
      lastSelectedRef.current,
      ordered,
      reverse,
      effectiveLevel,
    );
    if (!hint) return;
    sessionRef.current = state;
    setHintObjectId(hint.objectId);
    audioManager.playSfx('hint');
    haptics.light();
    const index = objectIndexFromId(hint.objectId);
    const item = level.items[index];
    const localizedItem = itemLabel(item.label).toLowerCase();
    setHintLabel(
      limited
        ? t('game.hintLimited', { item: localizedItem })
        : ordered
          ? t(reverse ? 'game.hintReverse' : 'game.hintOrder', {
              item: localizedItem,
              n: index + 1,
            })
          : spareCount > 0
            ? t('game.distractorHint', { item: localizedItem })
            : t('game.hintLook', { item: localizedItem }),
    );
    clearHintTimer();
    hintTimerRef.current = setTimeout(() => {
      setHintLabel(null);
      setHintObjectId(null);
    }, 3800);
  }, [
    level,
    effectiveLevel,
    limited,
    clearHintTimer,
    ordered,
    reverse,
    itemLabel,
    t,
    challengeMode,
    spareCount,
  ]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (
        state !== 'active' &&
        !pausedRef.current &&
        !completionShownRef.current
      )
        openPause();
    });
    return () => sub.remove();
  }, [openPause]);

  const handleTimeout = useCallback(() => {
    if (
      isEndless ||
      relaxedMode ||
      pausedRef.current ||
      completionShownRef.current ||
      failedRef.current ||
      sessionRef.current.status !== 'playing'
    ) {
      return;
    }
    failedRef.current = true;
    sessionRef.current = expireSession(sessionRef.current, relaxedMode);
    clearHintTimer();
    setHintLabel(null);
    setHintObjectId(null);
    setFailed(true);
    if (shouldOfferRelaxedNudge({ relaxedMode, relaxedNudgeSeen })) {
      setRelaxedNudge(true);
      setRelaxedNudgeSeen(true);
    }
    audioManager.playSfx('wrong');
    haptics.warning();
  }, [
    clearHintTimer,
    isEndless,
    relaxedMode,
    relaxedNudgeSeen,
    setRelaxedNudgeSeen,
  ]);

  const acceptRelaxedNudge = useCallback(() => {
    setRelaxedMode(true);
    restart();
  }, [restart, setRelaxedMode]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (failedRef.current) {
        goHome();
        return true;
      }
      if (completionShownRef.current) {
        if (isDaily || isEndless || isWeekly) goHome();
        else goLevels();
        return true;
      }
      if (pausedRef.current) {
        resume();
        return true;
      }
      openPause();
      return true;
    });
    return () => sub.remove();
  }, [openPause, resume, goLevels, goHome, isDaily, isEndless, isWeekly]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
    };
  }, []);

  const progressValue = hud.total > 0 ? hud.placed / hud.total : 0;
  const defaultTip = limited
    ? t('game.limitedTip', { capacity: limitedCap ?? 2 })
    : ordered
      ? t(reverse ? 'game.reverseTip' : 'game.orderTip', {
          count: level.items.length,
        })
      : spareCount > 0
        ? t('game.distractorTip')
        : t('game.hiddenTip');
  const showSpareCue =
    hintLabel === null && spareCount > 0 && (limited || ordered);
  const tutorialStep =
    level.id === 1 && !tutorialSeen && !paused && !completionVisible && !failed
      ? tutorialStepIndex(placed, level.items.length)
      : -1;
  const showTutorial = tutorialStep >= 0;
  const tutorialItem = showTutorial
    ? itemLabel(level.items[tutorialStep].label).toLowerCase()
    : '';

  return (
    <View style={styles.root}>
      {/* shortcut: full-screen cached gradient costs ~10 MB GPU memory while the level is mounted. */}
      <View
        pointerEvents="none"
        renderToHardwareTextureAndroid
        style={StyleSheet.absoluteFill}
      >
        <LinearGradient
          colors={[theme.bgTop, theme.bgBottom]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <FlatBoard
        level={effectiveLevel}
        layout={layout}
        theme={theme}
        placed={placed}
        selectedObjectId={selectedObjectId}
        hintObjectId={
          hintObjectId ?? (showTutorial ? objectIdForIndex(tutorialStep) : null)
        }
        themeAccent={theme.accent}
        palette={trayPalette}
        onDrop={onDrop}
        onSelect={onSelect}
      />

      {/* HUD */}
      <View
        pointerEvents="box-none"
        style={[
          styles.hud,
          { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 14 },
        ]}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={openPause}
            style={({ pressed }) => [
              styles.roundButton,
              Shadows.soft,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('game.pauseA11y')}
            hitSlop={8}
          >
            <View style={styles.pauseBar} />
            <View style={styles.pauseBar} />
          </Pressable>

          <View style={[styles.levelPill, Shadows.soft]}>
            <AppText variant="label" color={Palette.ink} numberOfLines={1}>
              {trayLabel}
            </AppText>
            <View style={[styles.dot, { backgroundColor: theme.accent }]} />
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              numberOfLines={1}
              style={styles.themeName}
            >
              {localizedThemeName}
            </AppText>
          </View>

          <View
            accessible
            accessibilityRole="text"
            accessibilityLabel={
              spareCount > 0
                ? t('game.hudSpareA11y', {
                    placed: hud.placed,
                    total: hud.total,
                    count: spareCount,
                  })
                : t('game.hudProgressA11y', {
                    placed: hud.placed,
                    total: hud.total,
                  })
            }
            style={[styles.countPill, Shadows.soft]}
          >
            <AppText variant="label" color={theme.accent}>
              {hud.placed}/{hud.total}
            </AppText>
            {spareCount > 0 && (
              <AppText variant="tiny" color={Palette.inkSoft} numberOfLines={1}>
                {t('game.spareCount', { count: spareCount })}
              </AppText>
            )}
          </View>
        </View>

        <View style={styles.progressWrap} pointerEvents="none">
          <View style={styles.progressBar}>
            <ProgressBar
              value={progressValue}
              color={theme.accent}
              trackColor="rgba(255,255,255,0.72)"
              height={10}
            />
          </View>
          {relaxedMode || isEndless ? (
            <View style={styles.relaxedPill}>
              <AppText variant="caption" color={Palette.inkSoft}>
                {t('game.remaining', { count: hud.total - hud.placed })}
              </AppText>
            </View>
          ) : (
            <CountdownPill
              limitMs={limitMs}
              resetKey={timerKey}
              running={!paused && !completionVisible && !failed}
              onExpire={handleTimeout}
            />
          )}
        </View>

        <View style={styles.spacer} pointerEvents="none" />

        {!paused && !completionVisible && (
          <View style={styles.bottomRow} pointerEvents="box-none">
            {showTutorial && !hintLabel ? (
              <View style={styles.rowSpacer} />
            ) : (
              <View
                style={[
                  styles.tipCard,
                  Shadows.soft,
                  hintLabel ? { borderColor: theme.accent } : null,
                ]}
                pointerEvents="none"
                accessibilityLiveRegion="polite"
              >
                <AppText
                  variant="label"
                  color={hintLabel ? theme.accent : Palette.ink}
                  style={styles.tipText}
                >
                  {hintLabel ?? defaultTip}
                </AppText>
                {showSpareCue && (
                  <AppText
                    variant="tiny"
                    color={Palette.inkSoft}
                    style={styles.tipSubText}
                  >
                    {t('game.spareCueShort')}
                  </AppText>
                )}
              </View>
            )}
            {showTutorial && (
              <PrimaryButton
                title={t('tutorial.skip')}
                onPress={markTutorialSeen}
                variant="ghost"
                size="sm"
                accessibilityLabel={t('tutorial.skipA11y')}
              />
            )}
            <PrimaryButton
              title={t('game.hintButton')}
              onPress={onHint}
              variant="sun"
              size="md"
              icon={
                <AppText variant="button" color="#5A3A12">
                  ✦
                </AppText>
              }
              accessibilityLabel={t('game.hintButtonA11y')}
            />
          </View>
        )}
      </View>

      {showTutorial && (
        <TutorialCoach
          accent={theme.accent}
          layout={layout}
          stepIndex={tutorialStep}
          totalSteps={level.items.length}
          itemLabel={tutorialItem}
        />
      )}

      <PauseModal
        visible={paused && !completionVisible}
        levelTitle={pauseTitle}
        themeName={localizedThemeName}
        accent={theme.accent}
        placed={hud.placed}
        total={hud.total}
        onResume={resume}
        onRestart={restart}
        onHome={goHome}
      />

      <CompletionModal
        visible={completionVisible}
        result={result}
        level={level}
        challenge={challengeMode}
        newAchievements={newAchievements}
        newBest={isEndless && endlessNewBest}
        medal={result ? speedMedal(result.timeMs, limitMs) : null}
        themeName={localizedThemeName}
        hasNext={
          isEndless
            ? true
            : isWeekly
              ? weekly.tray + 1 < WEEKLY_TRAY_COUNT
              : !isDaily && nextLevelId !== null
        }
        nextLabel={
          isEndless
            ? t('endless.nextTray')
            : isWeekly
              ? t('weekly.nextTray')
              : undefined
        }
        titleOverride={
          isEndless
            ? t('endless.completeTitle', { tray: endless.run.tray + 1 })
            : isDaily
              ? t('daily.completeTitle')
              : isWeekly
                ? t('weekly.completeTitle', { tray: weekly.tray + 1 })
                : undefined
        }
        subtitleOverride={
          isEndless
            ? t('endless.completeSubtitle', {
                theme: localizedThemeName,
                cleared: endless.run.traysCleared + 1,
                score: endless.run.totalScore + (result?.score ?? 0),
              })
            : isDaily
              ? t('daily.completeSubtitle', { theme: localizedThemeName })
              : isWeekly
                ? t('weekly.completeSubtitle', {
                    theme: localizedThemeName,
                    done: weeklyProgressFor(progress, weekly.weekKey).completed
                      .length,
                  })
                : undefined
        }
        footerNote={
          isWeekly
            ? weekly.tray + 1 >= WEEKLY_TRAY_COUNT
              ? t('weekly.completeBody')
              : undefined
            : isDaily
              ? t('daily.completeBody')
              : challengeMode && !isEndless
                ? t('game.challengeEndNote')
                : undefined
        }
        onReplay={restart}
        onNext={goNext}
        onHome={goHome}
      />

      <TimeUpModal
        visible={failed && !completionVisible}
        levelId={level.id}
        levelTitle={pauseTitle}
        subtitleOverride={
          isDaily
            ? t('daily.completeSubtitle', { theme: localizedThemeName })
            : undefined
        }
        placed={hud.placed}
        total={hud.total}
        relaxedNudge={relaxedNudge}
        onRelaxed={acceptRelaxedNudge}
        onRetry={restart}
        onHome={goHome}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  invalidRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Palette.cream,
  },
  hud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  roundButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pressed: { opacity: 0.75 },
  pauseBar: {
    width: 5,
    height: 17,
    borderRadius: 2.5,
    backgroundColor: Palette.ink,
  },
  levelPill: {
    flex: 1,
    maxWidth: 230,
    height: 46,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    gap: 7,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  themeName: { flexShrink: 1 },
  countPill: {
    minWidth: 52,
    height: 46,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressWrap: {
    marginTop: 10,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressBar: { flex: 1 },
  relaxedPill: {
    minWidth: 54,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
  },
  spacer: { flex: 1 },
  rowSpacer: { flex: 1 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipCard: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.92)',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tipText: { lineHeight: 18 },
  tipSubText: { lineHeight: 15, marginTop: 2 },
});
