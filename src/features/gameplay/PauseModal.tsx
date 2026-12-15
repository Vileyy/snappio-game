import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { ModalCard } from '@/components/common/ModalCard';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ProgressBar } from '@/components/common/ProgressBar';
import { Palette, Spacing } from '@/constants/theme';

export interface PauseModalProps {
  visible: boolean;
  levelTitle: string;
  themeName: string;
  accent: string;
  placed: number;
  total: number;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export function PauseModal({
  visible,
  levelTitle,
  themeName,
  accent,
  placed,
  total,
  onResume,
  onRestart,
  onHome,
}: PauseModalProps) {
  return (
    <ModalCard visible={visible} onRequestClose={onResume}>
      <View style={styles.content}>
        <View style={[styles.badge, { backgroundColor: `${accent}22` }]}>
          <AppText variant="title" color={accent}>
            ❚❚
          </AppText>
        </View>
        <AppText variant="title" style={styles.title}>
          Paused
        </AppText>
        <AppText variant="body" color={Palette.inkSoft} style={styles.subtitle}>
          {themeName} · {levelTitle}
        </AppText>

        <View style={styles.progressBox}>
          <View style={styles.progressLabelRow}>
            <AppText variant="label" color={Palette.inkSoft}>
              Organized
            </AppText>
            <AppText variant="label" color={Palette.ink}>
              {placed} / {total}
            </AppText>
          </View>
          <ProgressBar value={total > 0 ? placed / total : 0} color={accent} trackColor={Palette.creamDeep} height={10} />
        </View>

        <PrimaryButton title="Resume" onPress={onResume} variant="coral" size="lg" style={styles.full} />
        <View style={styles.row}>
          <PrimaryButton title="Restart" onPress={onRestart} variant="sun" size="md" style={styles.flex} />
          <PrimaryButton title="Home" onPress={onHome} variant="ghost" size="md" style={styles.flex} />
        </View>
      </View>
    </ModalCard>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center' },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: { marginTop: 2 },
  subtitle: { marginTop: 4, textAlign: 'center' },
  progressBox: { width: '100%', marginTop: Spacing.lg, marginBottom: Spacing.xl, gap: 6 },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  full: { width: '100%' },
  row: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md, width: '100%' },
  flex: { flex: 1 },
});
