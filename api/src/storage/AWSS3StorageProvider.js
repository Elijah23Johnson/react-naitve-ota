const AWS = require('aws-sdk');
const StorageProvider = require('./StorageProvider');

class AWSS3StorageProvider extends StorageProvider {
  constructor(config) {
    super(config);
    this.s3 = null;
    this.bucketName = config.bucketName;
  }

  async initialize() {
    try {
      // Configure AWS SDK
      AWS.config.update({
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
        region: this.config.region,
      });

      this.s3 = new AWS.S3({
        apiVersion: '2006-03-01',
        signatureVersion: 'v4',
      });

      // Test connection by checking if bucket exists
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
      
      console.log(`AWS S3 initialized with bucket: ${this.bucketName}`);
    } catch (error) {
      console.error('Failed to initialize AWS S3:', error);
      throw error;
    }
  }

  async exists(filePath) {
    try {
      await this.s3.headObject({
        Bucket: this.bucketName,
        Key: filePath,
      }).promise();
      return true;
    } catch (error) {
      if (error.statusCode === 404) {
        return false;
      }
      console.error(`Error checking if file exists: ${filePath}`, error);
      return false;
    }
  }

  async getMetadata(filePath) {
    try {
      const result = await this.s3.headObject({
        Bucket: this.bucketName,
        Key: filePath,
      }).promise();

      return {
        size: result.ContentLength,
        contentType: result.ContentType,
        lastModified: result.LastModified,
        etag: result.ETag,
        checksum: result.Metadata?.checksum || null,
      };
    } catch (error) {
      console.error(`Error getting metadata for file: ${filePath}`, error);
      throw error;
    }
  }

  async download(filePath) {
    try {
      const result = await this.s3.getObject({
        Bucket: this.bucketName,
        Key: filePath,
      }).promise();

      return result.Body;
    } catch (error) {
      console.error(`Error downloading file: ${filePath}`, error);
      throw error;
    }
  }

  async upload(filePath, data, metadata = {}) {
    try {
      const uploadParams = {
        Bucket: this.bucketName,
        Key: filePath,
        Body: data,
        ContentType: metadata.contentType || 'application/octet-stream',
        Metadata: {
          ...metadata,
          uploadedAt: new Date().toISOString(),
          checksum: this.calculateChecksum(data),
        },
        ServerSideEncryption: 'AES256',
      };

      // Add ACL if public access is requested
      if (metadata.public) {
        uploadParams.ACL = 'public-read';
      }

      const result = await this.s3.upload(uploadParams).promise();
      
      return result.Location;
    } catch (error) {
      console.error(`Error uploading file: ${filePath}`, error);
      throw error;
    }
  }

  async delete(filePath) {
    try {
      await this.s3.deleteObject({
        Bucket: this.bucketName,
        Key: filePath,
      }).promise();
      return true;
    } catch (error) {
      console.error(`Error deleting file: ${filePath}`, error);
      return false;
    }
  }

  async list(prefix = '') {
    try {
      const params = {
        Bucket: this.bucketName,
        Prefix: prefix,
        Delimiter: '/',
      };

      const result = await this.s3.listObjectsV2(params).promise();
      
      return result.Contents.map(item => ({
        name: item.Key,
        size: item.Size,
        contentType: item.ContentType,
        lastModified: item.LastModified,
        etag: item.ETag,
      }));
    } catch (error) {
      console.error(`Error listing files with prefix: ${prefix}`, error);
      throw error;
    }
  }

  async getSignedUrl(filePath, expiresIn = 3600) {
    try {
      const params = {
        Bucket: this.bucketName,
        Key: filePath,
        Expires: expiresIn,
      };

      const signedUrl = this.s3.getSignedUrl('getObject', params);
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
    return `https://${this.bucketName}.s3.${this.config.region}.amazonaws.com/${filePath}`;
  }
}

module.exports = AWSS3StorageProvider;
