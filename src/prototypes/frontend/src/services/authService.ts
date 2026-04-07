import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEV_API_OVERRIDE } from '../../devConfig';

const normalizeBaseUrl = (url: string) => url.replace(/\/+$/, '');

let loggedBaseUrl: string | undefined;

export const getBaseUrl = () => {
  let url: string | undefined;
  let source = 'fallback';

  const devOverride = DEV_API_OVERRIDE?.trim();
  if (__DEV__ && devOverride) {
    url = devOverride;
    source = 'DEV_API_OVERRIDE';
  }

  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!url && envUrl) {
    url = envUrl;
    source = 'EXPO_PUBLIC_API_URL';
  } else {
    const envBaseUrl = process.env.API_BASE_URL?.trim();
    if (!url && envBaseUrl) {
      url = envBaseUrl;
      source = 'API_BASE_URL';
    } else if (!url && devOverride) {
      url = devOverride; // ngrok or staging
      source = 'DEV_API_OVERRIDE';
    }
  }

  // On native devices (Expo Go / dev builds), "localhost" means the phone
  // itself — not the dev machine. Replace it with the bundler's LAN IP so
  // the app can reach the backend running on the computer.
  if (url && url.includes('localhost') && Platform.OS !== 'web') {
    const hostUri = Constants.expoConfig?.hostUri;
    if (hostUri) {
      const lanIp = hostUri.split(':')[0];
      url = url.replace('localhost', lanIp);
    } else if (Platform.OS === 'android') {
      url = url.replace('localhost', '10.0.2.2');
    }
  }

  if (url) {
    const resolvedUrl = normalizeBaseUrl(url);
    if (loggedBaseUrl !== resolvedUrl) {
      console.log(`[API] Base URL (${source}): ${resolvedUrl}`);
      loggedBaseUrl = resolvedUrl;
    }
    return resolvedUrl;
  }

  // Fallback: derive from Expo bundler host
  if (Constants.expoConfig?.hostUri) {
    const host = Constants.expoConfig.hostUri.split(':')[0];
    const resolvedUrl = `http://${host}:3000`;
    if (loggedBaseUrl !== resolvedUrl) {
      console.log(`[API] Base URL (expo host): ${resolvedUrl}`);
      loggedBaseUrl = resolvedUrl;
    }
    return resolvedUrl;
  }

  const resolvedUrl = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
  if (loggedBaseUrl !== resolvedUrl) {
    console.log(`[API] Base URL (platform fallback): ${resolvedUrl}`);
    loggedBaseUrl = resolvedUrl;
  }
  return resolvedUrl;
};

export type UserRole = 'admin' | 'customer' | 'tailor';

export interface AuthResponse {
  user_access_token: string;
  refresh_token?: string;
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface RegistrationResponse {
  message: string;
  email?: string;
  requiresApproval?: boolean;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

export interface AuthResult<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

// Default timeout in milliseconds (12 seconds)
const AUTH_TIMEOUT = 12000;

// Helper to create a fetch with timeout
const fetchWithTimeout = async (
  url: string,
  options: RequestInit,
  timeout: number = AUTH_TIMEOUT
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please check if the server is running.');
    }
    throw error;
  }
};

// Helper to get user-friendly error message
const getErrorMessage = (error: any): string => {
  const isTimeout = error?.message?.includes('timed out');
  const isNetworkError = error?.message?.includes('Network request failed') || 
                         error?.message?.includes('Failed to fetch') ||
                         error?.name === 'TypeError';
  
  if (isTimeout) {
    return 'Server is not responding. Please check if the backend is running.';
  } else if (isNetworkError) {
    return 'Unable to connect to server. Please check your connection and ensure the backend is running.';
  }
  return error?.message || 'An unexpected error occurred.';
};

const parseResponse = async (res: Response): Promise<any> => {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text || 'Unknown error' };
  }
};

export const authService = {
  async register(name: string, email: string, password: string, role: 'customer' | 'tailor' = 'customer'): Promise<AuthResult<RegistrationResponse>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Registration failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      // Backend returns { message, email } on successful registration
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async login(email: string, password: string, rememberMe: boolean = false): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Login failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async loginWithGoogle(idToken: string): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/login/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Google login failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async loginWithApple(identityToken: string, email?: string | null, fullName?: { givenName?: string | null, familyName?: string | null } | null): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/login/apple`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identityToken, email, fullName }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Apple login failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async refreshToken(refreshToken: string): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Token refresh failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async requestPasswordReset(email: string): Promise<AuthResult<{message: string}>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/request-password-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Password reset request failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async resetPassword(token: string, newPassword: string): Promise<AuthResult<{message: string}>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Password reset failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async logout(token: string): Promise<AuthResult<{message: string}>> {
    try {
      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/logout`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Logout failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<AuthResult<{message: string}>> {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      if (!token) {
        return {
          success: false,
          error: {
            message: 'Not authenticated',
            statusCode: 401,
          },
        };
      }

      const res = await fetchWithTimeout(`${getBaseUrl()}/auth/change-password`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ oldPassword, newPassword }),
      });

      const data = await parseResponse(res);
      
      if (!res.ok) {
        return {
          success: false,
          error: {
            message: data?.message || 'Password change failed',
            statusCode: res.status,
            error: data?.error,
          },
        };
      }
      
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: getErrorMessage(error),
          statusCode: 0,
        },
      };
    }
  },
};
