// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '3000';
process.env.STORAGE_PROVIDER = 'local';
process.env.LOCAL_STORAGE_PATH = './test-storage';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.API_KEY = 'test-api-key';

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
};

// Mock winston logger
jest.mock('../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
}));

// Mock Google Cloud Storage
jest.mock('@google-cloud/storage', () => ({
  Storage: jest.fn().mockImplementation(() => ({
    bucket: jest.fn().mockReturnValue({
      exists: jest.fn(),
      getMetadata: jest.fn(),
      download: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      getFiles: jest.fn(),
      file: jest.fn().mockReturnValue({
        exists: jest.fn(),
        getMetadata: jest.fn(),
        download: jest.fn(),
        save: jest.fn(),
        delete: jest.fn(),
        getSignedUrl: jest.fn(),
        makePublic: jest.fn(),
      }),
    }),
  })),
}));

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  config: {
    update: jest.fn(),
  },
  S3: jest.fn().mockImplementation(() => ({
    headBucket: jest.fn().mockReturnValue({ promise: jest.fn().mockResolvedValue({}) }),
    headObject: jest.fn().mockReturnValue({ promise: jest.fn() }),
    getObject: jest.fn().mockReturnValue({ promise: jest.fn() }),
    upload: jest.fn().mockReturnValue({ promise: jest.fn() }),
    deleteObject: jest.fn().mockReturnValue({ promise: jest.fn() }),
    listObjectsV2: jest.fn().mockReturnValue({ promise: jest.fn() }),
    getSignedUrl: jest.fn(),
  })),
}));

// Mock fs promises
jest.mock('fs', () => ({
  promises: {
    mkdir: jest.fn(),
    access: jest.fn(),
    stat: jest.fn(),
    readFile: jest.fn(),
    writeFile: jest.fn(),
    unlink: jest.fn(),
    readdir: jest.fn(),
  },
  existsSync: jest.fn(),
  mkdirSync: jest.fn(),
  readFileSync: jest.fn(),
  writeFileSync: jest.fn(),
  statSync: jest.fn(),
  createReadStream: jest.fn(),
}));
