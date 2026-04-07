import { apiRequest, ApiResult } from './apiService';

export interface RecommendationSuit {
  _id: string;
  name: string;
  category: string;
  basePrice: number;
  occasions?: string[];
}

export interface RecommendedSuitsResponse {
  suits: RecommendationSuit[];
  sortedBy: string;
}

export interface BestFitResult {
  suit: RecommendationSuit;
  score: number;
  reasons: string[];
}

export interface BestFitResponse {
  recommendations: BestFitResult[];
  basis: string;
}

export const recommendationsService = {
  async getByOccasion(occasion: string, limit?: number): Promise<ApiResult<RecommendedSuitsResponse>> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return apiRequest<RecommendedSuitsResponse>(`/recommendations/occasion/${occasion}${query ? `?${query}` : ''}`, {
      authMode: 'none',
    });
  },

  async getPopular(limit?: number): Promise<ApiResult<RecommendedSuitsResponse>> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return apiRequest<RecommendedSuitsResponse>(`/recommendations/popular${query ? `?${query}` : ''}`, {
      authMode: 'none',
    });
  },

  async getBestFit(limit?: number): Promise<ApiResult<BestFitResponse>> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return apiRequest<BestFitResponse>(`/recommendations/best-fit${query ? `?${query}` : ''}`);
  },
};
