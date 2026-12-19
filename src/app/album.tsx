import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { RoundButton } from '@/components/common/RoundButton';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import {
  Fonts,
  Gradients,
  Palette,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { buildAlbum, summarizeAlbum, type AlbumEntry } from '@/game/album';
import { stickerDef } from '@/game/unlockables';
import {
  getChallengeCompletedCount,
  getChallengeStars,
} from '@/game/engine/progression';
import { TOTAL_LEVELS } from '@/game/constants';
import { useProgressStore } from '@/stores/progress.store';

export default function AlbumScreen() {
  const router = useRouter();
  const { t } = useT();
  const progress = useProgressStore((s) => s.progress);
  const sticker = stickerDef(progress.selectedSticker);
  const challengeCompleted = getChallengeCompletedCount(progress);
  const challengeStars = getChallengeStars(progress);
  const entries = useMemo(() => buildAlbum(progress), [progress]);
  const summary = useMemo(() => summarizeAlbum(entries), [entries]);
  const nextEntry =
    entries.find((entry) => entry.themeId === summary.nextThemeId) ?? null;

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
            <AppText variant="title">{t('album.title')}</AppText>
            <AppText variant="caption" color={Palette.inkSoft}>
              {t('album.stampsSummary', {
                stamps: summary.stamps,
                total: summary.total,
              })}
            </AppText>
            {challengeCompleted > 0 && (
              <AppText variant="tiny" color={Palette.coralDark}>
                {t('album.challengeSummary', {
                  completed: challengeCompleted,
                  total: TOTAL_LEVELS,
                  stars: challengeStars,
                })}
              </AppText>
            )}
          </View>
          <View style={[styles.stampPill, Shadows.soft]}>
            <AppText style={styles.stampPillGlyph}>{sticker.glyph}</AppText>
            <AppText variant="label" color={Palette.ink}>
              {summary.stamps}
            </AppText>
          </View>
        </View>

        <FlatList
          data={entries}
          keyExtractor={(item) => item.themeId}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          windowSize={7}
          ListHeaderComponent={
            <AlbumHint summary={summary} nextEntry={nextEntry} />
          }
          renderItem={({ item }) => (
            <AlbumCard
              entry={item}
              isNext={item.themeId === summary.nextThemeId}
              stickerGlyph={sticker.glyph}
            />
          )}
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

function AlbumHint({
  summary,
  nextEntry,
}: {
  summary: { stamps: number; total: number; nextThemeId: string | null };
  nextEntry: AlbumEntry | null;
}) {
  const { t, themeName } = useT();
  let title: string;
  let body: string;
  if (summary.stamps === 0) {
    title = t('album.hintEmptyTitle');
    body = t('album.hintEmptyBody');
  } else if (nextEntry) {
    const remaining = nextEntry.levels.length - nextEntry.completedCount;
    title = t('album.hintNextTitle', {
      name: themeName(nextEntry.themeId, nextEntry.name),
    });
    body = t(
      remaining === 1 ? 'album.hintNextBodyOne' : 'album.hintNextBodyMany',
      { count: remaining },
    );
  } else {
    title = t('album.hintDoneTitle');
    body = t('album.hintDoneBody');
  }
  return (
    <View style={[styles.hintCard, Shadows.soft]}>
      <AppText variant="label" color={Palette.ink}>
        {title}
      </AppText>
      <AppText
        variant="caption"
        color={Palette.inkSoft}
        style={styles.hintBody}
      >
        {body}
      </AppText>
    </View>
  );
}

function AlbumCard({
  entry,
  isNext,
  stickerGlyph,
}: {
  entry: AlbumEntry;
  isNext: boolean;
  stickerGlyph: string;
}) {
  const { t, themeName, themeTagline } = useT();
  const status = entry.stampEarned
    ? t('album.statusStamped')
    : !entry.unlocked
      ? t('album.statusLocked')
      : entry.completedCount > 0
        ? t('album.statusInProgress')
        : t('album.statusReady');
  const name = themeName(entry.themeId, entry.name);
  const label =
    t('album.cardA11y', {
      name,
      status,
      completed: entry.completedCount,
      total: entry.levels.length,
      stars: entry.stars,
      maxStars: entry.maxStars,
    }) + (entry.stampEarned ? t('album.stampEarned') : '');

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.card,
        Shadows.soft,
        isNext && { borderColor: entry.accent },
        entry.stampEarned && { backgroundColor: 'rgba(255,255,255,0.96)' },
        !entry.stampEarned && styles.cardPending,
        !entry.unlocked && styles.cardLocked,
      ]}
    >
      <View
        style={[
          styles.stampWrap,
          {
            backgroundColor: entry.stampEarned
              ? entry.accentSoft
              : 'rgba(255,255,255,0.72)',
            borderColor: entry.stampEarned ? entry.accent : Palette.creamDeep,
          },
        ]}
      >
        {entry.stampEarned ? (
          <View style={[styles.stampSeal, { backgroundColor: entry.accent }]}>
            <AppText style={styles.stampCheck}>{stickerGlyph}</AppText>
          </View>
        ) : (
          <View
            style={[
              styles.stampEmpty,
              { borderColor: entry.unlocked ? entry.accent : Palette.inkFaint },
            ]}
          >
            <AppText
              variant="caption"
              color={entry.unlocked ? entry.accent : Palette.inkFaint}
            >
              {entry.completedCount}/{entry.levels.length}
            </AppText>
          </View>
        )}
      </View>

      <View style={styles.cardText}>
        <View style={styles.cardTitleRow}>
          <AppText variant="label" color={Palette.ink} style={styles.cardTitle}>
            {name}
          </AppText>
          {isNext && (
            <View
              style={[styles.nextPill, { backgroundColor: entry.accentSoft }]}
            >
              <AppText variant="tiny" color={entry.accent}>
                {t('album.next')}
              </AppText>
            </View>
          )}
        </View>
        <AppText variant="caption" color={Palette.inkSoft} style={styles.blurb}>
          {themeTagline(entry.themeId, entry.blurb)}
        </AppText>
        <AppText
          variant="tiny"
          color={entry.stampEarned ? Palette.success : Palette.inkSoft}
          style={styles.status}
        >
          {t('album.meta', {
            status,
            completed: entry.completedCount,
            total: entry.levels.length,
            stars: entry.stars,
            maxStars: entry.maxStars,
          })}
        </AppText>
      </View>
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
  stampPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radius.pill,
    paddingHorizontal: 13,
    height: 42,
  },
  stampPillGlyph: {
    color: Palette.lavender,
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: 10,
  },
  hintCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: 4,
    borderWidth: 2,
    borderColor: Palette.lavenderSoft,
  },
  hintBody: { marginTop: 3, lineHeight: 17 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 2.5,
    borderColor: 'transparent',
  },
  cardPending: { backgroundColor: 'rgba(255,255,255,0.72)' },
  cardLocked: { opacity: 0.72 },
  stampWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampSeal: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  stampCheck: {
    color: '#FFFFFF',
    fontFamily: Fonts.regular,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  stampEmpty: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1, gap: 2 },
  cardTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: { flexShrink: 1 },
  nextPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  blurb: { lineHeight: 17 },
  status: { marginTop: 1 },
});
