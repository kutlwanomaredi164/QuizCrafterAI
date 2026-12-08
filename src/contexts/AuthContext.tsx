import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleAuthProvider, microsoftAuthProvider } from '../lib/firebase.ts';

export interface DbUserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: 'student' | 'admin';
  xp: number;
  level: number;
  streakDays: number;
  dailyGoalQuestions: number;
  createdAt: string;
}

export interface UserSettingsData {
  preferredPersona: string;
  customPersonaPrompt: string | null;
  aiProvider: string;
  studyReminderEnabled: boolean;
  adaptiveDifficulty: boolean;
}

export interface SubscriptionData {
  plan: 'free' | 'scholar' | 'institution';
  status: string;
  monthlyCreditsUsed: number;
  monthlyCreditsLimit: number;
}

export interface BadgeData {
  id: number;
  badgeKey: string;
  title: string;
  description: string;
  earnedAt: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: DbUserProfile | null;
  settings: UserSettingsData | null;
  subscription: SubscriptionData | null;
  badges: BadgeData[];
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  getToken: () => Promise<string | null>;
  apiFetch: <T = any>(url: string, options?: RequestInit) => Promise<T>;
  refreshProfile: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithMicrosoft: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<DbUserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettingsData | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [badges, setBadges] = useState<BadgeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const tokenRef = useRef<string | null>(null);

  const getToken = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return null;
    const fresh = await current.getIdToken();
    tokenRef.current = fresh;
    return fresh;
  }, []);

  const apiFetch = useCallback(
    async <T = any>(url: string, options: RequestInit = {}): Promise<T> => {
      const token = await getToken();
      const headers = new Headers(options.headers || {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }

      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [getToken]
  );

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const data = await apiFetch<{
        user: DbUserProfile;
        settings: UserSettingsData | null;
        subscription: SubscriptionData | null;
        badges: BadgeData[];
      }>('/api/me');
      setProfile(data.user);
      setSettings(data.settings);
      setSubscription(data.subscription);
      setBadges(data.badges || []);
    } catch (err) {
      console.error('Failed to sync profile:', err);
    }
  }, [apiFetch]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await getToken();
        await refreshProfile();
      } else {
        tokenRef.current = null;
        setProfile(null);
        setSettings(null);
        setSubscription(null);
        setBadges([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [getToken, refreshProfile]);

  const formatAuthError = (err: any): string => {
    const code = err?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'This sign-in provider is not yet enabled in Firebase Console. Please use Google Sign-In or enable the provider in Firebase Authentication settings.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in window was closed before completing.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Invalid email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists.';
    }
    return err?.message || 'Authentication failed. Please try again.';
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    }
  };

  const signInWithMicrosoft = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, microsoftAuthProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    }
  };

  const signUpWithEmail = async (email: string, password: string, displayName: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      await refreshProfile();
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        settings,
        subscription,
        badges,
        loading,
        authError,
        clearAuthError: () => setAuthError(null),
        getToken,
        apiFetch,
        refreshProfile,
        signInWithGoogle,
        signInWithMicrosoft,
        signInWithEmail,
        signUpWithEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
