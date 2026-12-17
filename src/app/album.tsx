import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { RoundButton } from '@/components/common/RoundButton';
import { ScreenBackground } from '@/components/common/ScreenBackground';
import { Gradients, Palette, Radius, Shadows, Spacing } from '@/constants/theme';
import { buildAlbum, summarizeAlbum, type AlbumEntry } from '@/game/album';
import { useProgressStore } from '@/stores/progress.store';

export default function AlbumScreen() {
  const router = useRouter();
  const progress = useProgressStore((s) => s.progress);
  const entries = useMemo(() => buildAlbum(progress), [progress]);
  const summary = useMemo(() => summarizeAlbum(entries), [entries]);
  const nextEntry = entries.find((entry) => entry.themeId === summary.nextThemeId) ?? null;

  return (
    <ScreenBackground colors={Gradients.levels}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <RoundButton glyph="‹" onPress={() => router.back()} accessibilityLabel="Go back" />
          <View style={styles.headerText}>
            <AppText variant="title">Tidy Album</AppText>
            <AppText variant="caption" color={Palette.inkSoft}>
              {summary.stamps} of {summary.total} room stamps earned
            </AppText>
          </View>
          <View style={[styles.stampPill, Shadows.soft]}>
            <AppText style={styles.stampPillGlyph}>✦</AppText>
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
            <AlbumCard entry={item} isNext={item.themeId === summary.nextThemeId} />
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
  let title: string;
  let body: string;
  if (summary.stamps === 0) {
    title = 'Your stamp album is waiting';
    body = 'Complete all 3 levels in a room to earn its stamp. Start with Study Desk!';
  } else if (nextEntry) {
    const remaining = nextEntry.levels.length - nextEntry.completedCount;
    title = `Next stamp · ${nextEntry.name}`;
    body = `Tidy ${remaining} more ${remaining === 1 ? 'level' : 'levels'} in this room to fill the page.`;
  } else {
    title = 'Every room stamped!';
    body = 'Your whole home is tidy. Replay any room for 3 stars and admire your collection.';
  }
  return (
    <View style={[styles.hintCard, Shadows.soft]}>
      <AppText variant="label" color={Palette.ink}>
        {title}
      </AppText>
      <AppText variant="caption" color={Palette.inkSoft} style={styles.hintBody}>
        {body}
      </AppText>
    </View>
  );
}

function AlbumCard({ entry, isNext }: { entry: AlbumEntry; isNext: boolean }) {
  const status = entry.stampEarned
    ? 'Stamped'
    : !entry.unlocked
      ? 'Locked'
      : entry.completedCount > 0
        ? 'In progress'
        : 'Ready to tidy';
  const label = `${entry.name}, ${status}, ${entry.completedCount} of ${entry.levels.length} levels, ${entry.stars} of ${entry.maxStars} stars${entry.stampEarned ? ', stamp earned' : ''}`;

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
            backgroundColor: entry.stampEarned ? entry.accentSoft : 'rgba(255,255,255,0.72)',
            borderColor: entry.stampEarned ? entry.accent : Palette.creamDeep,
          },
        ]}
      >
        {entry.stampEarned ? (
          <View style={[styles.stampSeal, { backgroundColor: entry.accent }]}>
            <AppText style={styles.stampCheck}>✓</AppText>
          </View>
        ) : (
          <View style={[styles.stampEmpty, { borderColor: entry.unlocked ? entry.accent : Palette.inkFaint }]}>
            <AppText variant="caption" color={entry.unlocked ? entry.accent : Palette.inkFaint}>
              {entry.completedCount}/{entry.levels.length}
            </AppText>
          </View>
        )}
      </View>

      <View style={styles.cardText}>
        <View style={styles.cardTitleRow}>
          <AppText variant="label" color={Palette.ink} style={styles.cardTitle}>
            {entry.name}
          </AppText>
          {isNext && (
            <View style={[styles.nextPill, { backgroundColor: entry.accentSoft }]}>
              <AppText variant="tiny" color={entry.accent}>
                NEXT
              </AppText>
            </View>
          )}
        </View>
        <AppText variant="caption" color={Palette.inkSoft} style={styles.blurb}>
          {entry.blurb}
        </AppText>
        <AppText
          variant="tiny"
          color={entry.stampEarned ? Palette.success : Palette.inkSoft}
          style={styles.status}
        >
          {status} · {entry.completedCount}/{entry.levels.length} levels · ★ {entry.stars}/{entry.maxStars}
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
  stampPillGlyph: { color: Palette.lavender, fontSize: 16, lineHeight: 20, fontWeight: '900' },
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
  stampCheck: { color: '#FFFFFF', fontSize: 22, lineHeight: 26, fontWeight: '900' },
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
  cardTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  cardTitle: { flexShrink: 1 },
  nextPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  blurb: { lineHeight: 17 },
  status: { marginTop: 1 },
});
