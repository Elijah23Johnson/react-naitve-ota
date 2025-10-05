const GoogleCloudStorageProvider = require('./GoogleCloudStorageProvider');
const AWSS3StorageProvider = require('./AWSS3StorageProvider');
const LocalStorageProvider = require('./LocalStorageProvider');

class StorageFactory {
  static createProvider(providerType, config) {
    switch (providerType.toLowerCase()) {
      case 'google-cloud':
        return new GoogleCloudStorageProvider(config);
      case 'aws-s3':
        return new AWSS3StorageProvider(config);
      case 'local':
        return new LocalStorageProvider(config);
      default:
        throw new Error(`Unsupported storage provider: ${providerType}`);
    }
  }

  static getSupportedProviders() {
    return ['google-cloud', 'aws-s3', 'local'];
  }

  static validateConfig(providerType, config) {
    const requiredFields = {
      'google-cloud': ['projectId', 'bucketName'],
      'aws-s3': ['accessKeyId', 'secretAccessKey', 'region', 'bucketName'],
      'local': ['storagePath'],
    };

    const required = requiredFields[providerType.toLowerCase()];
    if (!required) {
      throw new Error(`Unknown provider type: ${providerType}`);
    }

    const missing = required.filter(field => !config[field]);
    if (missing.length > 0) {
      throw new Error(`Missing required configuration for ${providerType}: ${missing.join(', ')}`);
    }

    return true;
  }
}

module.exports = StorageFactory;
