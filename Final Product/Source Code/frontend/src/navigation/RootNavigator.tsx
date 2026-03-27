import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ActivityIndicator, View } from 'react-native';
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import SignInScreen from '../screens/auth/SignInScreen';
import ChangePasswordScreen from '../screens/auth/ChangePasswordScreen';
import ResetPasswordScreen from '../screens/profile/ResetPasswordScreen';
import HomeScreen from '../screens/HomeScreen';
import ScanTipsScreen from '../screens/scanning/ScanTipsScreen';
import ScannerScreen from '../screens/scanning/ScannerScreen';
import Preview3DScreen from '../screens/scanning/Preview3DScreen';
import AccountSettingsScreen from '../screens/profile/AccountSettingsScreen';
import MeasurementsScreen from '../screens/scanning/MeasurementsScreen';
import SuitCatalogScreen from '../screens/suits/SuitCatalogScreen';
import SuitDetailScreen from '../screens/suits/SuitDetailScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import AdminDashboard from '../screens/admin/AdminDashboard';
import UserManagementScreen from '../screens/admin/UserManagementScreen';
import TailorManagementScreen from '../screens/admin/TailorManagementScreen';
import TailorDashboard from '../screens/tailor/TailorDashboard';
import OrderManagementScreen from '../screens/tailor/OrderManagementScreen';
import TailorOrderDetailScreen from '../screens/tailor/TailorOrderDetailScreen';
import CatalogManagementScreen from '../screens/tailor/CatalogManagementScreen';
import SuitCustomizationScreen from '../screens/suits/SuitCustomizationScreen';
import OrderSummaryScreen from '../screens/orders/OrderSummaryScreen';
import OrderConfirmationScreen from '../screens/orders/OrderConfirmationScreen';
import OrderHistoryScreen from '../screens/orders/OrderHistoryScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../services/authService';
export type { RootStackParamList } from './types';
import { RootStackParamList } from './types';

const Stack = createStackNavigator<RootStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="Welcome"
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  );
}

// Helper to get initial route based on user role
function getInitialRouteForRole(role: UserRole | undefined): keyof RootStackParamList {
  switch (role) {
    case 'admin':
      return 'AdminDashboard';
    case 'tailor':
      return 'TailorDashboard';
    case 'customer':
    default:
      return 'Home';
  }
}

interface AppStackProps {
  userRole?: UserRole;
}

export function AppStack({ userRole }: AppStackProps) {
  const initialRoute = getInitialRouteForRole(userRole);
  
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={initialRoute}
    >
    <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="ScanTips" component={ScanTipsScreen} />
      <Stack.Screen name="Scanner" component={ScannerScreen} />
      <Stack.Screen name="Preview3D" component={Preview3DScreen} />
      <Stack.Screen name="AccountSettings" component={AccountSettingsScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="Measurements" component={MeasurementsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="SuitCatalog" component={SuitCatalogScreen} />
      <Stack.Screen name="SuitDetail" component={SuitDetailScreen} />
      <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
      <Stack.Screen name="UserManagement" component={UserManagementScreen} />
      <Stack.Screen name="TailorManagement" component={TailorManagementScreen} />
      <Stack.Screen name="TailorDashboard" component={TailorDashboard} />
      <Stack.Screen name="OrderManagement" component={OrderManagementScreen} />
      <Stack.Screen name="TailorOrderDetail" component={TailorOrderDetailScreen} />
      <Stack.Screen name="CatalogManagement" component={CatalogManagementScreen} />
      <Stack.Screen name="SuitCustomization" component={SuitCustomizationScreen} />
      <Stack.Screen name="OrderSummary" component={OrderSummaryScreen} />
      <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
      <Stack.Screen name="OrderHistory" component={OrderHistoryScreen} />
    </Stack.Navigator>
  );
}

export function RootNavigator() {
  const { isAuthenticated, isInitializing, user } = useAuth();

  if (isInitializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0e1a2b' }}>
        <ActivityIndicator size="large" color="#4aa8ff" />
      </View>
    );
  }

  return isAuthenticated ? <AppStack userRole={user?.role} /> : <AuthStack />;
}
