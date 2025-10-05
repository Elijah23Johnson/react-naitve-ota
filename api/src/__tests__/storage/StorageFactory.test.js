const { StorageFactory } = require('../storage/StorageFactory');
const { LocalStorageProvider } = require('../storage/LocalStorageProvider');
const { GoogleCloudStorageProvider } = require('../storage/GoogleCloudStorageProvider');
const { AWSS3StorageProvider } = require('../storage/AWSS3StorageProvider');

describe('StorageFactory', () => {
  describe('createProvider', () => {
    it('should create LocalStorageProvider for local storage', () => {
      const config = {
        provider: 'local',
        path: './storage'
      };

      const provider = StorageFactory.createProvider(config);

      expect(provider).toBeInstanceOf(LocalStorageProvider);
    });

    it('should create GoogleCloudStorageProvider for gcs storage', () => {
      const config = {
        provider: 'gcs',
        bucketName: 'test-bucket',
        projectId: 'test-project'
      };

      const provider = StorageFactory.createProvider(config);

      expect(provider).toBeInstanceOf(GoogleCloudStorageProvider);
    });

    it('should create AWSS3StorageProvider for s3 storage', () => {
      const config = {
        provider: 's3',
        bucketName: 'test-bucket',
        region: 'us-east-1',
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret'
      };

      const provider = StorageFactory.createProvider(config);

      expect(provider).toBeInstanceOf(AWSS3StorageProvider);
    });

    it('should throw error for unsupported provider', () => {
      const config = {
        provider: 'unsupported',
        path: './storage'
      };

      expect(() => {
        StorageFactory.createProvider(config);
      }).toThrow('Unsupported storage provider: unsupported');
    });

    it('should throw error for missing provider', () => {
      const config = {};

      expect(() => {
        StorageFactory.createProvider(config);
      }).toThrow('Storage provider not specified');
    });
  });
});
