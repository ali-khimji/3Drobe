import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, ApiResult } from './apiService';

export type AnalyticsAction = 'view' | 'try_on' | 'add_to_cart' | 'order';

export interface TrackInteractionResponse {
  message: string;
  interactionId: string;
}

export interface TrendingSuit {
  suitId: string;
  interactions: number;
  lastInteractionDate: string;
}

export interface TrendingResponse {
  timeframe: string;
  trending: TrendingSuit[];
}

export interface MyInteractionsResponse {
  totalInteractions: number;
  interactions: Array<{
    _id: string;
    suitId: string;
    suit?: {
      name: string;
      category: string;
      basePrice: number;
    };
    action: AnalyticsAction;
    timestamp: string;
  }>;
}

const getOrCreateSessionId = async (): Promise<string> => {
  const existing = await AsyncStorage.getItem('analyticsSessionId');
  if (existing) return existing;
  const generated = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await AsyncStorage.setItem('analyticsSessionId', generated);
  return generated;
};

export const analyticsService = {
  async trackInteraction(
    suitId: string,
    action: AnalyticsAction,
    options?: { userAgent?: string; ipAddress?: string; sessionId?: string }
  ): Promise<ApiResult<TrackInteractionResponse>> {
    const sessionId = options?.sessionId || (await getOrCreateSessionId());

    return apiRequest<TrackInteractionResponse>('/analytics/track', {
      method: 'POST',
      authMode: 'optional',
      body: {
        suitId,
        action,
        sessionId,
        userAgent: options?.userAgent,
        ipAddress: options?.ipAddress,
      },
    });
  },

  async getTrending(days?: number, limit?: number): Promise<ApiResult<TrendingResponse>> {
    const params = new URLSearchParams();
    if (days) params.append('days', days.toString());
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return apiRequest<TrendingResponse>(`/analytics/trending${query ? `?${query}` : ''}`, {
      authMode: 'none',
    });
  },

  async getMyInteractions(limit?: number): Promise<ApiResult<MyInteractionsResponse>> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return apiRequest<MyInteractionsResponse>(`/analytics/my-interactions${query ? `?${query}` : ''}`);
  },
};
