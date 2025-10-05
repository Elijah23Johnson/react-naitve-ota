// Mock React Native modules
jest.mock('react-native', () => ({
  NativeModules: {
    RNReload: {
      reload: jest.fn(),
    },
    RNRestart: {
      Restart: jest.fn(),
    },
  },
  Platform: {
    OS: 'ios',
  },
}));

// Mock fetch globally
global.fetch = jest.fn();

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Mock atob and btoa for base64 operations
global.atob = jest.fn((str) => Buffer.from(str, 'base64').toString('binary'));
global.btoa = jest.fn((str) => Buffer.from(str, 'binary').toString('base64'));
