import { useCallback, useEffect, useState } from 'react';

import type { ProfileDraft, UserProfile } from '@/domain/entities/profile';
import { useAppData } from '@/presentation/providers/AppDataProvider';

export interface ProfileViewModel {
  profile: UserProfile | null;
  loading: boolean;
  createProfile: (draft: ProfileDraft) => Promise<UserProfile>;
  updateProfile: (draft: ProfileDraft) => Promise<UserProfile>;
}

export function useProfile(): ProfileViewModel {
  const { profiles, revision } = useAppData();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    profiles
      .getActive()
      .then((result) => {
        if (cancelled) return;
        setProfile(result);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [profiles, revision]);

  const createProfile = useCallback(
    (draft: ProfileDraft) => profiles.create(draft),
    [profiles]
  );

  const updateProfile = useCallback(
    (draft: ProfileDraft) => {
      if (!profile) throw new Error('No hay un perfil activo que actualizar');
      return profiles.update(profile.profileId, draft);
    },
    [profiles, profile]
  );

  return { profile, loading, createProfile, updateProfile };
}
