import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { block, messageOf, report } from '../backend/api';
import type { ReportReason } from '../backend/api';
import { colors } from '../theme/colors';
import { Button } from './Button';
import { Chip } from './Choices';
import { Field, Problem } from './Field';

export const reasonNames: Record<ReportReason, string> = {
  fake: 'Fake profile or photos',
  scam: 'Asking for money',
  harassment: 'Harassment',
  unsafe: 'I feel unsafe',
  other: 'Something else',
};
const reasons = Object.entries(reasonNames) as [ReportReason, string][];

type SafetyProps = { id: string; name: string; onGone: () => void };

// Block, or report and block. Free for everyone, always.
export function Safety({ id, name, onGone }: SafetyProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const finish = async () => {
    setBusy(true);
    setProblem('');
    try {
      if (reason) await report(id, reason, details);
      await block(id);
      onGone();
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  };

  return (
    <View style={styles.box}>
      <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={styles.toggle}>
        <Text style={styles.link}>{open ? 'Cancel' : `Block or report ${name}`}</Text>
      </Pressable>
      {open ? (
        <View style={styles.panel}>
          <Text style={styles.text}>
            Blocking ends any chat and hides you from each other. {name} isn’t told. If you also choose a reason, the Roomie team looks at their profile and your chat, and can suspend them.
          </Text>
          <View style={styles.chips}>
            {reasons.map(([key, label]) => (
              <Chip key={key} label={label} selected={reason === key} onPress={() => setReason(reason === key ? null : key)} />
            ))}
          </View>
          {reason ? (
            <Field label="What happened? (optional)" value={details} onChangeText={setDetails} maxLength={1000} multiline />
          ) : null}
          <Problem>{problem}</Problem>
          <Button label={reason ? 'Report and block' : 'Block'} onPress={finish} disabled={busy} />
          <Text style={styles.text}>In danger right now? Call 112.</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 8 },
  toggle: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  link: { fontSize: 15, fontWeight: '600', color: colors.textMuted, textDecorationLine: 'underline' },
  panel: { gap: 14, borderRadius: 20, padding: 16, backgroundColor: colors.dangerSoft },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
