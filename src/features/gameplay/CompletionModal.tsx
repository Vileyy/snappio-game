import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Confetti } from '@/components/common/Confetti';
import { ModalCard } from '@/components/common/ModalCard';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { Palette, Spacing } from '@/constants/theme';
import { achievementTitleKey } from '@/i18n/achievements';
import type { MedalId } from '@/game/medals';
import { starTip } from '@/game/engine/session';
import { useT } from '@/i18n/useTranslation';
import { audioManager } from '@/services/audio/audio-manager';
import { useMotionPlan } from '@/services/motion';
import type { LevelDef, LevelResult } from '@/types/game';

export interface CompletionModalProps {
  visible: boolean;
  result: LevelResult | null;
  level: LevelDef;
  themeName: string;
  /** True when the run was played in Challenge mode. */
  challenge?: boolean;
  /** Achievements newly unlocked by this completion (ids). */
  newAchievements?: string[];
  /** True when this Endless tray beat the saved personal best. */
  newBest?: boolean;
  /** Optional speed medal earned for this run's time. */
  medal?: MedalId | null;
  hasNext: boolean;
  /** Optional overrides used by Daily Tidy (no story level id/name). */
  titleOverride?: string;
  subtitleOverride?: string;
  footerNote?: string;
  nextLabel?: string;
  onReplay: () => void;
  onNext: () => void;
  onHome: () => void;
}

function formatTime(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function CompletionModal({
  visible,
  result,
  level,
  themeName,
  challenge = false,
  newAchievements = [],
  newBest = false,
  medal = null,
  hasNext,
  titleOverride,
  subtitleOverride,
  footerNote,
  nextLabel,
  onReplay,
  onNext,
  onHome,
}: CompletionModalProps) {
  const { t, levelName } = useT();
  const motion = useMotionPlan();
  const starValues = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible || !result) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (!motion.starReveal) {
      cardAnim.setValue(1);
      for (let i = 0; i < 3; i++) {
        starValues[i].setValue(i < result.stars ? 1 : 0.82);
      }
      if (result.stars > 0) {
        timers.push(setTimeout(() => audioManager.playSfx('star'), 220));
      }
      return () => {
        timers.forEach(clearTimeout);
      };
    }
    coverAnimations(starValues, 0);
    cardAnim.setValue(0);
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();

    for (let i = 0; i < 3; i++) {
      const earned = i < result.stars;
      timers.push(
        setTimeout(
          () => {
            if (earned) audioManager.playSfx('star');
            Animated.spring(starValues[i], {
              toValue: earned ? 1 : 0.82,
              useNativeDriver: true,
              speed: earned ? 13 : 20,
              bounciness: earned ? 12 : 0,
            }).start();
          },
          260 + i * 260,
        ),
      );
    }
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [visible, result, starValues, cardAnim, motion.starReveal]);

  if (!result) {
    return (
      <ModalCard visible={false} onRequestClose={onHome}>
        {null}
      </ModalCard>
    );
  }

  const perfect = result.stars === 3;
  const tip = starTip(result.hintsUsed, result.mistakes);

  return (
    <ModalCard
      visible={visible}
      onRequestClose={onHome}
      dismissOnBackdrop={false}
    >
      {visible && <Confetti />}
      <Animated.View style={{ opacity: cardAnim, alignItems: 'center' }}>
        <View
          style={[
            styles.badge,
            { backgroundColor: perfect ? Palette.sunSoft : Palette.mintSoft },
          ]}
        >
          <AppText
            variant="heading"
            color={perfect ? '#B8791A' : Palette.success}
          >
            {perfect ? t('game.perfect') : t('game.niceWork')}
          </AppText>
        </View>
        {challenge && (
          <View style={styles.challengeBadge}>
            <AppText variant="tiny" color="#FFFFFF">
              {t('game.challengeBadge')}
            </AppText>
          </View>
        )}
        <AppText variant="title" style={styles.title}>
          {titleOverride ?? t('game.levelCompleteTitle', { id: level.id })}
        </AppText>
        <AppText variant="body" color={Palette.inkSoft} style={styles.subtitle}>
          {subtitleOverride ??
            t('game.completionSubtitle', {
              theme: themeName,
              level: levelName(level.id, level.name),
            })}
        </AppText>

        <View style={styles.starsRow}>
          {[0, 1, 2].map((i) => {
            const earned = i < result.stars;
            const scale = starValues[i].interpolate({
              inputRange: [0, 1],
              outputRange: [0.2, 1],
            });
            return (
              <Animated.Text
                key={i}
                allowFontScaling={false}
                style={[
                  styles.star,
                  earned ? styles.starEarned : styles.starEmpty,
                  { transform: [{ scale }], opacity: earned ? 1 : 0.32 },
                ]}
              >
                ★
              </Animated.Text>
            );
          })}
        </View>

        <View style={styles.scorePill}>
          <AppText variant="label" color={Palette.inkSoft}>
            {t('game.score')}
          </AppText>
          <AppText variant="title" color={Palette.coralDark}>
            {result.score}
          </AppText>
        </View>

        <View style={styles.statsRow}>
          <Stat label={t('game.moves')} value={String(result.moves)} />
          <Stat label={t('game.time')} value={formatTime(result.timeMs)} />
          <Stat label={t('game.hints')} value={String(result.hintsUsed)} />
        </View>

        {newBest && (
          <View
            accessible
            accessibilityLabel={t('endless.newBest')}
            style={styles.newBestPill}
          >
            <AppText variant="tiny" color={Palette.success}>
              {t('endless.newBest')}
            </AppText>
          </View>
        )}

        <View
          accessible
          accessibilityLabel={t(tip.key)}
          style={[styles.tipBox, perfect && styles.tipBoxPerfect]}
        >
          <AppText
            variant="caption"
            color={perfect ? Palette.success : Palette.inkSoft}
            style={styles.tipText}
          >
            {t(tip.key)}
          </AppText>
        </View>

        {medal && (
          <View style={styles.medalPill}>
            <View
              style={[
                styles.medalDot,
                {
                  backgroundColor:
                    medal === 'gold'
                      ? '#E8B23A'
                      : medal === 'silver'
                        ? '#A8B4C4'
                        : '#C7834E',
                },
              ]}
            />
            <AppText
              variant="caption"
              color={Palette.ink}
              style={{ fontWeight: '700' }}
            >
              {t('medal.earned', { medal: t(`medal.${medal}`) })}
            </AppText>
          </View>
        )}
        {challenge && (
          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.challengeNote}
          >
            {t('game.challengeNote')}
          </AppText>
        )}

        {newAchievements.length > 0 && (
          <View style={styles.achievementToast}>
            <AppText variant="tiny" color={Palette.success}>
              {t('achievement.unlockedTitle')}
            </AppText>
            {newAchievements.slice(0, 2).map((id) => (
              <AppText
                key={id}
                variant="caption"
                color={Palette.ink}
                style={{ fontWeight: '700', textAlign: 'center' }}
              >
                {t(achievementTitleKey(id))}
              </AppText>
            ))}
            {newAchievements.length > 2 && (
              <AppText variant="tiny" color={Palette.inkSoft}>
                {t('achievement.more', { count: newAchievements.length - 2 })}
              </AppText>
            )}
          </View>
        )}

        {hasNext ? (
          <PrimaryButton
            title={nextLabel ?? t('game.nextLevel')}
            onPress={onNext}
            variant="coral"
            size="lg"
            style={styles.full}
          />
        ) : (
          <View style={styles.finishedBox}>
            <AppText
              variant="label"
              color={Palette.success}
              style={{ textAlign: 'center' }}
            >
              {footerNote ?? t('game.finishedAll')}
            </AppText>
          </View>
        )}
        <View style={styles.row}>
          <PrimaryButton
            title={t('game.replay')}
            onPress={onReplay}
            variant="sun"
            size="md"
            style={styles.flex}
          />
          <PrimaryButton
            title={t('common.home')}
            onPress={onHome}
            variant="ghost"
            size="md"
            style={styles.flex}
          />
        </View>
      </Animated.View>
    </ModalCard>
  );
}

function coverAnimations(values: Animated.Value[], toValue: number): void {
  values.forEach((v) => v.setValue(toValue));
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="heading" color={Palette.ink}>
        {value}
      </AppText>
      <AppText variant="caption" color={Palette.inkSoft}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: Spacing.sm,
  },
  challengeBadge: {
    backgroundColor: Palette.coralDark,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 6,
  },
  title: { textAlign: 'center' },
  medalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Palette.cream,
  },
  medalDot: { width: 10, height: 10, borderRadius: 5 },
  achievementToast: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Palette.mintSoft,
    alignItems: 'center',
    gap: 1,
    maxWidth: '100%',
  },
  challengeNote: {
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 8,
    lineHeight: 15,
  },
  subtitle: { textAlign: 'center', marginTop: 4 },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: Spacing.md,
    alignItems: 'center',
    height: 64,
  },
  star: { fontSize: 52, lineHeight: 60, fontWeight: '900' },
  starEarned: {
    color: Palette.sun,
    textShadowColor: 'rgba(255,169,77,0.55)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 6,
  },
  starEmpty: { color: Palette.inkFaint },
  scorePill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    backgroundColor: Palette.coralSoft,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: Spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    backgroundColor: Palette.cream,
    borderRadius: 18,
    paddingVertical: 12,
  },
  newBestPill: {
    marginTop: 2,
    marginBottom: 2,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Palette.mintSoft,
  },
  tipBox: {
    marginTop: 4,
    marginBottom: Spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: Palette.cream,
    maxWidth: '100%',
  },
  tipBoxPerfect: { backgroundColor: Palette.mintSoft },
  tipText: { textAlign: 'center', fontWeight: '600', lineHeight: 17 },
  stat: { flex: 1, alignItems: 'center' },
  full: { width: '100%' },
  finishedBox: { paddingVertical: 10, paddingHorizontal: 6 },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
    width: '100%',
  },
  flex: { flex: 1 },
});
