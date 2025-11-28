import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { authService, AuthResponse, ApiError } from '../services/authService';

interface AuthState {
  user: AuthResponse | null;
  token: string | null;
  isAuthenticated: boolean;
}

interface AuthContextType {
  // Auth state
  user: AuthResponse | null;
  token: string | null;
  isAuthenticated: boolean;
  
  // Loading states - separated for better control
  isInitializing: boolean; // True while checking stored token on app start
  
  // Auth actions - return success/error instead of throwing
  signUp: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signInWithGoogle: (idToken: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  TOKEN: 'authToken',
  USER: 'authUser',
} as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
  });
  const [isInitializing, setIsInitializing] = useState(true);

  // Restore token on app start
  useEffect(() => {
    const restoreAuthState = async () => {
      try {
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.TOKEN),
          AsyncStorage.getItem(STORAGE_KEYS.USER),
        ]);
        
        if (savedToken && savedUser) {
          const user = JSON.parse(savedUser);
          setAuthState({
            token: savedToken,
            user,
            isAuthenticated: true,
          });
        }
      } catch (e) {
        console.error('Failed to restore auth state:', e);
        // Clear potentially corrupted data
        await AsyncStorage.multiRemove([STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER]);
      } finally {
        setIsInitializing(false);
      }
    };

    restoreAuthState();
  }, []);

  // Helper to persist auth data
  const persistAuthData = async (token: string, user: AuthResponse) => {
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token),
      AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user)),
    ]);
  };

  // Helper to clear auth data
  const clearAuthData = async () => {
    await AsyncStorage.multiRemove([STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER]);
  };

  const signUp = useCallback(async (name: string, email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const result = await authService.register(name, email, password);
    
    if (!result.success || !result.data) {
      return { 
        success: false, 
        error: result.error?.message || 'Registration failed' 
      };
    }

    try {
      await persistAuthData(result.data.user_access_token, result.data);
      setAuthState({
        token: result.data.user_access_token,
        user: result.data,
        isAuthenticated: true,
      });
      return { success: true };
    } catch (e) {
      console.error('Failed to persist auth data:', e);
      return { success: false, error: 'Failed to save authentication data' };
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const result = await authService.login(email, password);
    
    if (!result.success || !result.data) {
      return { 
        success: false, 
        error: result.error?.message || 'Login failed' 
      };
    }

    try {
      await persistAuthData(result.data.user_access_token, result.data);
      setAuthState({
        token: result.data.user_access_token,
        user: result.data,
        isAuthenticated: true,
      });
      return { success: true };
    } catch (e) {
      console.error('Failed to persist auth data:', e);
      return { success: false, error: 'Failed to save authentication data' };
    }
  }, []);

  const signInWithGoogle = useCallback(async (idToken: string): Promise<{ success: boolean; error?: string }> => {
    const result = await authService.loginWithGoogle(idToken);
    
    if (!result.success || !result.data) {
      return { 
        success: false, 
        error: result.error?.message || 'Google login failed' 
      };
    }

    try {
      await persistAuthData(result.data.user_access_token, result.data);
      setAuthState({
        token: result.data.user_access_token,
        user: result.data,
        isAuthenticated: true,
      });
      return { success: true };
    } catch (e) {
      console.error('Failed to persist auth data:', e);
      return { success: false, error: 'Failed to save authentication data' };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await clearAuthData();
    } catch (e) {
      console.error('Failed to clear auth data:', e);
    } finally {
      setAuthState({
        token: null,
        user: null,
        isAuthenticated: false,
      });
    }
  }, []);

  const contextValue: AuthContextType = {
    user: authState.user,
    token: authState.token,
    isAuthenticated: authState.isAuthenticated,
    isInitializing,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
