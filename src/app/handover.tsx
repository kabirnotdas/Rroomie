import { useRouter } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { homeType } from '../home/homeType';
import { House } from '../home/House';
import { useProfiles } from '../state/ProfilesContext';
import { colors } from '../theme/colors';

export default function HandoverScreen() {
  const router = useRouter();
  const { profiles } = useProfiles();
  const { height } = useWindowDimensions();
  const type = homeType(profiles.you);
  return (
    <Page
      picture={
        <View style={{ height: Math.min(330, height * 0.42) }}>
          <House profile={profiles.you} />
        </View>
      }
      title={type.name}
      intro={`${type.line} Now hand this device to a friend to build theirs.`}
      footer={<Button label="I’m the friend, start" onPress={() => router.push('/quiz/friend/1')} />}
    >
      <Text style={styles.note}>
        The result shows some of each person’s answers. They stay on this device, and closing Roomie
        clears them.
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: 14, fontSize: 15, lineHeight: 21, color: colors.textMuted },
});
