import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authService } from '../services/authService';
import type { ActivityItem, AuthUser, NormalizedApiError } from '../types/cloudx';
import { AuthContext } from './contexts';

const SESSION_HINT_KEY = 'cloudx_has_session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const refreshActivities = useCallback(async () => {
    try {
      const items = await authService.getActivity(10);
      setActivities(items);
    } catch {
      setActivities([]);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.localStorage.getItem(SESSION_HINT_KEY) !== '1') return;

    void (async () => {
      try {
        const payload = await authService.refresh();
        setUser(payload.user);
        await refreshActivities();
      } catch {
        window.localStorage.removeItem(SESSION_HINT_KEY);
      }
    })();
  }, [refreshActivities]);

  const signIn = useCallback(
    async (input: { email: string; password: string }) => {
      setIsSubmitting(true);
      setError(null);
      try {
        const payload = await authService.login(input);
        setUser(payload.user);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(SESSION_HINT_KEY, '1');
        }
        await refreshActivities();
        return true;
      } catch (err) {
        const apiErr = err as NormalizedApiError;
        setError(apiErr.message || 'Sign in failed');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refreshActivities]
  );

  const signUp = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      setIsSubmitting(true);
      setError(null);
      try {
        const payload = await authService.register(input);
        setUser(payload.user);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(SESSION_HINT_KEY, '1');
        }
        await refreshActivities();
        return true;
      } catch (err) {
        const apiErr = err as NormalizedApiError;
        setError(apiErr.message || 'Registration failed');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refreshActivities]
  );

  const signOut = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await authService.logout();
      setUser(null);
      setActivities([]);
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(SESSION_HINT_KEY);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      activities,
      isSubmitting,
      error,
      clearError,
      signIn,
      signUp,
      signOut,
    }),
    [user, activities, isSubmitting, error, clearError, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
