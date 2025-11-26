import React from "react";
import { createStackNavigator } from "@react-navigation/stack";

import SignInScreen from "../screens/SignInScreen";
import SignUpScreen from "../screens/SignUpScreen";
import ChangePasswordScreen from "../screens/ChangePasswordScreen";
import MainScreen from "../screens/MainScreen";
import Scanner from "../screens/Scanner";
import Preview3D from "../screens/Preview3D";

export type RootStackParamList = {
  SignUp: undefined;
  SignIn: undefined;
  ChangePassword: undefined;
  MainScreen: undefined;
  Scanner: undefined;
  Preview3D: { images: any[] }; // ✅ THIS FIXES YOUR ERROR
};

const Stack = createStackNavigator<RootStackParamList>();

export default function AuthStack() {
  return (
    <Stack.Navigator
      initialRouteName="SignUp"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="MainScreen" component={MainScreen} />
      <Stack.Screen name="Scanner" component={Scanner} />
      <Stack.Screen name="Preview3D" component={Preview3D} />
    </Stack.Navigator>
  );
}
