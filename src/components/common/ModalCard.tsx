import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Palette, Radius, Shadows } from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { useMotionPlan } from '@/services/motion';

export interface ModalCardProps {
  visible: boolean;
  onRequestClose: () => void;
  children: ReactNode;
  /** When false, tapping the dim backdrop does nothing. */
  dismissOnBackdrop?: boolean;
  /** Opt-in: scroll tall content and stay clear of the on-screen keyboard. */
  keyboardAware?: boolean;
}

export function ModalCard({
  visible,
  onRequestClose,
  children,
  dismissOnBackdrop = true,
  keyboardAware = false,
}: ModalCardProps) {
  const { t } = useT();
  const motion = useMotionPlan();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    if (!motion.springs) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: true,
      speed: 16,
      bounciness: 8,
    }).start();
  }, [visible, progress, motion.springs]);

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const backdrop = (
    <Pressable
      style={styles.backdrop}
      onPress={dismissOnBackdrop ? onRequestClose : undefined}
      accessibilityLabel={t('common.closeDialog')}
      accessibilityRole="button"
    />
  );

  const card = (
    <Animated.View
      style={[
        styles.card,
        keyboardAware && styles.cardKeyboardAware,
        { opacity, transform: [{ scale }] },
      ]}
    >
      {keyboardAware ? (
        <ScrollView
          style={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </Animated.View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      {keyboardAware ? (
        <KeyboardAvoidingView
          style={[
            styles.root,
            {
              paddingTop: Math.max(22, insets.top),
              paddingBottom: Math.max(22, insets.bottom),
            },
          ]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {backdrop}
          {card}
        </KeyboardAvoidingView>
      ) : (
        <View style={styles.root}>
          {backdrop}
          {card}
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Palette.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Palette.paper,
    borderRadius: Radius.xl,
    padding: 24,
    ...Shadows.card,
  },
  cardKeyboardAware: { maxHeight: '100%' },
  scroll: { flexGrow: 0 },
});
