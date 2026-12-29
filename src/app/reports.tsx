import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { decideReport, getSuspended, messageOf, nextReport, restorePerson } from '../backend/api';
import type { Report } from '../backend/api';
import { Button } from '../components/Button';
import { Problem } from '../components/Field';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { Row, Rows } from '../components/Rows';
import { reasonNames } from '../components/Safety';
import { PhotoViewer } from '../photos/PhotoViewer';
import { colors } from '../theme/colors';

export default function ReportsScreen() {
  return <MembersOnly>{() => <Reports />}</MembersOnly>;
}

// For the Roomie team only. The database refuses everyone else.
function Reports() {
  const [report, setReport] = useState<Report | null>(null);
  const [suspended, setSuspended] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [next, people] = await Promise.all([nextReport(), getSuspended()]);
      setReport(next);
      setSuspended(people);
    } catch (error) {
      setProblem(messageOf(error));
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (action: () => Promise<void>) => {
    setLoading(true);
    setProblem('');
    try {
      await action();
    } catch (error) {
      setProblem(messageOf(error));
    }
    await load();
  };

  if (!report) {
    return (
      <Page title={loading ? 'Loading…' : 'No open reports'}>
        <Problem>{problem}</Problem>
        {suspended.length > 0 ? (
          <Rows title="Suspended people. Tap to let someone back in">
            {suspended.map(({ id, name }) => (
              <Row key={id} label={name} note="Restore account" onPress={() => act(() => restorePerson(id))} />
            ))}
          </Rows>
        ) : null}
      </Page>
    );
  }
  return (
    <Page
      title={`${report.name}: ${reasonNames[report.reason].toLowerCase()}`}
      intro={`Reported by ${report.by}. ${report.total > 1 ? `${report.total} different people have reported ${report.name}.` : 'This is the first person to report them.'}`}
      footer={
        <>
          <Problem>{problem}</Problem>
          {report.person ? (
            <Button label={`Suspend ${report.name}`} onPress={() => act(() => decideReport(report.id, true))} disabled={loading} />
          ) : null}
          <Button label="Close, no action" variant="secondary" onPress={() => act(() => decideReport(report.id, false))} disabled={loading} />
        </>
      }
    >
      {report.details ? <Text style={styles.quote}>“{report.details}”</Text> : null}
      {report.person ? (
        <>
          <View style={styles.photos}>
            <PhotoViewer files={report.photos} name={report.name} height={320} />
          </View>
          <Text style={styles.text}>{[report.occupation, report.bio].filter(Boolean).join('. ')}</Text>
        </>
      ) : (
        <Text style={styles.text}>This person has deleted their account.</Text>
      )}
      <Text style={styles.heading} accessibilityRole="header">
        Their last messages to each other
      </Text>
      {report.messages.length === 0 ? <Text style={styles.text}>They haven’t chatted.</Text> : null}
      {report.messages.map(({ mine, body }, index) => (
        <Text key={index} style={styles.text}>
          <Text style={styles.who}>{mine ? report.name : report.by}: </Text>
          {body}
        </Text>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  quote: { marginTop: 18, fontSize: 19, lineHeight: 28, fontWeight: '500', color: colors.text },
  photos: { marginTop: 18, borderRadius: 12, overflow: 'hidden' },
  heading: { marginTop: 26, fontSize: 18, lineHeight: 25, fontWeight: '700', color: colors.text },
  text: { marginTop: 8, fontSize: 16, lineHeight: 24, color: colors.text },
  who: { fontWeight: '700' },
});
