import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { authService } from '../services/authService';
import type { AuthUser, NormalizedApiError } from '../types/cloudx';
import { AuthContext } from './contexts';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const signIn = useCallback(async (input: { email: string; password: string }) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const payload = await authService.login(input);
      setUser(payload.user);
      return true;
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr.message || 'Sign in failed');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const signUp = useCallback(async (input: { name: string; email: string; password: string }) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const payload = await authService.register(input);
      setUser(payload.user);
      return true;
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr.message || 'Registration failed');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await authService.logout();
      setUser(null);
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isSubmitting,
      error,
      clearError,
      signIn,
      signUp,
      signOut,
    }),
    [user, isSubmitting, error, clearError, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
