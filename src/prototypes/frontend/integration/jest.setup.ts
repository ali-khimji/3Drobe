jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-constants', () => ({
  expoConfig: {
    hostUri: undefined,
  },
}));

jest.mock('react-native', () => ({
  Platform: {
    OS: 'web',
  },
}));
