import { StyleSheet, Text, View } from 'react-native';

import type { Details, Gender } from '../backend/api';
import { colors } from '../theme/colors';
import { Chip } from './Choices';
import { Field } from './Field';

export const emptyDetails: Details = {
  name: '',
  occupation: '',
  bio: '',
  interests: [],
  hometown: '',
  gender: null,
  open_to: ['woman', 'man', 'nonBinary', 'unstated'],
};

// The database keeps the same list, in private.choices.
const interests = [
  'Cooking', 'Music', 'Movies and shows', 'Fitness', 'Cricket', 'Football', 'Badminton', 'Running', 'Trekking', 'Travel',
  'Gaming', 'Reading', 'Art and design', 'Photography', 'Dance', 'Startups', 'Volunteering', 'Animals', 'Eating out', 'Board games',
];
const maxInterests = 8;

const genders: { id: Gender; one: string; many: string }[] = [
  { id: 'woman', one: 'Woman', many: 'Women' },
  { id: 'man', one: 'Man', many: 'Men' },
  { id: 'nonBinary', one: 'Non-binary', many: 'Non-binary people' },
];

export function detailsProblem({ name, occupation, open_to }: Details): string {
  if (name.trim().length < 2) return 'Add your first name.';
  if (occupation.trim().length < 2) return 'Add what you do for work.';
  if (open_to.length === 0) return 'Choose who you’re comfortable living with.';
  return '';
}

type DetailsFormProps = { value: Details; onChange: (value: Details) => void };

export function MoreFields({ value, onChange }: DetailsFormProps) {
  const change = (part: Partial<Details>) => onChange({ ...value, ...part });
  return (
    <>
      <Field
        label="About you"
        hint="Everyone who sees your profile can read this. Leave out your phone number and address."
        placeholder="What’s a normal weekend like for you?"
        value={value.bio}
        onChangeText={(bio) => change({ bio })}
        maxLength={500}
        multiline
      />
      <Text style={styles.label}>What do you enjoy?</Text>
      <Text style={styles.hint}>Pick up to {maxInterests}.</Text>
      <View style={styles.chips}>
        {interests.map((interest) => {
          const chosen = value.interests.includes(interest);
          const others = value.interests.filter((item) => item !== interest);
          return (
            <Chip
              key={interest}
              label={interest}
              selected={chosen}
              onPress={() => {
                if (chosen) change({ interests: others });
                else if (others.length < maxInterests) change({ interests: [...others, interest] });
              }}
            />
          );
        })}
      </View>
      <Field label="Where did you grow up?" value={value.hometown} onChangeText={(hometown) => change({ hometown })} maxLength={40} />
    </>
  );
}

export function GenderFields({ value, onChange }: DetailsFormProps) {
  const change = (part: Partial<Details>) => onChange({ ...value, ...part });
  // "Anyone" also includes people who chose not to give their gender.
  const anyone = value.open_to.includes('unstated');
  return (
    <>
      <Text style={styles.label}>Your gender (optional)</Text>
      <Text style={styles.hint}>Not shown on your profile. If you add it, people looking only for that gender can find you.</Text>
      <View style={styles.chips}>
        {genders.map(({ id, one }) => (
          <Chip key={id} label={one} selected={value.gender === id} onPress={() => change({ gender: value.gender === id ? null : id })} />
        ))}
      </View>
      <Text style={styles.label}>Who are you comfortable living with?</Text>
      <Text style={styles.hint}>This works both ways. If you choose specific genders, you won’t see people who haven’t given theirs.</Text>
      <View style={styles.chips}>
        <Chip label="Anyone" selected={anyone} onPress={() => change({ open_to: anyone ? [] : emptyDetails.open_to })} />
        {genders.map(({ id, many }) => {
          const chosen = !anyone && value.open_to.includes(id);
          const others = anyone ? [] : value.open_to.filter((g) => g !== id);
          return <Chip key={id} label={many} selected={chosen} onPress={() => change({ open_to: chosen ? others : [...others, id] })} />;
        })}
      </View>
    </>
  );
}

// Everything on one page, for changing it later. Sign-up asks one thing at a time.
export function DetailsForm({ value, onChange }: DetailsFormProps) {
  const change = (part: Partial<Details>) => onChange({ ...value, ...part });
  return (
    <>
      <Field label="First name" value={value.name} onChangeText={(name) => change({ name })} maxLength={40} autoComplete="given-name" />
      <Field label="What do you do?" placeholder="Software engineer, nurse, designer…" value={value.occupation} onChangeText={(occupation) => change({ occupation })} maxLength={60} />
      <MoreFields value={value} onChange={onChange} />
      <GenderFields value={value} onChange={onChange} />
    </>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: 22, fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
  hint: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
});
