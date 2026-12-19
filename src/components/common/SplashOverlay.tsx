import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Gradients, Palette, Shadows } from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { useMotionPlan } from '@/services/motion';

const LOGO = require('../../../assets/images/splash-icon.png') as number;
/** Keep the brand moment short: the app must feel instant. */
const MIN_VISIBLE_MS = 650;
const EXIT_MS = 260;

export interface SplashOverlayProps {
  /** True once persisted state is hydrated and the app can render behind the splash. */
  hide: boolean;
  onFinished: () => void;
}

/**
 * Animated launch screen: the SNAPPIO cube pops in with its halo, the wordmark
 * slides up, then the whole overlay fades out into the home screen.
 */
export function SplashOverlay({ hide, onFinished }: SplashOverlayProps) {
  const { t } = useT();
  const motion = useMotionPlan();
  const enter = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const [minElapsed, setMinElapsed] = useState(false);
  const finished = useRef(false);

  useEffect(() => {
    if (!motion.splashIntro) {
      enter.setValue(1);
      pulse.setValue(0.5);
    } else {
      Animated.spring(enter, {
        toValue: 1,
        useNativeDriver: true,
        speed: 7,
        bounciness: 9,
      }).start();
    }
    let pulseLoop: Animated.CompositeAnimation | null = null;
    if (motion.pulseLoops) {
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 1100,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 1100,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );
      pulseLoop.start();
    }
    const timer = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    return () => {
      pulseLoop?.stop();
      clearTimeout(timer);
    };
  }, [enter, pulse, motion.splashIntro, motion.pulseLoops]);

  useEffect(() => {
    if (!hide || !minElapsed) return;
    if (!motion.reduceMotion) {
      Animated.timing(exit, {
        toValue: 0,
        duration: EXIT_MS,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        if (finished.current) return;
        finished.current = true;
        onFinished();
      });
      return;
    }
    exit.setValue(0);
    finished.current = true;
    onFinished();
  }, [exit, hide, minElapsed, onFinished, motion.reduceMotion]);

  const logoStyle = {
    opacity: enter,
    transform: [
      {
        scale: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [0.55, 1],
        }),
      },
      {
        rotate: enter.interpolate({
          inputRange: [0, 1],
          outputRange: ['-10deg', '0deg'],
        }),
      },
    ],
  };
  const wordStyle = {
    opacity: enter.interpolate({ inputRange: [0.4, 1], outputRange: [0, 1] }),
    transform: [
      {
        translateY: enter.interpolate({
          inputRange: [0.4, 1],
          outputRange: [14, 0],
        }),
      },
    ],
  };
  const haloStyle = {
    opacity: pulse.interpolate({
      inputRange: [0, 1],
      outputRange: [0.35, 0.7],
    }),
    transform: [
      {
        scale: pulse.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.12],
        }),
      },
    ],
  };
  const sparkleStyle = {
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
  };

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={() => undefined}
    >
      <StatusBar style="dark" />
      <Animated.View
        pointerEvents="auto"
        accessibilityRole="progressbar"
        accessibilityLabel={t('splash.loading')}
        style={[styles.root, { opacity: exit }]}
      >
        <LinearGradient
          colors={Gradients.home}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={[styles.halo, haloStyle]} />
        <Animated.View style={[styles.logoHalo, logoStyle]}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        </Animated.View>
        <Animated.View style={[{ alignItems: 'center' }, wordStyle]}>
          <AppText
            variant="hero"
            color={Palette.coralDark}
            style={styles.wordmark}
          >
            SNAPPIO
          </AppText>
          <AppText
            variant="tiny"
            color={Palette.inkSoft}
            style={styles.tagline}
          >
            {t('splash.tagline')}
          </AppText>
        </Animated.View>
        <Animated.View
          style={[styles.sparkle, styles.sparkleOne, sparkleStyle]}
        >
          <View style={styles.sparkleDot} />
        </Animated.View>
        <Animated.View
          style={[styles.sparkle, styles.sparkleTwo, sparkleStyle]}
        >
          <View style={[styles.sparkleDot, styles.sparkleDotSun]} />
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  halo: {
    position: 'absolute',
    top: '50%',
    marginTop: -128,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  logoHalo: {
    width: 136,
    height: 136,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.95)',
    ...Shadows.card,
  },
  logo: { width: 128, height: 128, borderRadius: 36 },
  wordmark: {
    marginTop: 18,
    letterSpacing: 2,
    textShadowColor: 'rgba(255,255,255,0.85)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 0,
  },
  tagline: { marginTop: 4, letterSpacing: 2.2 },
  sparkle: { position: 'absolute' },
  sparkleOne: { top: '36%', right: '24%' },
  sparkleTwo: { bottom: '34%', left: '22%' },
  sparkleDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Palette.lavender,
  },
  sparkleDotSun: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.sun,
  },
});
