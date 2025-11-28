// Navigation types for the app
// This file is separate to avoid circular imports between navigator and screens

export type RootStackParamList = {
  // Auth screens
  SignUp: { showEmailForm?: boolean } | undefined;
  SignIn: undefined;
  SignOut: undefined;
  ChangePassword: undefined;
  ResetPassword: { token: string };
  // App screens
  Home: undefined;
  Scanner: undefined;
  Preview3D: { images: any[] };
  AccountSettings: undefined;
  Measurements: undefined;
  TryOnSuits: undefined;
  // Legacy - keep for backward compatibility
  MainScreen: undefined;
};
