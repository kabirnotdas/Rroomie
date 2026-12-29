import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { emptyProfile } from '../matching/questionnaire.ts';
import type { Profile } from '../matching/questionnaire.ts';

// 'you' and 'friend' are the two people comparing answers on one device.
// Answers live in memory only: closing the app clears them.
export type Person = 'you' | 'friend';

export type Profiles = Record<Person, Profile>;

type ProfilesValue = {
  profiles: Profiles;
  setProfile: (person: Person, profile: Profile) => void;
};

const ProfilesContext = createContext<ProfilesValue | null>(null);

type ProfilesProviderProps = {
  children: ReactNode;
  initial?: Profiles;
  onChange?: (profiles: Profiles) => void;
};

export function ProfilesProvider({ children, initial, onChange }: ProfilesProviderProps) {
  const [profiles, setProfiles] = useState<Profiles>(
    initial ?? { you: emptyProfile, friend: emptyProfile },
  );
  useEffect(() => onChange?.(profiles), [profiles, onChange]);
  const setProfile = useCallback(
    (person: Person, profile: Profile) => setProfiles((current) => ({ ...current, [person]: profile })),
    [],
  );

  return (
    <ProfilesContext.Provider value={{ profiles, setProfile }}>{children}</ProfilesContext.Provider>
  );
}

export function useProfiles() {
  const value = useContext(ProfilesContext);
  if (!value) throw new Error('useProfiles must be used inside ProfilesProvider');
  return value;
}
