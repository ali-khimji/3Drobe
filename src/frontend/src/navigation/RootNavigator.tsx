import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ActivityIndicator, View } from 'react-native';

import SignUpScreen from '../screens/SignUpScreen';
import SignInScreen from '../screens/SignInScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import MainScreen from '../screens/MainScreen';
import Scanner from '../screens/Scanner';
import Preview3D from '../screens/Preview3D';

import { useAuth } from '../context/AuthContext';

export type RootStackParamList = {
  SignUp: { showEmailForm?: boolean } | undefined;
  SignIn: undefined;
  SignOut: undefined;
  ChangePassword: undefined;
  MainScreen: undefined;
  Scanner: undefined;
  Preview3D: { images: any[] };
};

const Stack = createStackNavigator<RootStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  );
}

export function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="MainScreen" component={MainScreen} />
      <Stack.Screen name="Scanner" component={Scanner} />
      <Stack.Screen name="Preview3D" component={Preview3D} />
    </Stack.Navigator>
  );
}

export function RootNavigator() {
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0e1a2b' }}>
        <ActivityIndicator size="large" color="#4aa8ff" />
      </View>
    );
  }

  return token ? <AppStack /> : <AuthStack />;
}
