import { createContext } from 'react';
import type { ActivityItem, AuthUser } from '../types/cloudx';

export type ThemeMode = 'dark' | 'light';

export interface ThemeContextValue {
  mode: ThemeMode;
  toggleTheme: () => void;
  setTheme: (next: ThemeMode) => void;
}

export interface AuthContextValue {
  user: AuthUser | null;
  activities: ActivityItem[];
  isSubmitting: boolean;
  error: string | null;
  clearError: () => void;
  signIn: (input: { email: string; password: string }) => Promise<boolean>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<boolean>;
  signOut: () => Promise<void>;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);
export const AuthContext = createContext<AuthContextValue | null>(null);
