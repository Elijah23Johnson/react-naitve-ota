const fs = require('fs').promises;
const path = require('path');
const StorageProvider = require('./StorageProvider');

class LocalStorageProvider extends StorageProvider {
  constructor(config) {
    super(config);
    this.storagePath = config.storagePath || './storage';
  }

  async initialize() {
    try {
      // Create storage directory if it doesn't exist
      await fs.mkdir(this.storagePath, { recursive: true });
      console.log(`Local storage initialized at: ${this.storagePath}`);
    } catch (error) {
      console.error('Failed to initialize local storage:', error);
      throw error;
    }
  }

  async exists(filePath) {
    try {
      const fullPath = path.join(this.storagePath, filePath);
      await fs.access(fullPath);
      return true;
    } catch (error) {
      return false;
    }
  }

  async getMetadata(filePath) {
    try {
      const fullPath = path.join(this.storagePath, filePath);
      const stats = await fs.stat(fullPath);
      
      return {
        size: stats.size,
        contentType: this.getContentType(filePath),
        lastModified: stats.mtime,
        etag: `"${stats.mtime.getTime()}-${stats.size}"`,
        checksum: null, // Would need to calculate separately
      };
    } catch (error) {
      console.error(`Error getting metadata for file: ${filePath}`, error);
      throw error;
    }
  }

  async download(filePath) {
    try {
      const fullPath = path.join(this.storagePath, filePath);
      const data = await fs.readFile(fullPath);
      return data;
    } catch (error) {
      console.error(`Error downloading file: ${filePath}`, error);
      throw error;
    }
  }

  async upload(filePath, data, metadata = {}) {
    try {
      const fullPath = path.join(this.storagePath, filePath);
      
      // Create directory if it doesn't exist
      const dir = path.dirname(fullPath);
      await fs.mkdir(dir, { recursive: true });
      
      // Write file
      await fs.writeFile(fullPath, data);
      
      // Create metadata file if specified
      if (Object.keys(metadata).length > 0) {
        const metadataPath = `${fullPath}.meta`;
        await fs.writeFile(metadataPath, JSON.stringify({
          ...metadata,
          uploadedAt: new Date().toISOString(),
          checksum: this.calculateChecksum(data),
        }, null, 2));
      }

      // Return local file URL (for development)
      return `file://${fullPath}`;
    } catch (error) {
      console.error(`Error uploading file: ${filePath}`, error);
      throw error;
    }
  }

  async delete(filePath) {
    try {
      const fullPath = path.join(this.storagePath, filePath);
      await fs.unlink(fullPath);
      
      // Also delete metadata file if it exists
      const metadataPath = `${fullPath}.meta`;
      try {
        await fs.unlink(metadataPath);
      } catch (error) {
        // Metadata file doesn't exist, ignore
      }
      
      return true;
    } catch (error) {
      console.error(`Error deleting file: ${filePath}`, error);
      return false;
    }
  }

  async list(prefix = '') {
    try {
      const fullPath = path.join(this.storagePath, prefix);
      const items = await fs.readdir(fullPath, { withFileTypes: true });
      
      const files = [];
      
      for (const item of items) {
        const itemPath = path.join(fullPath, item.name);
        const relativePath = path.relative(this.storagePath, itemPath);
        
        if (item.isFile() && !item.name.endsWith('.meta')) {
          const stats = await fs.stat(itemPath);
          files.push({
            name: relativePath,
            size: stats.size,
            contentType: this.getContentType(item.name),
            lastModified: stats.mtime,
            etag: `"${stats.mtime.getTime()}-${stats.size}"`,
          });
        }
      }
      
      return files;
    } catch (error) {
      console.error(`Error listing files with prefix: ${prefix}`, error);
      throw error;
    }
  }

  async getSignedUrl(filePath, expiresIn = 3600) {
    // For local storage, we can't generate signed URLs
    // Return the file path instead
    const fullPath = path.join(this.storagePath, filePath);
    return `file://${fullPath}`;
  }

  /**
   * Get public URL for a file (for local development)
   * @param {string} filePath - Path to the file
   * @returns {string}
   */
  getPublicUrl(filePath) {
    const fullPath = path.join(this.storagePath, filePath);
    return `file://${fullPath}`;
  }

  /**
   * Get content type based on file extension
   * @param {string} filePath - Path to the file
   * @returns {string}
   */
  getContentType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.js': 'application/javascript',
      '.json': 'application/json',
      '.txt': 'text/plain',
      '.html': 'text/html',
      '.css': 'text/css',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
  }
}

module.exports = LocalStorageProvider;
