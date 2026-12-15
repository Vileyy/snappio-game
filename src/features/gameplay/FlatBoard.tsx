import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Shadows } from '@/constants/theme';
import type { ThemeDef } from '@/game/levels/themes';
import { objectIdForIndex } from '@/game/engine/session';
import { getItemAsset } from '@/game/objects/item-assets';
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
  hintObjectId: string | null;
  themeAccent: string;
  onDrop: (objectId: string, x: number, z: number) => void;
  onSelect: (objectId: string) => void;
}

export function FlatBoard({
  level,
  layout,
  theme,
  placed,
  hintObjectId,
  onDrop,
  onSelect,
}: FlatBoardProps) {
  const insets = useSafeAreaInsets();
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

  const slotW = SLOT_W * project.sx;
  const slotH = SLOT_H * project.sy;

  return (
    <View style={styles.root} onLayout={onLayout}>
      {/* organizer tray */}
      <View style={[styles.trayFrame, tray, { backgroundColor: theme.frame }]} />
      <View
        style={[
          styles.trayInsert,
          {
            left: tray.left + 8,
            top: tray.top + 8,
            width: Math.max(0, tray.width - 16),
            height: Math.max(0, tray.height - 16),
            backgroundColor: theme.insert,
          },
        ]}
      />

      {layout.targets.map((target, index) => {
        const objectId = objectIdForIndex(index);
        const item = level.items[index];
        const filled = !!placed[objectId];
        const hinted = hintObjectId === objectId;
        return (
          <View
            key={`slot-${index}`}
            style={[
              styles.slot,
              Shadows.soft,
              {
                left: project.x(target.x) - slotW / 2,
                top: project.y(target.z) - slotH / 2,
                width: slotW,
                height: slotH,
                backgroundColor: theme.pad,
                borderColor: hinted ? theme.accent : 'transparent',
              },
            ]}
          >
            {!filled && (
              <Image
                source={getItemAsset(item.model)}
                tintColor={hinted ? theme.accent : '#4A3B5C'}
                resizeMode="contain"
                style={[
                  styles.slotGhost,
                  { width: slotW * 0.62, height: slotH * 0.62, opacity: hinted ? 0.55 : 0.3 },
                ]}
              />
            )}
          </View>
        );
      })}

      {level.items.map((item, index) => (
        <BoardItem
          key={objectIdForIndex(index)}
          objectId={objectIdForIndex(index)}
          asset={getItemAsset(item.model)}
          home={layout.scatter[index]}
          target={placed[objectIdForIndex(index)] ? layout.targets[index] : null}
          project={project}
          onDrop={onDrop}
          onSelect={onSelect}
        />
      ))}

    </View>
  );
}

interface BoardItemProps {
  objectId: string;
  asset: number;
  home: { x: number; z: number };
  target: { x: number; z: number } | null;
  project: { x: (v: number) => number; y: (v: number) => number };
  onDrop: (objectId: string, x: number, z: number) => void;
  onSelect: (objectId: string) => void;
}

function BoardItem({ objectId, asset, home, target, project, onDrop, onSelect }: BoardItemProps) {
  const rest = useRef(new Animated.ValueXY({ x: project.x(home.x), y: project.y(home.z) })).current;
  const pan = useRef(new Animated.ValueXY()).current;
  const [lifted, setLifted] = useState(false);

  // Rest position follows the engine: scattered spot, or the target slot once snapped.
  useEffect(() => {
    const goal = target ? { x: project.x(target.x), y: project.y(target.z) } : { x: project.x(home.x), y: project.y(home.z) };
    Animated.spring(rest, { toValue: goal, useNativeDriver: false, speed: 18, bounciness: 7 }).start();
  }, [rest, project, home.x, home.z, target]);

  const scaleX = project.x(1) - project.x(0);
  const scaleY = project.y(1) - project.y(0);

  const responder = useMemo(
    () =>
      PanResponder.create({
      onStartShouldSetPanResponder: () => !target,
      onMoveShouldSetPanResponder: () => !target,
      onPanResponderGrant: () => {
        setLifted(true);
        onSelect(objectId);
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_, gesture) => {
        setLifted(false);
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, speed: 20, bounciness: 0 }).start();
        onDrop(objectId, home.x + gesture.dx / scaleX, home.z + gesture.dy / scaleY);
      },
      onPanResponderTerminate: () => {
        setLifted(false);
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      },
      }),
    [home.x, home.z, objectId, onDrop, onSelect, pan, scaleX, scaleY, target],
  );

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        styles.item,
        {
          zIndex: lifted ? 30 : 5,
          elevation: lifted ? 12 : 2,
          transform: [
            { translateX: Animated.add(rest.x, pan.x) },
            { translateY: Animated.add(rest.y, pan.y) },
            { scale: lifted ? 1.15 : 1 },
          ],
        },
      ]}
    >
      <Image source={asset} resizeMode="contain" style={styles.itemImage} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  trayFrame: {
    position: 'absolute',
    borderRadius: Radius.lg,
    ...Shadows.card,
  },
  trayInsert: { position: 'absolute', borderRadius: Radius.md },
  slot: {
    position: 'absolute',
    borderRadius: Radius.md,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slotGhost: { opacity: 0.22 },
  item: {
    position: 'absolute',
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    left: -ITEM_SIZE / 2,
    top: -ITEM_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemImage: { width: ITEM_SIZE, height: ITEM_SIZE },
});
