import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { DEV_API_OVERRIDE } from '../../devConfig';

export const getBaseUrl = () => {
  if (DEV_API_OVERRIDE && DEV_API_OVERRIDE.trim().length > 0) {
    return DEV_API_OVERRIDE; // ngrok or staging
  }

  // If running in Expo Go, use the host URI to connect to the bundler's IP
  if (Constants.expoConfig?.hostUri) {
    const host = Constants.expoConfig.hostUri.split(':')[0];
    return `http://${host}:3000`;
  }

  // Local backend
  if (Platform.OS === "android") return "http://10.0.2.2:3000";
  return "http://localhost:3000";
};

export interface AuthResponse {
  user_access_token: string;
  refresh_token?: string;
  id: string;
  name: string;
  email: string;
}

export interface RegistrationResponse {
  message: string;
  email: string;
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

const parseResponse = async (res: Response): Promise<any> => {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text || 'Unknown error' };
  }
};

export const authService = {
  async register(name: string, email: string, password: string): Promise<AuthResult<RegistrationResponse>> {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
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
          message: error?.message || 'Network error. Please check your connection.',
          statusCode: 0,
        },
      };
    }
  },

  async login(email: string, password: string): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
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
          message: error?.message || 'Network error. Please check your connection.',
          statusCode: 0,
        },
      };
    }
  },

  async loginWithGoogle(idToken: string): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/login/google`, {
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
          message: error?.message || 'Network error. Please check your connection.',
          statusCode: 0,
        },
      };
    }
  },

  async loginWithApple(identityToken: string, email?: string | null, fullName?: { givenName?: string | null, familyName?: string | null } | null): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/login/apple`, {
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
          message: error?.message || 'Network error. Please check your connection.',
          statusCode: 0,
        },
      };
    }
  },

  async refreshToken(refreshToken: string): Promise<AuthResult<AuthResponse>> {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/refresh-token`, {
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
          message: error?.message || 'Network error. Please check your connection.',
          statusCode: 0,
        },
      };
    }
  },

  async requestPasswordReset(email: string): Promise<AuthResult<{message: string}>> {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/request-password-reset`, {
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
          message: error?.message || 'Network error. Please check your connection.',
          statusCode: 0,
        },
      };
    }
  },

  async resetPassword(token: string, newPassword: string): Promise<AuthResult<{message: string}>> {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/reset-password`, {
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
          message: error?.message || 'Network error. Please check your connection.',
          statusCode: 0,
        },
      };
    }
  },
};
