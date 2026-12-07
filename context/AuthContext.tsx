'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi, type ApiUser } from '@/lib/api-client';
import type { ProfileData } from '@/component/dashboard/profile/types';

export type AccountRole = 'renter' | 'owner';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** Where the user starts: owners have the owner role on top of renter. */
  role: AccountRole;
  isEmailVerified: boolean;
  avatar?: string;
  /** Saved owner profile details (empty for users who haven't set any up) */
  profile: Partial<ProfileData>;
  /** Owner setup finished on the server, which unlocks listing */
  profileCompleted: boolean;
}

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  /** True once all 7 required profile fields are saved (phone, location, photo, NIN, payout, name, email) */
  profileComplete: boolean;
  /** Store the user returned by login / register / verify-email. */
  setSessionUser: (user: ApiUser) => void;
  /** Re-read the session from the server (e.g. after a role change). */
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  /** Call this from the profile page once the owner finishes all required steps */
  markProfileComplete: () => void;
}

// Fallback for profiles completed in the browser before a save-profile API exists.
// Keyed per user so accounts sharing a browser don't inherit each other's status.
const profileCompleteKey = (userId: string) => `rendoz_profile_complete:${userId}`;
const lastActivityKey = (userId: string) => `rendoz_last_activity:${userId}`;
const logoutSignalKey = 'rendoz:logout-signal';
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const SESSION_REFRESH_INTERVAL_MS = 10 * 60 * 1000;

export function toUser(api: ApiUser): User {
  return {
    id: api.id,
    name: api.full_name,
    email: api.email,
    phone: api.phone,
    role: api.role.includes('owner') ? 'owner' : 'renter',
    isEmailVerified: api.is_email_verified,
    avatar: api.profile_photo ?? undefined,
    profile: (api.profile ?? {}) as Partial<ProfileData>,
    profileCompleted: api.profile_completed === true,
  };
}

function isProfileComplete(user: User): boolean {
  if (user.profileCompleted) return true;
  try {
    return localStorage.getItem(profileCompleteKey(user.id)) === 'true';
  } catch {
    return false;
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,            setUser]            = useState<User | null>(null);
  const [status,          setStatus]          = useState<AuthStatus>('idle');
  const [profileComplete, setProfileComplete] = useState(false);
  const logoutInProgress = useRef(false);

  const applyMe = useCallback((result: Awaited<ReturnType<typeof authApi.me>>) => {
    // Unverified users (403) finish sign-up on /signup before they count as signed in
    if (result.ok && result.data.user.is_email_verified) {
      const next = toUser(result.data.user);
      setUser(next);
      setProfileComplete(isProfileComplete(next));
      setStatus('authenticated');
    } else {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const refreshUser = useCallback(async () => {
    applyMe(await authApi.me());
  }, [applyMe]);

  useEffect(() => {
    let cancelled = false;
    authApi.me().then((result) => {
      if (!cancelled) applyMe(result);
    });
    return () => {
      cancelled = true;
    };
  }, [applyMe]);

  const setSessionUser = useCallback((apiUser: ApiUser) => {
    const next = toUser(apiUser);
    setUser(next);
    setProfileComplete(isProfileComplete(next));
    setStatus(apiUser.is_email_verified ? 'authenticated' : 'unauthenticated');
    if (apiUser.is_email_verified) {
      try { localStorage.setItem(lastActivityKey(next.id), String(Date.now())); } catch { /* storage unavailable */ }
    }
  }, []);

  const logout = useCallback(async () => {
    if (logoutInProgress.current) return;
    logoutInProgress.current = true;
    const userId = user?.id;
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setStatus('unauthenticated');
      setProfileComplete(false);
      logoutInProgress.current = false;
      try {
        if (userId) localStorage.removeItem(lastActivityKey(userId));
        localStorage.setItem(logoutSignalKey, String(Date.now()));
      } catch { /* storage unavailable */ }
    }
  }, [user?.id]);

  // Keep the rotating server refresh token alive only while the user is active.
  // The 30-minute server expiry also ends sessions when a tab or browser is closed.
  useEffect(() => {
    if (status !== 'authenticated' || !user) return;

    const activityKey = lastActivityKey(user.id);
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let refreshBusy = false;
    let fallbackLastActivity = Date.now();
    let lastActivityWrite = 0;
    const refreshLockKey = 'rendoz:refresh-lock';
    const refreshLockOwner = `${Date.now()}-${Math.random()}`;

    const readLastActivity = () => {
      try {
        const value = localStorage.getItem(activityKey);
        if (value === null) return null;
        const saved = Number(value);
        return Number.isFinite(saved) && saved > 0 ? saved : fallbackLastActivity;
      } catch { return fallbackLastActivity; }
    };

    const scheduleExpiry = () => {
      if (timeoutId) clearTimeout(timeoutId);
      const last = readLastActivity();
      if (last === null) {
        fallbackLastActivity = Date.now();
        try { localStorage.setItem(activityKey, String(fallbackLastActivity)); } catch { /* storage unavailable */ }
        timeoutId = setTimeout(expireIfIdle, SESSION_IDLE_TIMEOUT_MS);
        return;
      }
      const remaining = SESSION_IDLE_TIMEOUT_MS - (Date.now() - last);
      if (remaining <= 0) { void logout(); return; }
      timeoutId = setTimeout(expireIfIdle, remaining);
    };

    const expireIfIdle = () => {
      const last = readLastActivity();
      if (last === null) { scheduleExpiry(); return; }
      if (Date.now() - last >= SESSION_IDLE_TIMEOUT_MS) void logout();
      else scheduleExpiry();
    };

    const recordActivity = (event?: Event) => {
      if (event?.type === 'pointermove' && Date.now() - lastActivityWrite < 10_000) return;
      const last = readLastActivity();
      if (last !== null && Date.now() - last >= SESSION_IDLE_TIMEOUT_MS) { void logout(); return; }
      fallbackLastActivity = Date.now();
      lastActivityWrite = fallbackLastActivity;
      try { localStorage.setItem(activityKey, String(fallbackLastActivity)); } catch { /* storage unavailable */ }
      scheduleExpiry();
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === logoutSignalKey) {
        setUser(null);
        setStatus('unauthenticated');
        setProfileComplete(false);
      } else if (event.key === activityKey) scheduleExpiry();
    };

    scheduleExpiry();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart'];
    events.forEach((event) => window.addEventListener(event, recordActivity, { passive: true }));
    window.addEventListener('focus', recordActivity);
    window.addEventListener('storage', handleStorage);

    const refreshInterval = setInterval(async () => {
      const last = readLastActivity();
      if (last === null || Date.now() - last >= SESSION_IDLE_TIMEOUT_MS) { void logout(); return; }
      if (refreshBusy) return;
      refreshBusy = true;
      let ownsRefreshLock = false;
      try {
        const lockValue = `${refreshLockOwner}:${Date.now() + 30_000}`;
        const existingLock = localStorage.getItem(refreshLockKey);
        const lockExpiry = Number(existingLock?.slice(existingLock.lastIndexOf(':') + 1));
        if (!existingLock || !Number.isFinite(lockExpiry) || lockExpiry <= Date.now()) {
          localStorage.setItem(refreshLockKey, lockValue);
          ownsRefreshLock = localStorage.getItem(refreshLockKey) === lockValue;
        }
      } catch { ownsRefreshLock = true; }

      try {
        // Another open tab may be refreshing the shared cookie at the same time.
        if (!ownsRefreshLock) return;
        const refreshed = await authApi.refresh();
        if (!refreshed.ok && refreshed.status !== 0) void logout();
      } finally {
        if (ownsRefreshLock) {
          try {
            if (localStorage.getItem(refreshLockKey)?.startsWith(`${refreshLockOwner}:`)) localStorage.removeItem(refreshLockKey);
          } catch { /* storage unavailable */ }
        }
        refreshBusy = false;
      }
    }, SESSION_REFRESH_INTERVAL_MS);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      clearInterval(refreshInterval);
      events.forEach((event) => window.removeEventListener(event, recordActivity));
      window.removeEventListener('focus', recordActivity);
      window.removeEventListener('storage', handleStorage);
    };
  }, [status, user?.id, logout]);

  const markProfileComplete = useCallback(() => {
    setProfileComplete(true);
    if (!user) return;
    try {
      localStorage.setItem(profileCompleteKey(user.id), 'true');
    } catch {
      /* storage unavailable */
    }
  }, [user]);

  return (
    <AuthContext.Provider
      value={{ user, status, profileComplete, setSessionUser, refreshUser, logout, markProfileComplete }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
