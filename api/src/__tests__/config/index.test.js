const { config } = require('../config/index');

describe('Configuration', () => {
  beforeEach(() => {
    // Reset environment variables
    delete process.env.PORT;
    delete process.env.STORAGE_PROVIDER;
    delete process.env.LOCAL_STORAGE_PATH;
    delete process.env.GCS_BUCKET_NAME;
    delete process.env.GCS_PROJECT_ID;
    delete process.env.AWS_S3_BUCKET_NAME;
    delete process.env.AWS_REGION;
    delete process.env.AWS_ACCESS_KEY_ID;
    delete process.env.AWS_SECRET_ACCESS_KEY;
    delete process.env.JWT_SECRET;
    delete process.env.API_KEY;
  });

  it('should have default values', () => {
    expect(config.port).toBe(3000);
    expect(config.storage.provider).toBe('local');
    expect(config.storage.local.path).toBe('./storage');
    expect(config.auth.jwtSecret).toBe('your-secret-key');
    expect(config.auth.apiKey).toBe('your-api-key');
  });

  it('should load values from environment variables', () => {
    process.env.PORT = '8080';
    process.env.STORAGE_PROVIDER = 'gcs';
    process.env.GCS_BUCKET_NAME = 'test-bucket';
    process.env.GCS_PROJECT_ID = 'test-project';
    process.env.JWT_SECRET = 'test-secret';
    process.env.API_KEY = 'test-key';

    // Re-require to get updated config
    delete require.cache[require.resolve('../config/index')];
    const { config: updatedConfig } = require('../config/index');

    expect(updatedConfig.port).toBe(8080);
    expect(updatedConfig.storage.provider).toBe('gcs');
    expect(updatedConfig.storage.gcs.bucketName).toBe('test-bucket');
    expect(updatedConfig.storage.gcs.projectId).toBe('test-project');
    expect(updatedConfig.auth.jwtSecret).toBe('test-secret');
    expect(updatedConfig.auth.apiKey).toBe('test-key');
  });

  it('should handle AWS S3 configuration', () => {
    process.env.STORAGE_PROVIDER = 's3';
    process.env.AWS_S3_BUCKET_NAME = 'test-bucket';
    process.env.AWS_REGION = 'us-east-1';
    process.env.AWS_ACCESS_KEY_ID = 'test-key';
    process.env.AWS_SECRET_ACCESS_KEY = 'test-secret';

    // Re-require to get updated config
    delete require.cache[require.resolve('../config/index')];
    const { config: updatedConfig } = require('../config/index');

    expect(updatedConfig.storage.provider).toBe('s3');
    expect(updatedConfig.storage.s3.bucketName).toBe('test-bucket');
    expect(updatedConfig.storage.s3.region).toBe('us-east-1');
    expect(updatedConfig.storage.s3.accessKeyId).toBe('test-key');
    expect(updatedConfig.storage.s3.secretAccessKey).toBe('test-secret');
  });

  it('should handle local storage configuration', () => {
    process.env.STORAGE_PROVIDER = 'local';
    process.env.LOCAL_STORAGE_PATH = '/custom/path';

    // Re-require to get updated config
    delete require.cache[require.resolve('../config/index')];
    const { config: updatedConfig } = require('../config/index');

    expect(updatedConfig.storage.provider).toBe('local');
    expect(updatedConfig.storage.local.path).toBe('/custom/path');
  });
});
