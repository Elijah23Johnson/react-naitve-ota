const { Storage } = require('@google-cloud/storage');
const StorageProvider = require('./StorageProvider');

class GoogleCloudStorageProvider extends StorageProvider {
  constructor(config) {
    super(config);
    this.storage = null;
    this.bucket = null;
  }

  async initialize() {
    try {
      // Initialize Google Cloud Storage client
      const storageConfig = {
        projectId: this.config.projectId,
      };

      // Add key file if provided
      if (this.config.keyFile) {
        storageConfig.keyFilename = this.config.keyFile;
      }

      // Add credentials if provided directly
      if (this.config.credentials) {
        storageConfig.credentials = this.config.credentials;
      }

      this.storage = new Storage(storageConfig);
      this.bucket = this.storage.bucket(this.config.bucketName);

      // Test connection
      const [exists] = await this.bucket.exists();
      if (!exists) {
        throw new Error(`Bucket ${this.config.bucketName} does not exist or is not accessible`);
      }

      console.log(`Google Cloud Storage initialized with bucket: ${this.config.bucketName}`);
    } catch (error) {
      console.error('Failed to initialize Google Cloud Storage:', error);
      throw error;
    }
  }

  async exists(filePath) {
    try {
      const file = this.bucket.file(filePath);
      const [exists] = await file.exists();
      return exists;
    } catch (error) {
      console.error(`Error checking if file exists: ${filePath}`, error);
      return false;
    }
  }

  async getMetadata(filePath) {
    try {
      const file = this.bucket.file(filePath);
      const [metadata] = await file.getMetadata();
      return {
        size: parseInt(metadata.size),
        contentType: metadata.contentType,
        lastModified: new Date(metadata.updated),
        etag: metadata.etag,
        checksum: metadata.md5Hash ? Buffer.from(metadata.md5Hash, 'base64').toString('hex') : null,
      };
    } catch (error) {
      console.error(`Error getting metadata for file: ${filePath}`, error);
      throw error;
    }
  }

  async download(filePath) {
    try {
      const file = this.bucket.file(filePath);
      const [data] = await file.download();
      return data;
    } catch (error) {
      console.error(`Error downloading file: ${filePath}`, error);
      throw error;
    }
  }

  async upload(filePath, data, metadata = {}) {
    try {
      const file = this.bucket.file(filePath);
      
      const uploadOptions = {
        metadata: {
          contentType: metadata.contentType || 'application/octet-stream',
          metadata: {
            ...metadata,
            uploadedAt: new Date().toISOString(),
            checksum: this.calculateChecksum(data),
          },
        },
        resumable: true,
        validation: 'crc32c',
      };

      await file.save(data, uploadOptions);
      
      // Make file publicly readable if specified
      if (metadata.public) {
        await file.makePublic();
      }

      // Return the public URL
      return `https://storage.googleapis.com/${this.config.bucketName}/${filePath}`;
    } catch (error) {
      console.error(`Error uploading file: ${filePath}`, error);
      throw error;
    }
  }

  async delete(filePath) {
    try {
      const file = this.bucket.file(filePath);
      await file.delete();
      return true;
    } catch (error) {
      console.error(`Error deleting file: ${filePath}`, error);
      return false;
    }
  }

  async list(prefix = '') {
    try {
      const [files] = await this.bucket.getFiles({
        prefix,
        delimiter: '/',
      });

      return files.map(file => ({
        name: file.name,
        size: parseInt(file.metadata.size),
        contentType: file.metadata.contentType,
        lastModified: new Date(file.metadata.updated),
        etag: file.metadata.etag,
      }));
    } catch (error) {
      console.error(`Error listing files with prefix: ${prefix}`, error);
      throw error;
    }
  }

  async getSignedUrl(filePath, expiresIn = 3600) {
    try {
      const file = this.bucket.file(filePath);
      const [signedUrl] = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + (expiresIn * 1000),
      });
      return signedUrl;
    } catch (error) {
      console.error(`Error generating signed URL for file: ${filePath}`, error);
      throw error;
    }
  }

  /**
   * Get public URL for a file
   * @param {string} filePath - Path to the file
   * @returns {string}
   */
  getPublicUrl(filePath) {
    return `https://storage.googleapis.com/${this.config.bucketName}/${filePath}`;
  }
}

module.exports = GoogleCloudStorageProvider;
