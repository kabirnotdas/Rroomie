import { useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

type SliderProps = {
  label: string;
  options: string[];
  value: number | undefined;
  onChange: (value: number) => void;
};

const knob = 44;

// Drag, tap or use the arrow keys to move between a few fixed stops.
export function Slider({ label, options, value, onChange }: SliderProps) {
  const [width, setWidth] = useState(0);
  const last = options.length - 1;
  const position = value ?? last / 2;

  // The drag handlers are made once, so they read the newest props from here.
  const latest = useRef({ width, last, value, onChange });
  latest.current = { width, last, value, onChange };
  const startX = useRef(0);
  const [drag] = useState(() => {
    const moveTo = (x: number) => {
      const now = latest.current;
      const share = (x - knob / 2) / Math.max(1, now.width - knob);
      const next = Math.round(Math.min(1, Math.max(0, share)) * now.last);
      if (next !== now.value) now.onChange(next);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        startX.current = event.nativeEvent.locationX;
        moveTo(startX.current);
      },
      onPanResponderMove: (_, gesture) => moveTo(startX.current + gesture.dx),
    });
  });

  const step = (by: number) =>
    onChange(value === undefined ? Math.round(last / 2) : Math.min(last, Math.max(0, value + by)));
  const webOnly =
    Platform.OS === 'web'
      ? {
          tabIndex: 0 as const,
          onKeyDown: (event: { key?: string; preventDefault: () => void }) => {
            const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key ?? ''];
            if (by === undefined) return;
            event.preventDefault();
            step(by);
          },
        }
      : {};
  const left = (index: number) => knob / 2 + (index / last) * Math.max(0, width - knob);

  return (
    <View>
      <Text style={[styles.value, value === undefined && styles.unset]} aria-hidden>
        {value === undefined ? 'Slide to choose' : options[value]}
      </Text>
      <View
        {...drag.panHandlers}
        {...webOnly}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        role="slider"
        accessibilityLabel={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={value}
        aria-valuetext={value === undefined ? 'Not chosen yet' : options[value]}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={[styles.touch, Platform.OS === 'web' && ({ touchAction: 'none', cursor: 'pointer' } as object)]}
      >
        <View style={styles.track} pointerEvents="none" />
        {value === undefined ? null : (
          <View style={[styles.track, styles.filled, { width: left(value) }]} pointerEvents="none" />
        )}
        {options.map((option, index) => (
          <View key={option} style={[styles.stop, { left: left(index) - 4 }]} pointerEvents="none" />
        ))}
        <View
          pointerEvents="none"
          style={[styles.knob, value === undefined && styles.knobUnset, { left: left(position) - knob / 2 }]}
        />
      </View>
      <View style={styles.ends} aria-hidden>
        <Text style={styles.end}>{options[0]}</Text>
        <Text style={[styles.end, styles.endRight]}>{options[last]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  value: {
    fontFamily: display,
    fontSize: 22,
    lineHeight: 32,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.primary,
  },
  unset: { color: colors.textMuted, fontWeight: '500' },
  touch: { height: 64, marginTop: 6, justifyContent: 'center', borderRadius: 16 },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.outline,
  },
  filled: { right: undefined, backgroundColor: colors.primary },
  stop: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: colors.outline },
  knob: {
    position: 'absolute',
    width: knob,
    height: knob,
    borderRadius: knob / 2,
    backgroundColor: colors.card,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  knobUnset: { backgroundColor: colors.card, borderColor: colors.outline },
  ends: { flexDirection: 'row', justifyContent: 'space-between', gap: 24, marginTop: 8 },
  end: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  endRight: { textAlign: 'right' },
});
