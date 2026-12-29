import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

import type { Profile, RoomId } from '../matching/questionnaire.ts';
import { colors } from '../theme/colors';
import { HouseArt } from './HouseArt';
import { useReduceMotion } from './useReduceMotion';

type Box = [x: number, y: number, width: number, height: number];
const wholeHouse: Box = [-34, -98, 468, 566];
const roomBoxes: Record<RoomId, Box> = {
  bedroom: [0, 0, 200, 150],
  study: [200, 0, 200, 150],
  living: [0, 150, 200, 150],
  kitchen: [200, 150, 200, 150],
  hall: [0, 300, 200, 150],
  veranda: [200, 300, 200, 150],
};

// Shows the whole house, or moves the camera into one room.
// It is a picture of answers already given in text, so screen readers skip it.
export function House({ profile, room }: { profile: Profile; room?: RoomId }) {
  const target = room ? roomBoxes[room] : wholeHouse;
  const [box, setBox] = useState(target);
  const current = useRef(box);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    const from = current.current;
    const move = (next: Box) => {
      current.current = next;
      setBox(next);
    };
    if (from === target) return;
    if (reduceMotion) return move(target);
    let frame = 0;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 650);
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      move(t === 1 ? target : (from.map((value, i) => value + (target[i] - value) * eased) as Box));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduceMotion]);

  return (
    <View
      style={styles.fill}
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" viewBox={box.join(' ')}>
        <HouseArt profile={profile} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, width: '100%', overflow: 'hidden', backgroundColor: colors.night } });
