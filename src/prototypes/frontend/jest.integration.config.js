module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/integration/**/*.integration.test.ts'],
  transform: {
    '^.+\\.(ts|tsx|js|jsx)$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|expo|expo-modules-core|expo-constants|@expo|@react-native-async-storage)/)',
  ],
  setupFilesAfterEnv: ['<rootDir>/integration/jest.setup.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  testTimeout: 60000,
};
