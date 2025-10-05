/**
 * Abstract base class for storage providers
 */
class StorageProvider {
  constructor(config) {
    this.config = config;
  }

  /**
   * Initialize the storage provider
   * @returns {Promise<void>}
   */
  async initialize() {
    throw new Error('initialize() method must be implemented');
  }

  /**
   * Check if a file exists
   * @param {string} filePath - Path to the file
   * @returns {Promise<boolean>}
   */
  async exists(filePath) {
    throw new Error('exists() method must be implemented');
  }

  /**
   * Get file metadata
   * @param {string} filePath - Path to the file
   * @returns {Promise<Object>}
   */
  async getMetadata(filePath) {
    throw new Error('getMetadata() method must be implemented');
  }

  /**
   * Download a file
   * @param {string} filePath - Path to the file
   * @returns {Promise<Buffer>}
   */
  async download(filePath) {
    throw new Error('download() method must be implemented');
  }

  /**
   * Upload a file
   * @param {string} filePath - Path to upload to
   * @param {Buffer} data - File data
   * @param {Object} metadata - File metadata
   * @returns {Promise<string>} - URL of uploaded file
   */
  async upload(filePath, data, metadata = {}) {
    throw new Error('upload() method must be implemented');
  }

  /**
   * Delete a file
   * @param {string} filePath - Path to the file
   * @returns {Promise<boolean>}
   */
  async delete(filePath) {
    throw new Error('delete() method must be implemented');
  }

  /**
   * List files in a directory
   * @param {string} prefix - Directory prefix
   * @returns {Promise<Array>}
   */
  async list(prefix = '') {
    throw new Error('list() method must be implemented');
  }

  /**
   * Get a signed URL for direct access
   * @param {string} filePath - Path to the file
   * @param {number} expiresIn - Expiration time in seconds
   * @returns {Promise<string>}
   */
  async getSignedUrl(filePath, expiresIn = 3600) {
    throw new Error('getSignedUrl() method must be implemented');
  }

  /**
   * Calculate file checksum
   * @param {Buffer} data - File data
   * @returns {string}
   */
  calculateChecksum(data) {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(data).digest('hex');
  }
}

module.exports = StorageProvider;
