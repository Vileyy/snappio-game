import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { ModalCard } from '@/components/common/ModalCard';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { Palette, Spacing } from '@/constants/theme';

export interface TimeUpModalProps {
  visible: boolean;
  levelId: number;
  levelTitle: string;
  placed: number;
  total: number;
  onRetry: () => void;
  onHome: () => void;
}

export function TimeUpModal({
  visible,
  levelId,
  levelTitle,
  placed,
  total,
  onRetry,
  onHome,
}: TimeUpModalProps) {
  return (
    <ModalCard visible={visible} onRequestClose={onHome} dismissOnBackdrop={false}>
      <View style={styles.content}>
        <View style={styles.badge}>
          <AppText variant="title" color={Palette.danger}>
            ⏱
          </AppText>
        </View>
        <AppText variant="title" style={styles.title}>
          Time&apos;s up!
        </AppText>
        <AppText variant="body" color={Palette.inkSoft} style={styles.subtitle}>
          Level {levelId} · {levelTitle}
        </AppText>
        <AppText variant="body" color={Palette.inkSoft} style={styles.subtitle}>
          You organized {placed} of {total} items. Give it another go!
        </AppText>
        <PrimaryButton title="Try Again" onPress={onRetry} variant="coral" size="lg" style={styles.full} />
        <PrimaryButton title="Home" onPress={onHome} variant="ghost" size="md" style={styles.home} />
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
    backgroundColor: Palette.coralSoft,
  },
  title: { marginTop: 2 },
  subtitle: { marginTop: 4, textAlign: 'center' },
  full: { width: '100%', marginTop: Spacing.xl },
  home: { width: '100%', marginTop: Spacing.md },
});
