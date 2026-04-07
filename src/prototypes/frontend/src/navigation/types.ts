// Navigation types for the app
// This file is separate to avoid circular imports between navigator and screens

import { Suit } from '../services/suitsService';

// Fabric selection for order
export interface SelectedFabric {
  id: string;
  name: string;
  priceModifier: number;
}

// Style selection for order
export interface SelectedStyle {
  id: string;
  name: string;
  description: string;
}

// Color selection for order
export interface SelectedColor {
  id: string;
  name: string;
  hex: string;
}

export type RootStackParamList = {
  // Auth screens
  Welcome: undefined;
  SignUp: undefined;
  SignIn: undefined;
  SignOut: undefined;
  ChangePassword: undefined;
  ResetPassword: undefined;
  // App screens
  Home: undefined;
  ScanTips: undefined;
  Scanner: undefined;
  Preview3D: { scanId?: string; uploadedCount?: number; images?: any[] };
  AccountSettings: undefined;
  EditProfile: undefined;
  Measurements: undefined;
  Notifications: undefined;
  SuitCatalog: undefined;
  SuitDetail: { suitId: string };
  // Admin screens
  AdminDashboard: undefined;
  UserManagement: undefined;
  TailorManagement: undefined;
  // Tailor screens
  TailorDashboard: undefined;
  OrderManagement: undefined;
  TailorOrderDetail: { orderId: string };
  CatalogManagement: undefined;
  // Order screens
  SuitCustomization: { suit: Suit };
  OrderSummary: {
    suit: Suit;
    fabric: SelectedFabric;
    color: SelectedColor;
    style: SelectedStyle;
  };
  OrderConfirmation: { orderId: string };
  OrderHistory: undefined;
};
