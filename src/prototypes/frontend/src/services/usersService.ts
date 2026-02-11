import { apiRequest, ApiResult, PaginationMeta } from './apiService';

// Types matching backend DTOs
export interface UserProfile {
  phone: string | null;
  address: {
    street: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    country: string | null;
  };
  stylePreferences: {
    preferredColors: string[] | null;
    preferredStyles: string[] | null;
    formalVsCasual: 'formal' | 'casual' | 'mixed' | null;
  };
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'customer' | 'tailor';
  avatarUrl: string | null;
  isEmailVerified: boolean;
  accountStatus: 'active' | 'suspended' | 'deleted' | 'pending';
  profile: UserProfile;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UsersListResponse {
  users: User[];
  pagination: PaginationMeta;
}

export interface CreateTailorData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface UpdateUserData {
  name?: string;
  avatarUrl?: string;
  profile?: {
    phone?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    stylePreferences?: {
      preferredColors?: string[];
      preferredStyles?: string[];
      formalVsCasual?: 'formal' | 'casual' | 'mixed';
    };
  };
}

export interface AdminUpdateUserData extends UpdateUserData {
  role?: 'admin' | 'customer' | 'tailor';
  accountStatus?: 'active' | 'suspended' | 'deleted' | 'pending';
  isEmailVerified?: boolean;
}

export const usersService = {
  // Get current user profile
  async getMe(): Promise<ApiResult<User>> {
    return apiRequest<User>('/users/me');
  },

  // Update current user profile
  async updateMe(data: UpdateUserData): Promise<ApiResult<User>> {
    return apiRequest<User>('/users/me', {
      method: 'PATCH',
      body: data,
    });
  },

  // Delete current user account
  async deleteMe(): Promise<ApiResult<{ message: string }>> {
    return apiRequest<{ message: string }>('/users/me', {
      method: 'DELETE',
    });
  },

  // Admin: Get all users with optional filters and pagination
  async getAllUsers(params?: {
    role?: 'admin' | 'customer' | 'tailor';
    accountStatus?: 'active' | 'suspended' | 'deleted' | 'pending';
    page?: number;
    limit?: number;
  }): Promise<ApiResult<UsersListResponse>> {
    const queryParams = new URLSearchParams();
    if (params?.role) queryParams.append('role', params.role);
    if (params?.accountStatus) queryParams.append('accountStatus', params.accountStatus);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const queryString = queryParams.toString();
    const endpoint = `/users/admin/all${queryString ? `?${queryString}` : ''}`;
    return apiRequest<UsersListResponse>(endpoint);
  },

  // Admin: Create tailor account
  async createTailor(data: CreateTailorData): Promise<ApiResult<User>> {
    return apiRequest<User>('/users/admin/tailor', {
      method: 'POST',
      body: data,
    });
  },

  // Admin: Get user by ID
  async getUserById(id: string): Promise<ApiResult<User>> {
    return apiRequest<User>(`/users/${id}`);
  },

  // Admin: Update any user
  async adminUpdateUser(id: string, data: AdminUpdateUserData): Promise<ApiResult<User>> {
    return apiRequest<User>(`/users/admin/${id}`, {
      method: 'PATCH',
      body: data,
    });
  },

  // Admin: Suspend user
  async suspendUser(id: string): Promise<ApiResult<User>> {
    return apiRequest<User>(`/users/admin/${id}/suspend`, {
      method: 'PATCH',
    });
  },

  // Admin: Activate user
  async activateUser(id: string): Promise<ApiResult<User>> {
    return apiRequest<User>(`/users/admin/${id}/activate`, {
      method: 'PATCH',
    });
  },

  // Admin: Approve pending tailor
  async approveTailor(id: string): Promise<ApiResult<User>> {
    return apiRequest<User>(`/users/admin/${id}/approve`, {
      method: 'PATCH',
    });
  },

  // Admin: Reject pending tailor
  async rejectTailor(id: string): Promise<ApiResult<{ message: string }>> {
    return apiRequest<{ message: string }>(`/users/admin/${id}/reject`, {
      method: 'PATCH',
    });
  },

  // Admin: Delete user
  async deleteUser(id: string): Promise<ApiResult<{ message: string }>> {
    return apiRequest<{ message: string }>(`/users/admin/${id}`, {
      method: 'DELETE',
    });
  },
};
