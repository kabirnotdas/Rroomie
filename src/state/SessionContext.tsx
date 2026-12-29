import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { getMyProfile, messageOf, supabase } from '../backend/api';
import type { MyProfile } from '../backend/api';
import { emptyProfile } from '../matching/questionnaire.ts';
import { useProfiles } from './ProfilesContext';

type Session = {
  status: 'loading' | 'signedOut' | 'needsProfile' | 'ready' | 'error';
  profile: MyProfile | null;
  error: string;
  refresh: () => Promise<MyProfile | null>;
};
const SessionContext = createContext<Session | null>(null);

// Knows who is logged in, and loads their saved profile and home.
export function SessionProvider({ children }: { children: ReactNode }) {
  const { setProfile: setHome } = useProfiles();
  const [status, setStatus] = useState<Session['status']>(supabase ? 'loading' : 'signedOut');
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const { data } = await supabase!.auth.getSession();
      const mine = data.session ? await getMyProfile() : null;
      setProfile(mine);
      if (mine) setHome('you', mine.home);
      setStatus(!data.session ? 'signedOut' : mine ? 'ready' : 'needsProfile');
      return mine;
    } catch (problem) {
      setError(messageOf(problem));
      setStatus('error');
      return null;
    }
  }, [setHome]);

  useEffect(() => {
    if (!supabase) return;
    refresh();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      // Covers logging out in another tab, or a login that has expired.
      if (event === 'SIGNED_OUT') {
        setProfile(null);
        // Someone else may use this device next.
        setHome('you', emptyProfile);
        setStatus('signedOut');
      }
    });
    return () => data.subscription.unsubscribe();
  }, [refresh, setHome]);

  return (
    <SessionContext.Provider value={{ status, profile, error, refresh }}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
