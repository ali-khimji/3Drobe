import { apiRequest, ApiResult, PaginationMeta } from './apiService';

// Types matching backend DTOs
export interface SelectedFabric {
  fabricId: string;
  name: string;
  priceModifier: number;
}

export interface SelectedStyle {
  styleId: string;
  name: string;
  priceModifier: number;
}

export interface SelectedColor {
  colorId: string;
  name: string;
  hexCode: string;
}

// For backend compatibility - selectedColor is sent as string
export type SelectedColorValue = string;

export interface OrderCustomizations {
  lapelType?: string;
  buttonStyle?: string;
  pocketStyle?: string;
  ventType?: string;
  liningOption?: string;
  specialInstructions?: string;
}

export interface DeliveryAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface PaymentInfo {
  paymentStatus: 'pending' | 'paid' | 'refunded' | 'failed';
  paymentMethod?: string;
  transactionId?: string;
  paidAt?: string;
  amountPaid?: number;
}

export interface CustomerInfo {
  _id: string;
  name: string;
  email: string;
}

export interface TailorInfo {
  _id: string;
  name: string;
  email: string;
}

export interface SuitInfo {
  _id: string;
  name: string;
  category: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'in-progress' | 'ready' | 'completed' | 'cancelled';

export interface Order {
  _id: string;
  customerId: string;
  customer?: CustomerInfo;
  tailorId: string;
  tailor?: TailorInfo;
  suitTemplateId: string;
  suit?: SuitInfo;
  selectedFabric: SelectedFabric;
  selectedStyle: SelectedStyle;
  selectedColor: string; // Backend stores this as string (color name)
  customizations: OrderCustomizations;
  measurementId: string;
  basePrice: number;
  totalPrice: number;
  status: OrderStatus;
  deliveryAddress: DeliveryAddress;
  estimatedDelivery?: string;
  paymentInfo: PaymentInfo;
  tailorNotes?: string;
  customerNotes?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrdersListResponse {
  orders: Order[];
  pagination: PaginationMeta;
}

export interface CreateOrderData {
  suitTemplateId: string;
  measurementId: string;
  selectedFabric: SelectedFabric;
  selectedStyle: SelectedStyle;
  selectedColor: string; // Backend expects just the color name as string
  customizations?: OrderCustomizations;
  deliveryAddress: DeliveryAddress;
  customerNotes?: string;
}

export interface UpdateOrderStatusData {
  status: OrderStatus;
  tailorNotes?: string;
  estimatedDelivery?: string;
}

export const ordersService = {
  // Customer: Create new order
  async createOrder(data: CreateOrderData): Promise<ApiResult<Order>> {
    return apiRequest<Order>('/orders', {
      method: 'POST',
      body: data,
    });
  },

  // Customer: Get my orders
  async getMyOrders(): Promise<ApiResult<Order[]>> {
    return apiRequest<Order[]>('/orders/my-orders');
  },

  // Customer/Tailor: Get single order details
  async getOrderById(id: string): Promise<ApiResult<Order>> {
    return apiRequest<Order>(`/orders/${id}`);
  },

  // Customer: Cancel order (only if status is pending)
  async cancelOrder(id: string, reason?: string): Promise<ApiResult<Order>> {
    return apiRequest<Order>(`/orders/${id}/cancel`, {
      method: 'PATCH',
      body: { cancellationReason: reason },
    });
  },

  // Tailor: Get incoming orders
  async getTailorOrders(status?: OrderStatus): Promise<ApiResult<Order[]>> {
    const queryParams = new URLSearchParams();
    if (status) queryParams.append('status', status);
    
    const queryString = queryParams.toString();
    const endpoint = `/orders/tailor/incoming${queryString ? `?${queryString}` : ''}`;
    return apiRequest<Order[]>(endpoint);
  },

  // Tailor: Update order status
  async updateOrderStatus(id: string, data: UpdateOrderStatusData): Promise<ApiResult<Order>> {
    return apiRequest<Order>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: data,
    });
  },

  // Admin: Get all orders
  async getAllOrders(params?: {
    status?: OrderStatus;
    page?: number;
    limit?: number;
  }): Promise<ApiResult<OrdersListResponse>> {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const queryString = queryParams.toString();
    const endpoint = `/orders/admin/all${queryString ? `?${queryString}` : ''}`;
    return apiRequest<OrdersListResponse>(endpoint);
  },
};
