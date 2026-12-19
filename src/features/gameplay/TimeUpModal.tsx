import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { ModalCard } from '@/components/common/ModalCard';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { Palette, Spacing } from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';

export interface TimeUpModalProps {
  visible: boolean;
  levelId: number;
  levelTitle: string;
  subtitleOverride?: string;
  placed: number;
  total: number;
  /** One-time offer shown after the first Time's Up while the timer is still on. */
  relaxedNudge?: boolean;
  onRelaxed?: () => void;
  onRetry: () => void;
  onHome: () => void;
}

export function TimeUpModal({
  visible,
  levelId,
  levelTitle,
  subtitleOverride,
  placed,
  total,
  relaxedNudge = false,
  onRelaxed,
  onRetry,
  onHome,
}: TimeUpModalProps) {
  const { t } = useT();
  return (
    <ModalCard
      visible={visible}
      onRequestClose={onHome}
      dismissOnBackdrop={false}
    >
      <View style={styles.content}>
        <View style={styles.badge}>
          <AppText variant="title" color={Palette.danger}>
            ⏱
          </AppText>
        </View>
        <AppText variant="title" style={styles.title}>
          {t('game.timeUpTitle')}
        </AppText>
        <AppText variant="body" color={Palette.inkSoft} style={styles.subtitle}>
          {subtitleOverride ??
            t('game.levelSubtitle', { id: levelId, title: levelTitle })}
        </AppText>
        <AppText variant="body" color={Palette.inkSoft} style={styles.subtitle}>
          {t('game.timeUpBody', { placed, total })}
        </AppText>
        {relaxedNudge && onRelaxed && (
          <View style={styles.nudge}>
            <AppText variant="label" color={Palette.ink}>
              {t('game.relaxedNudgeTitle')}
            </AppText>
            <AppText
              variant="caption"
              color={Palette.inkSoft}
              style={styles.nudgeBody}
            >
              {t('game.relaxedNudgeBody')}
            </AppText>
            <PrimaryButton
              title={t('game.relaxedNudgeAction')}
              onPress={onRelaxed}
              variant="mint"
              size="md"
              style={styles.nudgeButton}
            />
          </View>
        )}
        <PrimaryButton
          title={t('game.tryAgain')}
          onPress={onRetry}
          variant="coral"
          size="lg"
          style={styles.full}
        />
        <PrimaryButton
          title={t('common.home')}
          onPress={onHome}
          variant="ghost"
          size="md"
          style={styles.home}
        />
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
  nudge: {
    width: '100%',
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: 16,
    backgroundColor: Palette.skySoft,
    alignItems: 'center',
  },
  nudgeBody: { marginTop: 2, textAlign: 'center' },
  nudgeButton: { alignSelf: 'stretch', marginTop: Spacing.sm },
  full: { width: '100%', marginTop: Spacing.xl },
  home: { width: '100%', marginTop: Spacing.md },
});
