import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { anyArea } from '../matching/areas.ts';
import type { PickQuestion, Question } from '../matching/questionnaire.ts';
import { colors } from '../theme/colors';

type OptionProps = {
  label: string;
  selected: boolean;
  role: 'radio' | 'checkbox';
  compact?: boolean; // small side-by-side options for long lists
  onPress: () => void;
};

function Option({ label, selected, role, compact, onPress }: OptionProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={onPress}
      style={[styles.option, compact && styles.compact, selected && styles.optionSelected]}
    >
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label}</Text>
    </Pressable>
  );
}

type SingleChoiceProps = {
  question: Question;
  answer: number | undefined;
  firstOption: number; // options before this one are hidden
  isDealBreaker: boolean;
  onAnswer: (answer: number) => void;
  onDealBreaker: (on: boolean) => void;
};

export function SingleChoice(props: SingleChoiceProps) {
  const { question, answer, firstOption, isDealBreaker, onAnswer, onDealBreaker } = props;
  const compact = question.options.length > 6;
  return (
    <View style={styles.field}>
      <View
        style={compact ? styles.wrap : styles.list}
        accessibilityRole="radiogroup"
        accessibilityLabel={question.prompt}
      >
        {question.options.map((option, index) =>
          index < firstOption ? null : (
            <Option
              key={option}
              label={option}
              role="radio"
              compact={compact}
              selected={answer === index}
              onPress={() => onAnswer(index)}
            />
          ),
        )}
      </View>
      {canBeDealBreaker(question, answer) ? (
        <View style={styles.dealBreaker}>
          <Text style={styles.dealBreakerText}>{question.dealBreaker!.label}</Text>
          <Switch
            accessibilityLabel={question.dealBreaker!.label}
            value={isDealBreaker}
            onValueChange={onDealBreaker}
            trackColor={{ true: colors.primary, false: colors.lilac }}
            thumbColor={colors.onPrimary}
          />
        </View>
      ) : null}
    </View>
  );
}

// A limit set at the far end of the scale can't rule anyone out.
export function canBeDealBreaker(question: Question, answer: number | undefined) {
  return Boolean(
    question.dealBreaker && answer !== undefined && answer < question.options.length - 1,
  );
}

type MultiChoiceProps = {
  question: PickQuestion;
  picked: string[];
  onPick: (picked: string[]) => void;
};

export function MultiChoice({ question, picked, onPick }: MultiChoiceProps) {
  const toggle = (option: string) => {
    if (picked.includes(option)) onPick(picked.filter((item) => item !== option));
    else if (option === anyArea) onPick([anyArea]);
    else onPick([...picked.filter((item) => item !== anyArea), option]);
  };
  return (
    <View style={styles.field}>
      {question.groups.map((group) => (
        <View key={group.options[0]} style={styles.group}>
          {group.title ? (
            <Text style={styles.groupTitle} accessibilityRole="header">
              {group.title}
            </Text>
          ) : null}
          {group.note ? <Text style={styles.groupNote}>{group.note}</Text> : null}
          <View style={styles.wrap}>
            {group.options.map((option) => (
              <Option
                key={option}
                label={option}
                role="checkbox"
                compact
                selected={picked.includes(option)}
                onPress={() => toggle(option)}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: 24 },
  list: { gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: {
    minHeight: 58,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.lilac,
    backgroundColor: colors.card,
  },
  compact: { minHeight: 46, paddingHorizontal: 15, paddingVertical: 9, borderRadius: 12 },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  optionText: { fontSize: 17, lineHeight: 23, color: colors.text },
  optionTextSelected: { color: colors.onPrimary },
  group: { marginBottom: 28 },
  groupTitle: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.text },
  groupNote: { fontSize: 15, lineHeight: 21, color: colors.textMuted, marginBottom: 12 },
  dealBreaker: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, minHeight: 48 },
  dealBreakerText: { flex: 1, fontSize: 16, lineHeight: 22, color: colors.text },
});
