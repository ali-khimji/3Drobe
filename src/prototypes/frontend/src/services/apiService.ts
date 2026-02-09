import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBaseUrl } from './authService';

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Default timeout in milliseconds (12 seconds)
const DEFAULT_TIMEOUT = 12000;

const getAuthToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('authToken');
  } catch {
    return null;
  }
};

const parseResponse = async (res: Response): Promise<any> => {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text || 'Unknown error' };
  }
};

// Helper to create a fetch with timeout
const fetchWithTimeout = async (
  url: string,
  options: RequestInit,
  timeout: number = DEFAULT_TIMEOUT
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

export const apiRequest = async <T>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: any;
    requiresAuth?: boolean;
    authMode?: 'required' | 'optional' | 'none';
    timeout?: number;
  } = {}
): Promise<ApiResult<T>> => {
  const { method = 'GET', body, requiresAuth = true, authMode, timeout = DEFAULT_TIMEOUT } = options;
  const effectiveAuthMode = authMode ?? (requiresAuth ? 'required' : 'none');

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (effectiveAuthMode !== 'none') {
      const token = await getAuthToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      } else if (effectiveAuthMode === 'required') {
        // Fail early if authentication is required but no token is available
        return {
          success: false,
          error: {
            message: 'You are not logged in. Please sign in and try again.',
            statusCode: 401,
          },
        };
      }
    }

    const url = `${getBaseUrl()}${endpoint}`;
    console.log(`[API] ${method} ${url} - Auth: ${!!headers['Authorization']}`);

    const res = await fetchWithTimeout(
      url,
      {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      },
      timeout
    );

    console.log(`[API] Response: ${res.status} ${res.statusText}`);

    const data = await parseResponse(res);

    if (!res.ok) {
      return {
        success: false,
        error: {
          message: data?.message || 'Request failed',
          statusCode: res.status,
          error: data?.error,
        },
      };
    }

    return { success: true, data };
  } catch (error: any) {
    // Check for specific error types
    const isTimeout = error?.message?.includes('timed out');
    const isNetworkError = error?.message?.includes('Network request failed') || 
                           error?.message?.includes('Failed to fetch') ||
                           error?.name === 'TypeError';
    
    let errorMessage = error?.message || 'An unexpected error occurred.';
    
    if (isTimeout) {
      errorMessage = 'Server is not responding. Please check if the backend is running.';
    } else if (isNetworkError) {
      errorMessage = 'Unable to connect to server. Please check your connection and ensure the backend is running.';
    }

    return {
      success: false,
      error: {
        message: errorMessage,
        statusCode: 0,
      },
    };
  }
};
