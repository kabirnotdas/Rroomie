import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { anyArea } from '../matching/areas.ts';
import type { Group } from '../matching/areas.ts';
import type { PickQuestion, Question } from '../matching/questionnaire.ts';
import { colors, tileColors } from '../theme/colors';
import { display } from '../theme/fonts';

type TilesProps = { question: Question; answer: number | undefined; onAnswer: (answer: number) => void };

// Big coloured tiles, side by side.
export function Tiles({ question, answer, onAnswer }: TilesProps) {
  return (
    <View style={styles.tiles} accessibilityRole="radiogroup" accessibilityLabel={question.prompt}>
      {question.options.map((option, index) => {
        const selected = answer === index;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            onPress={() => onAnswer(index)}
            style={({ pressed }) => [
              styles.tile,
              { backgroundColor: selected ? colors.primary : tileColors[index] },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.tileText, selected && styles.onPrimary]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type ChipProps = { label: string; selected: boolean; role?: 'checkbox' | 'radio'; onPress: () => void };

export function Chip({ label, selected, role = 'checkbox', onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, selected && styles.onPrimary]}>{label}</Text>
    </Pressable>
  );
}

type PicksProps = { question: PickQuestion; picked: string[]; onPick: (picked: string[]) => void };

// Loose chips, or neighbourhood cards that open to show the areas inside.
export function Picks({ question, picked, onPick }: PicksProps) {
  const [open, setOpen] = useState<string | undefined>(
    () => question.groups.find((group) => group.options.some((o) => picked.includes(o)))?.title,
  );
  const toggle = (option: string) => {
    if (picked.includes(option)) onPick(picked.filter((item) => item !== option));
    else if (option === anyArea) onPick([anyArea]);
    else onPick([...picked.filter((item) => item !== anyArea), option]);
  };
  const chips = (group: Group) => (
    <View style={styles.chips}>
      {group.options.map((option) => (
        <Chip key={option} label={option} selected={picked.includes(option)} onPress={() => toggle(option)} />
      ))}
    </View>
  );

  return (
    <View style={styles.cards}>
      {question.groups.map((group, index) => {
        if (!group.title) return <View key="loose">{chips(group)}</View>;
        const isOpen = open === group.title;
        const count = group.options.filter((option) => picked.includes(option)).length;
        return (
          <View key={group.title} style={[styles.card, { backgroundColor: tileColors[index % 4] }]}>
            <Pressable
              accessibilityRole="button"
              aria-expanded={isOpen}
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpen(isOpen ? undefined : group.title)}
              style={styles.cardTop}
            >
              <View style={styles.cardWords}>
                <Text style={styles.cardTitle}>{group.title}</Text>
                <Text style={styles.cardNote}>{group.note}</Text>
              </View>
              <Text style={[styles.badge, count > 0 && styles.badgeOn]}>
                {count > 0 ? `${count} picked` : isOpen ? 'Close' : 'Open'}
              </Text>
            </Pressable>
            {isOpen ? <View style={styles.cardBody}>{chips(group)}</View> : null}
          </View>
        );
      })}
    </View>
  );
}

type DealBreakerProps = { label: string; on: boolean; onChange: (on: boolean) => void };

export function DealBreaker({ label, on, onChange }: DealBreakerProps) {
  return (
    <Pressable
      role="switch"
      aria-checked={on}
      accessibilityState={{ checked: on }}
      onPress={() => onChange(!on)}
      style={[styles.dealBreaker, on && styles.dealBreakerOn]}
    >
      <View style={[styles.box, on && styles.boxOn]}>
        <Text style={styles.tick}>{on ? '✓' : ''}</Text>
      </View>
      <Text style={styles.dealBreakerText}>{label}</Text>
    </Pressable>
  );
}

// A limit set at the far end of the scale can't rule anyone out.
export function canBeDealBreaker(question: Question, answer: number | undefined) {
  return Boolean(
    question.dealBreaker && answer !== undefined && answer < question.options.length - 1,
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexGrow: 1,
    flexBasis: 92,
    minHeight: 112,
    borderRadius: 22,
    paddingHorizontal: 5,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontFamily: display,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    textAlign: 'center',
    color: colors.text,
  },
  pressed: { transform: [{ scale: 0.96 }] },
  onPrimary: { color: colors.onPrimary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: colors.lilac,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 16, lineHeight: 22, color: colors.text },
  cards: { gap: 10 },
  card: { borderRadius: 20, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  cardWords: { flex: 1 },
  cardTitle: { fontFamily: display, fontSize: 19, lineHeight: 25, fontWeight: '700', color: colors.text },
  cardNote: { fontSize: 14, lineHeight: 20, color: colors.text },
  badge: { fontSize: 14, fontWeight: '600', color: colors.text },
  badgeOn: {
    color: colors.onPrimary,
    backgroundColor: colors.primary,
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cardBody: { paddingHorizontal: 16, paddingBottom: 16 },
  dealBreaker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    marginTop: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.lilac,
  },
  dealBreakerOn: { borderColor: colors.coral, backgroundColor: '#FFECE6' },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.coral, borderColor: colors.coral },
  tick: { fontSize: 16, lineHeight: 20, fontWeight: '800', color: colors.text },
  dealBreakerText: { flex: 1, fontSize: 16, lineHeight: 22, color: colors.text },
});
