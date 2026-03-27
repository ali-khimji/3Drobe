import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { authService, AuthResponse } from '../services/authService';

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
  signUp: (name: string, email: string, password: string, role?: 'customer' | 'tailor') => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; requiresApproval?: boolean }>;
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
  signInWithGoogle: (idToken: string) => Promise<{ success: boolean; error?: string }>;
  signInWithApple: (identityToken: string, email?: string | null, fullName?: { givenName?: string | null, familyName?: string | null } | null) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  TOKEN: 'authToken',
  REFRESH_TOKEN: 'refreshToken',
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
        // Add a timeout to prevent infinite loading if storage hangs
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Auth restoration timed out')), 5000)
        );

        const storagePromise = Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.TOKEN),
          AsyncStorage.getItem(STORAGE_KEYS.USER),
          AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
        ]);

        const [savedToken, savedUser, savedRefreshToken] = await Promise.race([
          storagePromise,
          timeoutPromise
        ]) as [string | null, string | null, string | null];
        
        if (savedToken && savedUser) {
          const user = JSON.parse(savedUser);
          setAuthState({
            token: savedToken,
            user,
            isAuthenticated: true,
          });

          // Attempt silent refresh if we have a refresh token
          if (savedRefreshToken) {
            // This runs in background, doesn't block app start
            authService.refreshToken(savedRefreshToken).then(result => {
              if (result.success && result.data) {
                persistAuthData(result.data.user_access_token, result.data, result.data.refresh_token);
                setAuthState(prev => ({
                  ...prev,
                  token: result.data!.user_access_token,
                  user: result.data!,
                }));
              }
            }).catch(err => console.log('Silent refresh failed:', err));
          }
        }
      } catch (e) {
        console.error('Failed to restore auth state:', e);
        // Clear potentially corrupted data
        try {
          await AsyncStorage.multiRemove([STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER, STORAGE_KEYS.REFRESH_TOKEN]);
        } catch (cleanupError) {
          console.error('Failed to cleanup auth state:', cleanupError);
        }
      } finally {
        setIsInitializing(false);
      }
    };    restoreAuthState();
  }, []);

  // Helper to persist auth data
  const persistAuthData = async (token: string, user: AuthResponse, refreshToken?: string) => {
    const promises = [
      AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token),
      AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user)),
    ];
    
    if (refreshToken) {
      promises.push(AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken));
    }
    
    await Promise.all(promises);
  };

  // Helper to clear auth data
  const clearAuthData = async () => {
    await AsyncStorage.multiRemove([STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER, STORAGE_KEYS.REFRESH_TOKEN]);
  };

  const signUp = useCallback(async (name: string, email: string, password: string, role: 'customer' | 'tailor' = 'customer'): Promise<{ success: boolean; error?: string; requiresVerification?: boolean; requiresApproval?: boolean }> => {
    const result = await authService.register(name, email, password, role);

    if (!result.success) {
      return {
        success: false,
        error: result.error?.message || 'Registration failed'
      };
    }

    // Tailor accounts require admin approval
    if (result.data?.requiresApproval) {
      return {
        success: true,
        requiresApproval: true,
      };
    }

    // Backend now requires email verification before login
    // Registration success returns a message, not a token
    return {
      success: true,
      requiresVerification: true
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string, rememberMe: boolean = false): Promise<{ success: boolean; error?: string }> => {
    const result = await authService.login(email, password, rememberMe);
    
    if (!result.success || !result.data) {
      return { 
        success: false, 
        error: result.error?.message || 'Login failed' 
      };
    }

    try {
      // Always save the access token for the current session
      await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, result.data.user_access_token);
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(result.data));
      
      // Only persist refresh token if rememberMe is enabled
      if (rememberMe && result.data.refresh_token) {
        await AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, result.data.refresh_token);
      } else {
        // Clear any existing refresh token if not remembering
        await AsyncStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      }
      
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
      await persistAuthData(result.data.user_access_token, result.data, result.data.refresh_token);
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

  const signInWithApple = useCallback(async (identityToken: string, email?: string | null, fullName?: { givenName?: string | null, familyName?: string | null } | null): Promise<{ success: boolean; error?: string }> => {
    const result = await authService.loginWithApple(identityToken, email, fullName);
    
    if (!result.success || !result.data) {
      return { 
        success: false, 
        error: result.error?.message || 'Apple login failed' 
      };
    }

    try {
      await persistAuthData(result.data.user_access_token, result.data, result.data.refresh_token);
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
      // Call backend logout endpoint to revoke refresh token
      if (authState.token) {
        await authService.logout(authState.token);
      }
    } catch (e) {
      console.error('Failed to logout on backend:', e);
      // Continue with local cleanup even if backend call fails
    } finally {
      // Always clear local storage
      try {
        await clearAuthData();
      } catch (e) {
        console.error('Failed to clear auth data:', e);
      }
      // Always clear auth state
      setAuthState({
        token: null,
        user: null,
        isAuthenticated: false,
      });
    }
  }, [authState.token]);

  const contextValue: AuthContextType = {
    user: authState.user,
    token: authState.token,
    isAuthenticated: authState.isAuthenticated,
    isInitializing,
    signUp,
    signIn,
    signInWithGoogle,
    signInWithApple,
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
