import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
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
import { TOTAL_LEVELS } from '@/game/constants';
import { computePlayStats, evaluateAchievements } from '@/game/achievements';
import {
  achievementDescriptionKey,
  achievementTitleKey,
} from '@/i18n/achievements';
import type { TranslationKey } from '@/i18n/en';
import { useT } from '@/i18n/useTranslation';
import { useProgressStore } from '@/stores/progress.store';

function formatDate(timestamp: number): string {
  try {
    return new Date(timestamp).toISOString().slice(0, 10);
  } catch {
    return '—';
  }
}

export default function AchievementsScreen() {
  const router = useRouter();
  const { t } = useT();
  const progress = useProgressStore((s) => s.progress);
  const { fontScale } = useWindowDimensions();
  const wideTiles = fontScale > 1.1;
  const stats = useMemo(() => computePlayStats(progress), [progress]);
  const achievements = useMemo(
    () => evaluateAchievements(progress),
    [progress],
  );
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const summary: { labelKey: TranslationKey; value: string }[] = [
    {
      labelKey: 'achievements.statLevels',
      value: `${stats.completedLevels}/${TOTAL_LEVELS}`,
    },
    {
      labelKey: 'achievements.statStars',
      value: `${stats.totalStars}/${TOTAL_LEVELS * 3}`,
    },
    {
      labelKey: 'achievements.statPerfectRooms',
      value: `${stats.perfectRooms}/${stats.totalRooms}`,
    },
    {
      labelKey: 'achievements.statStamps',
      value: `${stats.stamps}/${stats.totalRooms}`,
    },
    { labelKey: 'achievements.statSnaps', value: String(stats.snaps) },
    { labelKey: 'achievements.statHints', value: String(stats.hints) },
    { labelKey: 'achievements.statMistakes', value: String(stats.mistakes) },
    { labelKey: 'achievements.statTimeBeats', value: String(stats.timeBeats) },
  ];

  return (
    <ScreenBackground colors={Gradients.levels}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <RoundButton
            glyph="‹"
            onPress={() => router.back()}
            accessibilityLabel={t('common.back')}
          />
          <View style={styles.headerText}>
            <AppText variant="title">{t('achievements.title')}</AppText>
            <AppText variant="caption" color={Palette.inkSoft}>
              {t('achievements.unlockedOn', {
                date: `${unlockedCount}/${achievements.length}`,
              })}
            </AppText>
          </View>
          <View style={[styles.starPill, Shadows.soft]}>
            <AppText style={styles.starGlyph}>★</AppText>
            <AppText variant="label" color={Palette.ink}>
              {stats.totalStars}
            </AppText>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, Shadows.soft]}>
            <AppText variant="body" color={Palette.ink}>
              {t('achievements.summaryTitle')}
            </AppText>
            <View style={styles.grid}>
              {summary.map((item) => (
                <View
                  key={item.labelKey}
                  style={[styles.statTile, wideTiles && styles.statTileWide]}
                >
                  <AppText
                    variant="heading"
                    color={Palette.ink}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.65}
                  >
                    {item.value}
                  </AppText>
                  <AppText
                    variant="tiny"
                    color={Palette.inkSoft}
                    style={{ textAlign: 'center' }}
                  >
                    {t(item.labelKey)}
                  </AppText>
                </View>
              ))}
            </View>
          </View>

          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.sectionLabel}
          >
            {t('achievements.listTitle')}
          </AppText>
          {unlockedCount === 0 && (
            <View style={[styles.hintCard, Shadows.soft]}>
              <AppText variant="caption" color={Palette.inkSoft}>
                {t('achievements.emptyHint')}
              </AppText>
            </View>
          )}
          {achievements.map((achievement) => {
            const title = t(achievementTitleKey(achievement.id));
            const description = t(achievementDescriptionKey(achievement.id));
            const status = achievement.unlocked
              ? achievement.unlockedAt !== null
                ? t('achievements.unlockedOn', {
                    date: formatDate(achievement.unlockedAt),
                  })
                : t('achievement.unlockedTitle')
              : t('achievements.locked');
            return (
              <View
                key={achievement.id}
                accessible
                accessibilityLabel={`${title}. ${description}. ${status}`}
                style={[
                  styles.achievementCard,
                  Shadows.soft,
                  !achievement.unlocked && styles.lockedCard,
                ]}
              >
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: achievement.unlocked
                        ? Palette.sunSoft
                        : Palette.cream,
                    },
                  ]}
                >
                  <AppText
                    style={[
                      styles.badgeGlyph,
                      {
                        color: achievement.unlocked
                          ? Palette.sun
                          : Palette.inkFaint,
                      },
                    ]}
                  >
                    {achievement.unlocked ? '★' : '☆'}
                  </AppText>
                </View>
                <View style={styles.achievementText}>
                  <AppText
                    variant="label"
                    color={achievement.unlocked ? Palette.ink : Palette.inkSoft}
                  >
                    {title}
                  </AppText>
                  <AppText variant="caption" color={Palette.inkSoft}>
                    {description}
                  </AppText>
                  <AppText
                    variant="tiny"
                    color={
                      achievement.unlocked ? Palette.success : Palette.inkFaint
                    }
                  >
                    {status}
                  </AppText>
                </View>
              </View>
            );
          })}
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  headerText: { flex: 1 },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radius.pill,
    paddingHorizontal: 13,
    height: 42,
  },
  starGlyph: {
    color: Palette.sun,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: 10,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  statTile: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 76,
    borderRadius: Radius.md,
    backgroundColor: Palette.cream,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  statTileWide: { flexBasis: '45%' },
  sectionLabel: {
    marginTop: Spacing.sm,
    marginLeft: 4,
  },
  hintCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 2,
    borderColor: Palette.lavenderSoft,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  lockedCard: { backgroundColor: 'rgba(255,255,255,0.68)' },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeGlyph: { fontSize: 24, lineHeight: 28, fontWeight: '900' },
  achievementText: { flex: 1, gap: 1 },
});
