import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  PanResponder,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { Palette, Radius, Shadows } from '@/constants/theme';
import type { ThemeDef } from '@/game/levels/themes';
import { getTrayAssets } from '@/game/levels/tray-assets';
import { levelDistractors } from '@/game/levels/layout';
import {
  accessibleDropInput,
  accessibleTargetIndex,
  activeLimitedSlots,
  isHiddenTwist,
  isLimitedTwist,
  isOrderTwist,
  objectIdForIndex,
} from '@/game/engine/session';
import { getItemAsset } from '@/game/objects/item-assets';
import { dragProximity, snapBurstScale, snapPopScale } from '@/game/feedback';
import type { DropOutcome } from '@/game/engine/session';
import { useT } from '@/i18n/useTranslation';
import { haptics } from '@/services/haptics';
import { useMotionPlan } from '@/services/motion';
import type { LevelDef, LevelLayout } from '@/types/game';

/** World bounds the layout uses, mapped onto the board view. */
const WORLD = { minX: -1.9, maxX: 1.9, minZ: -3.75, maxZ: 3.3 };
const SLOT_W = 1.28;
const SLOT_H = 0.92;
const ITEM_SIZE = 64;

export interface FlatBoardProps {
  level: LevelDef;
  layout: LevelLayout;
  theme: ThemeDef;
  placed: Record<string, true>;
  selectedObjectId: string | null;
  hintObjectId: string | null;
  themeAccent: string;
  /** Resolved tray palette override (frame + insert colors). */
  palette: { frame: string; insert: string };
  onDrop: (objectId: string, x: number, z: number) => DropOutcome | null | void;
  onSelect: (objectId: string) => void;
}

export function FlatBoard({
  level,
  layout,
  theme,
  placed,
  selectedObjectId,
  hintObjectId,
  palette,
  onDrop,
  onSelect,
}: FlatBoardProps) {
  const insets = useSafeAreaInsets();
  const motion = useMotionPlan();
  const { t, itemLabel } = useT();
  const [size, setSize] = useState({ w: 1, h: 1 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ w: Math.max(1, width), h: Math.max(1, height) });
  };

  const project = useMemo(() => {
    const padTop = insets.top + 96;
    const padBottom = insets.bottom + 88;
    const sx = size.w / (WORLD.maxX - WORLD.minX);
    const usableH = Math.max(1, size.h - padTop - padBottom);
    const sy = usableH / (WORLD.maxZ - WORLD.minZ);
    return {
      x: (wx: number) => (wx - WORLD.minX) * sx,
      y: (wz: number) => padTop + (wz - WORLD.minZ) * sy,
      sx,
      sy,
    };
  }, [size, insets.top, insets.bottom]);

  const tray = useMemo(() => {
    const pad = 0.5;
    const minX = Math.min(...layout.targets.map((t) => t.x)) - pad - 0.2;
    const maxX = Math.max(...layout.targets.map((t) => t.x)) + pad + 0.2;
    const minZ = Math.min(...layout.targets.map((t) => t.z)) - pad - 0.2;
    const maxZ = Math.max(...layout.targets.map((t) => t.z)) + pad + 0.2;
    return {
      left: project.x(minX),
      top: project.y(minZ),
      width: (maxX - minX) * project.sx,
      height: (maxZ - minZ) * project.sy,
    };
  }, [layout.targets, project]);

  // Custom palettes render as clean solid colors instead of the theme's baked textures.
  const useThemeTextures =
    palette.frame === theme.frame && palette.insert === theme.insert;
  const slotW = SLOT_W * project.sx;
  const slotH = SLOT_H * project.sy;
  const trayAssets = getTrayAssets(theme.id);
  const ordered = isOrderTwist(level);
  const hidden = isHiddenTwist(level);
  const spares = levelDistractors(level);
  const limitedOpen = isLimitedTwist(level)
    ? activeLimitedSlots(level, placed)
    : null;

  // Sparkle burst whenever an item snaps into its slot.
  const [bursts, setBursts] = useState<
    { id: number; x: number; y: number; accuracy: number }[]
  >([]);
  const burstId = useRef(0);
  const snapAccuracyRef = useRef<Record<string, number>>({});
  const handleItemDrop = useCallback(
    (objectId: string, x: number, z: number): DropOutcome | null | void => {
      const outcome = onDrop(objectId, x, z);
      if (outcome?.result === 'snap')
        snapAccuracyRef.current[objectId] = outcome.accuracy;
      return outcome;
    },
    [onDrop],
  );
  const prevPlaced = useRef<Record<string, true>>({});
  useEffect(() => {
    const fresh = Object.keys(placed).filter((id) => !prevPlaced.current[id]);
    prevPlaced.current = placed;
    if (fresh.length === 0 || !motion.snapBurst) return;
    const added = fresh.flatMap((id) => {
      const index = Number(id.replace('obj-', ''));
      const target = layout.targets[index];
      if (!target) return [];
      return [
        {
          id: ++burstId.current,
          x: project.x(target.x),
          y: project.y(target.z),
          accuracy: snapAccuracyRef.current[id] ?? 0.5,
        },
      ];
    });
    if (added.length === 0) return;
    setBursts((prev) => [...prev, ...added]);
    const timer = setTimeout(() => {
      setBursts((prev) =>
        prev.filter((b) => !added.some((a) => a.id === b.id)),
      );
    }, 750);
    return () => clearTimeout(timer);
  }, [placed, layout.targets, project, motion.snapBurst]);

  return (
    <View style={styles.root} onLayout={onLayout}>
      {/* Static tray + cutouts rasterized once into a hardware layer so drags only move the item. */}
      <View
        pointerEvents="none"
        renderToHardwareTextureAndroid
        style={StyleSheet.absoluteFill}
      >
        {/* organizer tray: bottom lip, chunky frame, recessed insert and handle */}
        <View
          style={[
            styles.trayLip,
            {
              left: tray.left,
              top: tray.top + 10,
              width: tray.width,
              height: tray.height,
            },
          ]}
        />
        <View
          style={[
            styles.trayHandle,
            {
              left: project.x(0) - 38,
              top: tray.top + tray.height + 4,
              backgroundColor: palette.frame,
            },
          ]}
        />
        <View
          style={[styles.trayFrame, tray, { backgroundColor: palette.frame }]}
        >
          {useThemeTextures && (
            <Image
              source={trayAssets.frame}
              resizeMode="repeat"
              style={StyleSheet.absoluteFill}
            />
          )}
        </View>
        <View
          style={[
            styles.trayInsert,
            {
              left: tray.left + 8,
              top: tray.top + 8,
              width: Math.max(0, tray.width - 16),
              height: Math.max(0, tray.height - 16),
              backgroundColor: palette.insert,
            },
          ]}
        >
          {useThemeTextures && (
            <Image
              source={trayAssets.insert}
              resizeMode="repeat"
              style={StyleSheet.absoluteFill}
            />
          )}
        </View>

        {layout.targets.map((target, index) => {
          const objectId = objectIdForIndex(index);
          const item = level.items[index];
          const filled = !!placed[objectId];
          const hinted = hintObjectId === objectId;
          const selected = selectedObjectId === objectId;
          const locked =
            limitedOpen !== null && !filled && !limitedOpen.includes(index);
          // Hidden twist reveals only the selected/hinted item's silhouette.
          const showGhost = !filled && (!hidden || hinted || selected);
          return (
            <View
              key={`slot-${index}`}
              style={[
                styles.slot,
                {
                  left: project.x(target.x) - slotW / 2,
                  top: project.y(target.z) - slotH / 2,
                  width: slotW,
                  height: slotH,
                  backgroundColor: hinted
                    ? 'rgba(255,255,255,0.24)'
                    : locked
                      ? 'rgba(0,0,0,0.08)'
                      : 'transparent',
                  borderColor: hinted
                    ? theme.accent
                    : locked
                      ? 'rgba(0,0,0,0.14)'
                      : 'transparent',
                  borderStyle: locked ? 'dashed' : 'solid',
                },
              ]}
            >
              {showGhost && (
                <>
                  <Image
                    source={getItemAsset(item.model)}
                    tintColor={hinted ? theme.accent : '#FFFFFF'}
                    resizeMode="contain"
                    style={[
                      styles.slotGhost,
                      {
                        width: slotW * 0.82,
                        height: slotH * 0.82,
                        opacity: hinted ? 0.5 : 0.32,
                        transform: [{ translateX: 2 }, { translateY: 2 }],
                      },
                    ]}
                  />
                  <Image
                    source={getItemAsset(item.model)}
                    tintColor={hinted ? theme.accent : '#241A33'}
                    resizeMode="contain"
                    style={[
                      styles.slotGhost,
                      {
                        width: slotW * 0.82,
                        height: slotH * 0.82,
                        opacity: hinted
                          ? 0.9
                          : locked
                            ? 0.12
                            : selected
                              ? 0.55
                              : hidden
                                ? 0
                                : 0.38,
                      },
                    ]}
                  />
                </>
              )}
              {locked && (
                <View pointerEvents="none" style={styles.slotLock}>
                  <View style={styles.slotLockShackle} />
                  <View style={styles.slotLockBody} />
                </View>
              )}
              {ordered && !filled && (
                <View
                  pointerEvents="none"
                  style={[styles.orderBadge, { backgroundColor: theme.accent }]}
                >
                  <AppText style={styles.orderBadgeText}>{index + 1}</AppText>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {motion.snapBurst &&
        bursts.map((b) => (
          <SnapBurst
            key={b.id}
            x={b.x}
            y={b.y}
            color={theme.accent}
            burstScale={snapBurstScale(b.accuracy)}
          />
        ))}

      {level.items.map((item, index) => (
        <BoardItem
          key={objectIdForIndex(index)}
          objectId={objectIdForIndex(index)}
          asset={getItemAsset(item.model)}
          home={layout.scatter[index]}
          target={
            placed[objectIdForIndex(index)] ? layout.targets[index] : null
          }
          project={project}
          index={index}
          targets={layout.targets}
          tolerance={level.tolerance ?? 0.62}
          accent={theme.accent}
          isDistractor={false}
          level={level}
          placed={placed}
          a11yLabel={t('game.itemPlaceA11y', {
            item: itemLabel(item.label),
          })}
          onDrop={handleItemDrop}
          onSelect={onSelect}
        />
      ))}
      {spares.map((item, spareIndex) => {
        const index = level.items.length + spareIndex;
        return (
          <BoardItem
            key={objectIdForIndex(index)}
            objectId={objectIdForIndex(index)}
            asset={getItemAsset(item.model)}
            home={layout.scatter[index]}
            target={null}
            project={project}
            index={index}
            targets={layout.targets}
            tolerance={level.tolerance ?? 0.62}
            accent={theme.accent}
            isDistractor
            level={level}
            placed={placed}
            a11yLabel={t('game.spareItemA11y', {
              item: itemLabel(item.label),
            })}
            onDrop={handleItemDrop}
            onSelect={onSelect}
          />
        );
      })}
    </View>
  );
}

/** Ring pulse + flying sparkles shown when an item lands in its slot. */
function SnapBurst({
  x,
  y,
  color,
  burstScale = 1,
}: {
  x: number;
  y: number;
  color: string;
  burstScale?: number;
}) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [t]);

  const ringScale = t.interpolate({
    inputRange: [0, 1],
    outputRange: [0.62 * burstScale, 1.45 * burstScale],
  });
  const ringOpacity = t.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0.9, 0.55, 0],
  });
  const dots = [0, 45, 90, 135, 180, 225, 270, 315];
  const dotColors = [color, '#FFC94D', '#A98BFF', '#4FD1B0'];

  return (
    <View pointerEvents="none" style={[styles.burst, { left: x, top: y }]}>
      <Animated.View
        style={[
          styles.burstRing,
          {
            borderColor: color,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      {dots.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const dist = t.interpolate({
          inputRange: [0, 1],
          outputRange: [10, 62 * burstScale],
        });
        const dotOpacity = t.interpolate({
          inputRange: [0, 0.25, 1],
          outputRange: [0, 1, 0],
        });
        const scale = t.interpolate({
          inputRange: [0, 0.4, 1],
          outputRange: [0.4, 1.1, 0.5],
        });
        // Interpolated translate values for the fixed radial direction.
        const [dx, dy] = [Math.cos(rad), Math.sin(rad)];
        return (
          <Animated.View
            key={deg}
            style={[
              styles.spark,
              {
                backgroundColor: dotColors[i % dotColors.length],
                opacity: dotOpacity,
                transform: [
                  {
                    translateX: dist.interpolate({
                      inputRange: [0, 62 * burstScale],
                      outputRange: [0, 62 * burstScale * dx],
                    }),
                  },
                  {
                    translateY: dist.interpolate({
                      inputRange: [0, 62 * burstScale],
                      outputRange: [0, 62 * burstScale * dy],
                    }),
                  },
                  { scale },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

interface BoardItemProps {
  objectId: string;
  index: number;
  asset: number;
  home: { x: number; z: number; rotY: number };
  target: { x: number; z: number } | null;
  targets: { x: number; z: number }[];
  tolerance: number;
  accent: string;
  isDistractor: boolean;
  level: LevelDef;
  placed: Record<string, true>;
  a11yLabel: string;
  project: { x: (v: number) => number; y: (v: number) => number };
  onDrop: (objectId: string, x: number, z: number) => DropOutcome | null | void;
  onSelect: (objectId: string) => void;
}

const BoardItem = memo(function BoardItem({
  objectId,
  index,
  asset,
  home,
  target,
  targets,
  tolerance,
  accent,
  isDistractor,
  level,
  placed,
  a11yLabel,
  project,
  onDrop,
  onSelect,
}: BoardItemProps) {
  const motion = useMotionPlan();
  const { t } = useT();
  const rest = useRef(
    new Animated.ValueXY({ x: project.x(home.x), y: project.y(home.z) }),
  ).current;
  const pan = useRef(new Animated.ValueXY()).current;
  const pop = useRef(new Animated.Value(1)).current;
  const tilt = useRef(new Animated.Value((home.rotY * 180) / Math.PI)).current;
  const nearOwn = useRef(new Animated.Value(0)).current;
  const nearWrong = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const lastZoneRef = useRef<'none' | 'own' | 'wrong'>('none');
  const snapAccuracyRef = useRef(0.5);
  const [lifted, setLifted] = useState(false);

  // Bouncy landing when the engine accepts the drop.
  useEffect(() => {
    if (!target) return;
    if (!motion.itemSprings) {
      pop.setValue(1);
      return;
    }
    pop.setValue(0.66);
    Animated.sequence([
      Animated.spring(pop, {
        toValue: snapPopScale(snapAccuracyRef.current),
        useNativeDriver: true,
        friction: 5,
        tension: 220,
      }),
      Animated.spring(pop, {
        toValue: 1,
        useNativeDriver: true,
        friction: 5,
        tension: 160,
      }),
    ]).start();
  }, [pop, target, motion.itemSprings]);

  // Scattered items sit tilted; snapped items straighten up in their slot.
  useEffect(() => {
    const goal = target ? 0 : (home.rotY * 180) / Math.PI;
    if (!motion.itemSprings) {
      tilt.setValue(goal);
      return;
    }
    Animated.spring(tilt, {
      toValue: goal,
      useNativeDriver: true,
      friction: 6,
      tension: 140,
    }).start();
  }, [tilt, target, home.rotY, motion.itemSprings]);

  // Rest position follows the engine: scattered spot, or the target slot once snapped.
  useEffect(() => {
    const goal = target
      ? { x: project.x(target.x), y: project.y(target.z) }
      : { x: project.x(home.x), y: project.y(home.z) };
    if (!motion.itemSprings) {
      rest.setValue(goal);
      return;
    }
    Animated.spring(rest, {
      toValue: goal,
      useNativeDriver: true,
      speed: 18,
      bounciness: 7,
    }).start();
  }, [rest, project, home.x, home.z, target, motion.itemSprings]);

  const scaleX = project.x(1) - project.x(0);
  const scaleY = project.y(1) - project.y(0);

  const playShake = useCallback(() => {
    if (!motion.itemSprings) return;
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, {
        toValue: 1,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: -0.8,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 0.45,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 0,
        duration: 70,
        useNativeDriver: true,
      }),
    ]).start();
  }, [motion.itemSprings, shake]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !target,
        onMoveShouldSetPanResponder: () => !target,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          setLifted(true);
          onSelect(objectId);
        },
        onPanResponderMove: (_, gesture) => {
          pan.setValue({ x: gesture.dx, y: gesture.dy });
          const proximity = dragProximity(
            isDistractor ? null : targets[index],
            targets,
            isDistractor ? -1 : index,
            home.x + gesture.dx / scaleX,
            home.z + gesture.dy / scaleY,
            tolerance,
          );
          if (proximity.zone !== lastZoneRef.current) {
            nearOwn.setValue(proximity.zone === 'own' ? 1 : 0);
            nearWrong.setValue(proximity.zone === 'wrong' ? 1 : 0);
            if (proximity.zone !== 'none') haptics.light();
            lastZoneRef.current = proximity.zone;
          }
        },
        onPanResponderRelease: (_, gesture) => {
          setLifted(false);
          nearOwn.setValue(0);
          nearWrong.setValue(0);
          lastZoneRef.current = 'none';
          if (motion.itemSprings) {
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: true,
              speed: 20,
              bounciness: 0,
            }).start();
          } else {
            pan.setValue({ x: 0, y: 0 });
          }
          const outcome = onDrop(
            objectId,
            home.x + gesture.dx / scaleX,
            home.z + gesture.dy / scaleY,
          );
          if (outcome?.result === 'snap')
            snapAccuracyRef.current = outcome.accuracy;
          if (outcome?.result === 'reject') playShake();
        },
        onPanResponderTerminate: () => {
          setLifted(false);
          nearOwn.setValue(0);
          nearWrong.setValue(0);
          lastZoneRef.current = 'none';
          if (motion.itemSprings) {
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: true,
            }).start();
          } else {
            pan.setValue({ x: 0, y: 0 });
          }
        },
      }),
    [
      home.x,
      home.z,
      index,
      isDistractor,
      objectId,
      onDrop,
      onSelect,
      pan,
      scaleX,
      scaleY,
      target,
      targets,
      tolerance,
      nearOwn,
      nearWrong,
      playShake,
      motion.itemSprings,
    ],
  );

  const defaultTarget = useMemo(
    () => accessibleTargetIndex(level, targets, placed, objectId),
    [level, targets, placed, objectId],
  );

  const accessibilityActions = useMemo<AccessibilityActionInfo[]>(() => {
    if (target !== null || defaultTarget === null) return [];
    const actions: AccessibilityActionInfo[] = [
      {
        name: 'activate',
        label: isDistractor
          ? t('game.placeCutoutA11y', { n: defaultTarget + 1 })
          : t('game.placeMatchingA11y'),
      },
    ];
    for (let i = 0; i < targets.length; i++) {
      if (i === defaultTarget || placed[objectIdForIndex(i)]) continue;
      actions.push({
        name: `cutout-${i}`,
        label: t('game.placeCutoutA11y', { n: i + 1 }),
      });
    }
    return actions;
  }, [defaultTarget, isDistractor, placed, t, target, targets]);

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (target !== null) return;
    const action = event.nativeEvent.actionName;
    let targetIndex: number | undefined;
    if (action === 'activate') targetIndex = defaultTarget ?? undefined;
    else {
      const match = /^cutout-(\d+)$/.exec(action);
      if (!match) return;
      targetIndex = Number(match[1]);
    }
    const input = accessibleDropInput(
      level,
      targets,
      placed,
      objectId,
      targetIndex,
    );
    if (!input) return;
    onSelect(objectId);
    const outcome = onDrop(objectId, input.x, input.z);
    if (outcome?.result === 'snap') snapAccuracyRef.current = outcome.accuracy;
    if (outcome?.result === 'reject') playShake();
  };

  return (
    <Animated.View
      {...responder.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ disabled: target !== null }}
      accessibilityActions={
        accessibilityActions.length > 0 ? accessibilityActions : undefined
      }
      onAccessibilityAction={handleAccessibilityAction}
      renderToHardwareTextureAndroid
      style={[
        styles.item,
        {
          zIndex: lifted ? 30 : 5,
          transform: [
            {
              translateX: Animated.add(
                rest.x,
                Animated.add(
                  pan.x,
                  shake.interpolate({
                    inputRange: [-1, 1],
                    outputRange: [-6, 6],
                  }),
                ),
              ),
            },
            { translateY: Animated.add(rest.y, pan.y) },
            {
              rotate: tilt.interpolate({
                inputRange: [-180, 180],
                outputRange: ['-180deg', '180deg'],
              }),
            },
            { scale: lifted ? 1.15 : pop },
          ],
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.zoneRing, { borderColor: accent, opacity: nearOwn }]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.zoneRing,
          { borderColor: Palette.danger, opacity: nearWrong },
        ]}
      />
      <View
        style={[
          styles.itemShadow,
          {
            opacity: lifted ? 0.35 : target ? 0.6 : 1,
            transform: [{ scale: lifted ? 0.8 : 1 }],
          },
        ]}
      />
      <Image source={asset} resizeMode="contain" style={styles.itemImage} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  trayLip: {
    position: 'absolute',
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(0,0,0,0.20)',
  },
  trayHandle: {
    position: 'absolute',
    width: 76,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.35)',
    opacity: 0.92,
  },
  trayFrame: {
    position: 'absolute',
    borderRadius: Radius.lg,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.32)',
    overflow: 'hidden',
    ...Shadows.card,
  },
  trayInsert: {
    position: 'absolute',
    borderRadius: Radius.md,
    borderWidth: 3,
    borderColor: 'rgba(0,0,0,0.12)',
    overflow: 'hidden',
  },
  slot: {
    position: 'absolute',
    borderRadius: Radius.md,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotGhost: { position: 'absolute' },
  slotLock: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.55,
  },
  slotLockShackle: {
    width: 12,
    height: 10,
    borderWidth: 2.5,
    borderBottomWidth: 0,
    borderColor: Palette.inkSoft,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    marginBottom: -2,
  },
  slotLockBody: {
    width: 18,
    height: 13,
    borderRadius: 4,
    backgroundColor: Palette.inkSoft,
  },
  orderBadge: {
    position: 'absolute',
    top: -9,
    left: -9,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.92)',
  },
  orderBadgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  zoneRing: {
    position: 'absolute',
    left: -7,
    top: -7,
    right: -7,
    bottom: -7,
    borderRadius: 38,
    borderWidth: 3,
  },
  item: {
    position: 'absolute',
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    left: -ITEM_SIZE / 2,
    top: -ITEM_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemShadow: {
    position: 'absolute',
    bottom: 2,
    width: ITEM_SIZE * 0.68,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(30,20,45,0.22)',
  },
  itemImage: { width: ITEM_SIZE, height: ITEM_SIZE },
  burst: {
    position: 'absolute',
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
  },
  spark: { position: 'absolute', width: 9, height: 9, borderRadius: 4.5 },
});
