import { apiRequest, ApiResult, PaginationMeta } from './apiService';

// Types matching backend DTOs
export interface Fabric {
  fabricId: string;
  name: string;
  priceModifier: number;
  imageUrl?: string;
  description?: string;
}

export interface Style {
  styleId: string;
  name: string;
  description?: string;
  priceModifier: number;
}

export interface CustomizationOptions {
  lapelTypes: string[];
  buttonStyles: string[];
  pocketStyles: string[];
  ventTypes: string[];
  liningOptions: string[];
}

export interface TailorAddress {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface TailorInfo {
  _id: string;
  name: string;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  address?: TailorAddress;
}

export interface Suit {
  _id: string;
  tailorId: string;
  tailor?: TailorInfo;
  name: string;
  description: string;
  basePrice: number;
  category: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom';
  images: string[];
  availableFabrics: Fabric[];
  availableStyles: Style[];
  availableColors: string[];
  customizationOptions: CustomizationOptions;
  isActive: boolean;
  orderCount: number;
  occasions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SuitsListResponse {
  suits: Suit[];
  pagination: PaginationMeta;
}

export interface CreateSuitData {
  name: string;
  description: string;
  basePrice: number;
  category: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom';
  images?: string[];
  availableFabrics: Fabric[];
  availableStyles: Style[];
  availableColors?: string[];
  customizationOptions?: Partial<CustomizationOptions>;
  occasions?: string[];
}

export interface UpdateSuitData extends Partial<CreateSuitData> {
  isActive?: boolean;
}

export interface SuitImageUploadFile {
  fileName: string;
  contentType?: string;
}

export interface SuitImageUploadTarget {
  key: string;
  uploadUrl: string;
  publicUrl: string;
}

export interface InitiateSuitImageUploadResponse {
  uploads: SuitImageUploadTarget[];
  expiresIn: number;
}

const inferContentType = (uri: string): string => {
  const normalizedUri = uri.toLowerCase();
  if (normalizedUri.endsWith('.png')) return 'image/png';
  if (normalizedUri.endsWith('.webp')) return 'image/webp';
  if (normalizedUri.endsWith('.heic')) return 'image/heic';
  if (normalizedUri.endsWith('.heif')) return 'image/heif';
  return 'image/jpeg';
};

const inferFileName = (uri: string, fallbackIndex: number): string => {
  const raw = uri.split('?')[0].split('/').pop()?.trim();
  if (raw) return raw;
  const extension = inferContentType(uri).split('/')[1] || 'jpg';
  return `suit-image-${fallbackIndex}.${extension}`;
};

const uploadLocalImageToS3 = async (
  uploadUrl: string,
  imageUri: string,
  contentType: string,
): Promise<boolean> => {
  try {
    const response = await fetch(imageUri);
    const blob = await response.blob();

    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      body: blob,
      headers: {
        'Content-Type': contentType,
      },
    });

    return uploadResponse.ok;
  } catch (error) {
    console.error('Failed to upload suit image to S3:', error);
    return false;
  }
};

export const suitsService = {
  // Public: Get all active suits with filters
  async getAllSuits(params?: {
    category?: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom';
    tailorId?: string;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    limit?: number;
  }): Promise<ApiResult<SuitsListResponse>> {
    const queryParams = new URLSearchParams();
    if (params?.category) queryParams.append('category', params.category);
    if (params?.tailorId) queryParams.append('tailorId', params.tailorId);
    if (params?.minPrice) queryParams.append('minPrice', params.minPrice.toString());
    if (params?.maxPrice) queryParams.append('maxPrice', params.maxPrice.toString());
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const queryString = queryParams.toString();
    const endpoint = `/suits${queryString ? `?${queryString}` : ''}`;
    return apiRequest<SuitsListResponse>(endpoint, { requiresAuth: false });
  },

  // Public: Get single suit details
  async getSuitById(id: string): Promise<ApiResult<Suit>> {
    return apiRequest<Suit>(`/suits/${id}`, { requiresAuth: false });
  },

  // Public: Get all suits by a specific tailor
  async getSuitsByTailor(tailorId: string): Promise<ApiResult<Suit[]>> {
    return apiRequest<Suit[]>(`/suits/tailor/${tailorId}`, { requiresAuth: false });
  },

  // Tailor: Create new suit
  async createSuit(data: CreateSuitData): Promise<ApiResult<Suit>> {
    return apiRequest<Suit>('/suits', {
      method: 'POST',
      body: data,
    });
  },

  async createSuitImageUploadUrls(
    suitId: string,
    files: SuitImageUploadFile[],
  ): Promise<ApiResult<InitiateSuitImageUploadResponse>> {
    return apiRequest<InitiateSuitImageUploadResponse>(`/suits/${suitId}/images/upload-urls`, {
      method: 'POST',
      body: { files },
    });
  },

  // Tailor: Get my suits (all including inactive)
  async getMySuits(): Promise<ApiResult<Suit[]>> {
    return apiRequest<Suit[]>('/suits/my-suits/all');
  },

  // Tailor: Update suit
  async updateSuit(id: string, data: UpdateSuitData): Promise<ApiResult<Suit>> {
    return apiRequest<Suit>(`/suits/${id}`, {
      method: 'PATCH',
      body: data,
    });
  },

  // Tailor: Toggle suit active/inactive
  async toggleSuit(id: string): Promise<ApiResult<Suit>> {
    return apiRequest<Suit>(`/suits/${id}/toggle`, {
      method: 'PATCH',
    });
  },

  // Tailor: Delete suit
  async deleteSuit(id: string): Promise<ApiResult<{ message: string }>> {
    return apiRequest<{ message: string }>(`/suits/${id}`, {
      method: 'DELETE',
    });
  },
};

export const uploadSuitImages = async (
  suitId: string,
  imageUris: string[],
): Promise<ApiResult<string[]>> => {
  if (imageUris.length === 0) {
    return { success: true, data: [] };
  }

  const files = imageUris.map((uri, index) => ({
    fileName: inferFileName(uri, index),
    contentType: inferContentType(uri),
  }));

  const uploadRequest = await suitsService.createSuitImageUploadUrls(suitId, files);
  if (!uploadRequest.success || !uploadRequest.data) {
    return {
      success: false,
      error: uploadRequest.error || {
        message: 'Failed to create suit image upload URLs',
        statusCode: 0,
      },
    };
  }

  const uploadedUrls: string[] = [];
  for (let index = 0; index < uploadRequest.data.uploads.length; index += 1) {
    const upload = uploadRequest.data.uploads[index];
    const imageUri = imageUris[index];
    const contentType = files[index]?.contentType || 'image/jpeg';

    const success = await uploadLocalImageToS3(
      upload.uploadUrl,
      imageUri,
      contentType,
    );

    if (!success) {
      return {
        success: false,
        error: {
          message: `Failed to upload suit image ${index + 1}`,
          statusCode: 0,
        },
      };
    }

    uploadedUrls.push(upload.publicUrl);
  }

  return {
    success: true,
    data: uploadedUrls,
  };
};
