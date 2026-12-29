import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

const parts = [
  {
    title: 'People who could match you see',
    text: 'Your photos, first name, age, job, anything you add about yourself, areas you both chose (or the areas you want, if you share none), languages you both speak, and how well you match. They also see your rent range, move-in time, length of stay, sleep times, work style, tidiness, cooking, parties, pets, and how social you are.',
  },
  {
    title: 'Topics, not answers',
    text: 'For everything else, such as food, smoking, alcohol and guests, they only see whether you’re alike or different on that topic. If they set a deal-breaker you don’t meet, you simply won’t see each other.',
  },
  {
    title: 'Nobody else sees',
    text: 'Your email, birthday, who you’re open to living with, your other areas if you share one, or who you liked and passed.',
  },
  {
    title: 'What people can guess',
    text: 'Gender isn’t on your profile. But if you add it, someone who searches for one gender only can work it out when you appear. People can also guess an answer when Roomie says you’re alike on a topic. Leave out anything you’d rather not hint at, where the question is optional.',
  },
  {
    title: 'Your photos and selfie',
    text: 'Your photos are private files. Only people who could match you, your matches and the Roomie team can open them, but anyone who sees a photo could take a screenshot. The selfie check is optional. A person on the Roomie team compares your selfie with your photos, then deletes the selfie. No face-recognition software is used.',
  },
  {
    title: 'Your location',
    text: 'Sharing it is optional, and Roomie only reads it when you tap the button. Your browser moves it to the nearest point of a 2 km grid before sending it, so we never receive your exact spot. Others see a rounded distance, and only if they share theirs. Someone determined could still work out your rough neighbourhood.',
  },
  {
    title: 'What Roomie keeps',
    text: 'Your account, photos, answers, likes and messages, so the app can work. The person who runs Roomie can look at them to handle reports and fix problems. If someone reports you, that includes your chat with them. Roomie doesn’t sell your data, show ads or follow where you go.',
  },
  {
    title: 'You’re in control',
    text: 'Pause your profile, change any answer, turn off your location or emails, or delete your account in My profile. Deleting removes your profile, photos, likes and messages. Reports that others made stay, with your name, so we can keep people safe.',
  },
  {
    title: 'We don’t check identities',
    text: '“Photos checked” means a live selfie looked like the same person as the photos. It doesn’t prove their name, age, job or that they’re safe. Meet in public first, visit the flat yourself, and never pay a deposit before you’ve checked it.',
  },
];

export default function PrivacyScreen() {
  const router = useRouter();
  return (
    <Page title="Your privacy on Roomie" footer={<Button label="Got it" onPress={() => router.back()} />}>
      {parts.map(({ title, text }) => (
        <View key={title} style={styles.part}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.text}>{text}</Text>
        </View>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  part: { marginTop: 22 },
  title: { fontFamily: display, fontSize: 17, lineHeight: 24, fontWeight: '600', color: colors.text },
  text: { marginTop: 4, fontSize: 16, lineHeight: 24, color: colors.text },
});
