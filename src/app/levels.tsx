import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { RoundButton } from '@/components/common/RoundButton';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import { StarRating } from '@/components/common/StarRating';
import {
  Gradients,
  Palette,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { TOTAL_LEVELS } from '@/game/constants';
import {
  getCompletedCount,
  getContinueLevelId,
  getTotalStars,
  isLevelUnlocked,
} from '@/game/engine/progression';
import { buildLevelChapters, type LevelChapter } from '@/game/levels/chapters';
import { speedMedal } from '@/game/medals';
import { timeLimitMs } from '@/game/engine/session';
import { getTheme } from '@/game/levels/themes';
import { audioManager } from '@/services/audio/audio-manager';
import { haptics } from '@/services/haptics';
import { useProgressStore } from '@/stores/progress.store';
import type { LevelDef, LevelProgress } from '@/types/game';

type LevelsRow =
  | { kind: 'chapter'; chapter: LevelChapter }
  | { kind: 'row'; key: string; levels: LevelDef[] };

function buildRows(chapters: LevelChapter[]): LevelsRow[] {
  const rows: LevelsRow[] = [];
  for (const chapter of chapters) {
    rows.push({ kind: 'chapter', chapter });
    for (let i = 0; i < chapter.levels.length; i += 3) {
      const levels = chapter.levels.slice(i, i + 3);
      rows.push({ kind: 'row', key: `${chapter.themeId}-${i}`, levels });
    }
  }
  return rows;
}

export default function LevelsScreen() {
  const router = useRouter();
  const { t } = useT();
  const progress = useProgressStore((s) => s.progress);
  const totalStars = getTotalStars(progress);
  const completed = getCompletedCount(progress);
  const continueId = getContinueLevelId(progress, TOTAL_LEVELS);
  const rows = useMemo(
    () => buildRows(buildLevelChapters(progress)),
    [progress],
  );

  const openLevel = (level: LevelDef, unlocked: boolean) => {
    if (!unlocked) {
      haptics.light();
      return;
    }
    audioManager.playSfx('tap');
    haptics.light();
    router.push({ pathname: '/game/[id]', params: { id: String(level.id) } });
  };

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
            <AppText variant="title">{t('levels.title')}</AppText>
            <AppText variant="caption" color={Palette.inkSoft}>
              {t('levels.completedCount', { completed, total: TOTAL_LEVELS })}
            </AppText>
          </View>
          <View style={[styles.starPill, Shadows.soft]}>
            <AppText style={styles.starGlyph}>★</AppText>
            <AppText variant="label" color={Palette.ink}>
              {totalStars}
            </AppText>
          </View>
        </View>

        <FlatList
          data={rows}
          keyExtractor={(item) =>
            item.kind === 'chapter'
              ? `chapter-${item.chapter.themeId}`
              : item.key
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          initialNumToRender={16}
          windowSize={7}
          removeClippedSubviews
          renderItem={({ item }) => {
            if (item.kind === 'chapter')
              return <ChapterHeader chapter={item.chapter} />;
            return (
              <View style={styles.column}>
                {item.levels.map((level) => (
                  <LevelCard
                    key={level.id}
                    level={level}
                    saved={progress.levels[String(level.id)]}
                    unlocked={isLevelUnlocked(progress, level.id)}
                    isNext={
                      level.id === continueId &&
                      !progress.levels[String(level.id)]?.completed
                    }
                    onPress={openLevel}
                  />
                ))}
                {Array.from({ length: 3 - item.levels.length }).map((_, i) => (
                  <View key={`spacer-${i}`} style={styles.cardSpacer} />
                ))}
              </View>
            );
          }}
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

function ChapterHeader({ chapter }: { chapter: LevelChapter }) {
  const { themeName, themeTagline } = useT();
  return (
    <View style={styles.chapterHeader}>
      <View
        style={[styles.chapterBadge, { backgroundColor: chapter.accentSoft }]}
      >
        <AppText style={[styles.chapterGlyph, { color: chapter.accent }]}>
          {chapter.complete ? '✓' : '✦'}
        </AppText>
      </View>
      <View style={styles.chapterText}>
        <AppText
          variant="label"
          color={Palette.ink}
          numberOfLines={1}
          accessibilityRole="header"
        >
          {themeName(chapter.themeId, chapter.name)}
        </AppText>
        <AppText variant="tiny" color={Palette.inkSoft} numberOfLines={2}>
          {themeTagline(chapter.themeId, chapter.tagline)}
        </AppText>
      </View>
      <View style={styles.chapterProgress}>
        <AppText
          variant="caption"
          color={chapter.complete ? Palette.success : Palette.ink}
        >
          {chapter.completedCount}/{chapter.levels.length}
        </AppText>
        <AppText variant="tiny" color={Palette.inkSoft}>
          ★ {chapter.stars}/{chapter.maxStars}
        </AppText>
      </View>
    </View>
  );
}

function LevelCard({
  level,
  saved,
  unlocked,
  isNext,
  onPress,
}: {
  level: LevelDef;
  saved: LevelProgress | undefined;
  unlocked: boolean;
  isNext: boolean;
  onPress: (level: LevelDef, unlocked: boolean) => void;
}) {
  const { t, themeName, levelName } = useT();
  const theme = getTheme(level.theme);
  const localizedName = levelName(level.id, level.name);
  const medal = saved
    ? speedMedal(saved.bestTimeMs, timeLimitMs(level.id))
    : null;
  return (
    <Pressable
      onPress={() => onPress(level, unlocked)}
      accessibilityRole="button"
      accessibilityLabel={
        unlocked
          ? t('levels.levelStars', {
              id: level.id,
              name: localizedName,
              stars: saved?.stars ?? 0,
            })
          : t('levels.levelLocked', { id: level.id })
      }
      style={({ pressed }) => [
        styles.card,
        Shadows.soft,
        { borderColor: isNext ? theme.accent : 'transparent' },
        !unlocked && styles.cardLocked,
        pressed && styles.cardPressed,
      ]}
    >
      <View
        style={[
          styles.badge,
          { backgroundColor: unlocked ? theme.accentSoft : '#EDE6F3' },
        ]}
      >
        {unlocked ? (
          <AppText variant="heading" color={theme.accent}>
            {level.id}
          </AppText>
        ) : (
          <LockIcon />
        )}
      </View>
      <AppText
        variant="tiny"
        color={unlocked ? theme.accent : Palette.inkSoft}
        numberOfLines={2}
      >
        {themeName(theme.id, theme.name)}
      </AppText>
      <AppText
        variant="caption"
        color={unlocked ? Palette.ink : Palette.inkSoft}
        numberOfLines={2}
        style={styles.name}
      >
        {localizedName}
      </AppText>
      {unlocked ? (
        <>
          <StarRating stars={saved?.stars ?? 0} size={13} />
          {medal && (
            <AppText
              variant="tiny"
              color={
                medal === 'gold'
                  ? '#B8791A'
                  : medal === 'silver'
                    ? '#6E7C8F'
                    : '#A96134'
              }
              numberOfLines={1}
              style={{ fontWeight: '700' }}
            >
              ● {t(`medal.${medal}`)}
            </AppText>
          )}
        </>
      ) : (
        <AppText variant="tiny" color={Palette.inkSoft}>
          {t('levels.locked')}
        </AppText>
      )}
    </Pressable>
  );
}

function LockIcon() {
  return (
    <View style={styles.lockWrap}>
      <View style={styles.lockShackle} />
      <View style={styles.lockBody} />
    </View>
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
  list: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: 10,
  },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: Spacing.sm,
    paddingHorizontal: 2,
  },
  chapterBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chapterGlyph: { fontSize: 16, lineHeight: 20, fontWeight: '900' },
  chapterText: { flex: 1 },
  chapterProgress: { alignItems: 'flex-end', minWidth: 52 },
  column: { flexDirection: 'row', gap: 10 },
  cardSpacer: { flex: 1 },
  card: {
    flex: 1,
    minHeight: 146,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 2.5,
    gap: 3,
  },
  cardLocked: {
    backgroundColor: '#F7F3FA',
    borderColor: 'rgba(122, 104, 137, 0.18)',
  },
  cardPressed: { opacity: 0.82, transform: [{ scale: 0.97 }] },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  name: { fontWeight: '800', textAlign: 'center' },
  lockWrap: {
    width: 22,
    height: 24,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  lockShackle: {
    width: 13,
    height: 12,
    borderWidth: 2.5,
    borderBottomWidth: 0,
    borderColor: Palette.inkFaint,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    marginBottom: -2,
  },
  lockBody: {
    width: 19,
    height: 14,
    borderRadius: 4,
    backgroundColor: Palette.inkFaint,
  },
});
