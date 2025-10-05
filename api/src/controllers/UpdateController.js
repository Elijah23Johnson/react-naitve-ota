const StorageFactory = require('../storage/StorageFactory');
const config = require('../config');

class UpdateController {
  constructor() {
    this.storage = null;
    this.initializeStorage();
  }

  async initializeStorage() {
    try {
      this.storage = StorageFactory.createProvider(config.storageProvider, config.storageConfig);
      await this.storage.initialize();
      console.log(`Storage provider initialized: ${config.storageProvider}`);
    } catch (error) {
      console.error('Failed to initialize storage provider:', error);
      throw error;
    }
  }

  /**
   * Check for available updates
   */
  async checkForUpdate(req, res) {
    try {
      const { version, platform = 'ios' } = req.query;
      
      if (!version) {
        return res.status(400).json({
          error: 'Version parameter is required',
          available: false
        });
      }

      // Validate version format
      const versionRegex = /^\d+\.\d+\.\d+$/;
      if (!versionRegex.test(version)) {
        return res.status(400).json({
          error: 'Invalid version format. Expected format: x.y.z',
          available: false
        });
      }

      // Look for newer versions
      const availableVersions = await this.getAvailableVersions(platform);
      const newerVersion = this.findNewerVersion(version, availableVersions);

      if (!newerVersion) {
        return res.json({
          available: false,
          version: version,
          downloadUrl: '',
          changelog: '',
          forceUpdate: false
        });
      }

      // Get bundle metadata
      const bundlePath = this.getBundlePath(newerVersion, platform);
      const metadata = await this.storage.getMetadata(bundlePath);
      
      // Generate download URL (mobile module compatible)
      const downloadUrl = `${req.protocol}://${req.get('host')}/api/download/${newerVersion}?platform=${platform}`;

      res.json({
        available: true,
        version: newerVersion,
        downloadUrl: downloadUrl,
        changelog: metadata.metadata?.changelog || `Update to version ${newerVersion}`,
        forceUpdate: metadata.metadata?.forceUpdate || false,
        checksum: metadata.checksum || metadata.metadata?.checksum,
        size: metadata.size
      });

    } catch (error) {
      console.error('Error checking for updates:', error);
      res.status(500).json({
        error: 'Internal server error',
        available: false
      });
    }
  }

  /**
   * Download bundle (mobile module compatible)
   */
  async downloadBundle(req, res) {
    try {
      const { version } = req.params;
      const { platform = 'ios' } = req.query;
      
      const bundlePath = this.getBundlePath(version, platform);
      const exists = await this.storage.exists(bundlePath);
      
      if (!exists) {
        return res.status(404).json({
          error: 'Bundle not found',
          available: false
        });
      }

      // Get bundle data
      const bundleData = await this.storage.download(bundlePath);
      const metadata = await this.storage.getMetadata(bundlePath);
      
      // Set appropriate headers
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Content-Length', bundleData.length);
      res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
      
      if (metadata.checksum) {
        res.setHeader('X-Checksum', `sha256:${metadata.checksum}`);
      }
      
      if (metadata.etag) {
        res.setHeader('ETag', metadata.etag);
      }

      res.send(bundleData);

    } catch (error) {
      console.error('Error downloading bundle:', error);
      res.status(500).json({
        error: 'Internal server error',
        available: false
      });
    }
  }

  /**
   * Get bundle download URL (legacy admin endpoint)
   */
  async getBundle(req, res) {
    try {
      const { version, platform = 'ios' } = req.params;
      
      const bundlePath = this.getBundlePath(version, platform);
      const exists = await this.storage.exists(bundlePath);
      
      if (!exists) {
        return res.status(404).json({
          error: 'Bundle not found'
        });
      }

      // Get bundle data
      const bundleData = await this.storage.download(bundlePath);
      const metadata = await this.storage.getMetadata(bundlePath);
      
      // Set appropriate headers
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Content-Length', bundleData.length);
      res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
      
      if (metadata.checksum) {
        res.setHeader('X-Checksum', `sha256:${metadata.checksum}`);
      }
      
      if (metadata.etag) {
        res.setHeader('ETag', metadata.etag);
      }

      res.send(bundleData);

    } catch (error) {
      console.error('Error downloading bundle:', error);
      res.status(500).json({
        error: 'Internal server error'
      });
    }
  }

  /**
   * Upload a new bundle
   */
  async uploadBundle(req, res) {
    try {
      const { version, platform = 'ios', changelog, forceUpdate } = req.body;
      
      if (!req.file) {
        return res.status(400).json({
          error: 'Bundle file is required'
        });
      }

      const bundlePath = this.getBundlePath(version, platform);
      
      // Upload to storage
      const uploadUrl = await this.storage.upload(bundlePath, req.file.buffer, {
        contentType: 'application/javascript',
        platform,
        version,
        changelog: changelog || `Update to version ${version}`,
        forceUpdate: forceUpdate || false,
        uploadedAt: new Date().toISOString(),
        uploadedBy: req.user?.id || 'system'
      });

      res.json({
        success: true,
        version,
        platform,
        path: bundlePath,
        url: uploadUrl,
        size: req.file.size
      });

    } catch (error) {
      console.error('Error uploading bundle:', error);
      res.status(500).json({
        error: 'Internal server error'
      });
    }
  }

  /**
   * List available bundles
   */
  async listBundles(req, res) {
    try {
      const { platform, limit = 50, offset = 0 } = req.query;
      
      const bundles = await this.getAvailableVersions(platform);
      const paginatedBundles = bundles.slice(offset, offset + parseInt(limit));
      
      res.json({
        bundles: paginatedBundles,
        total: bundles.length,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

    } catch (error) {
      console.error('Error listing bundles:', error);
      res.status(500).json({
        error: 'Internal server error'
      });
    }
  }

  /**
   * Delete a bundle
   */
  async deleteBundle(req, res) {
    try {
      const { version, platform = 'ios' } = req.params;
      
      const bundlePath = this.getBundlePath(version, platform);
      const exists = await this.storage.exists(bundlePath);
      
      if (!exists) {
        return res.status(404).json({
          error: 'Bundle not found'
        });
      }

      const deleted = await this.storage.delete(bundlePath);
      
      if (deleted) {
        res.json({
          success: true,
          message: `Bundle ${version} for ${platform} deleted successfully`
        });
      } else {
        res.status(500).json({
          error: 'Failed to delete bundle'
        });
      }

    } catch (error) {
      console.error('Error deleting bundle:', error);
      res.status(500).json({
        error: 'Internal server error'
      });
    }
  }

  /**
   * Get health status
   */
  async health(req, res) {
    try {
      const availableVersions = await this.getAvailableVersions();
      
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        storage: config.storageProvider,
        availableVersions: availableVersions.length,
        versions: availableVersions.slice(0, 10) // Show first 10 versions
      });

    } catch (error) {
      console.error('Health check failed:', error);
      res.status(500).json({
        status: 'error',
        timestamp: new Date().toISOString(),
        error: error.message
      });
    }
  }

  // Helper methods

  async getAvailableVersions(platform = null) {
    try {
      const prefix = platform ? `bundles/${platform}/` : 'bundles/';
      const files = await this.storage.list(prefix);
      
      return files
        .filter(file => file.endsWith('.js'))
        .map(file => {
          const pathParts = file.split('/');
          const version = pathParts[pathParts.length - 1].replace('.js', '');
          return {
            version,
            platform: pathParts[1] || 'unknown',
            path: file
          };
        })
        .sort((a, b) => this.compareVersions(b.version, a.version)); // Sort by version descending

    } catch (error) {
      console.error('Error getting available versions:', error);
      return [];
    }
  }

  findNewerVersion(currentVersion, availableVersions) {
    for (const bundle of availableVersions) {
      if (this.compareVersions(bundle.version, currentVersion) > 0) {
        return bundle.version;
      }
    }
    return null;
  }

  compareVersions(version1, version2) {
    const v1Parts = version1.split('.').map(Number);
    const v2Parts = version2.split('.').map(Number);
    
    const maxLength = Math.max(v1Parts.length, v2Parts.length);
    
    for (let i = 0; i < maxLength; i++) {
      const v1Part = v1Parts[i] || 0;
      const v2Part = v2Parts[i] || 0;
      
      if (v1Part > v2Part) return 1;
      if (v1Part < v2Part) return -1;
    }
    
    return 0;
  }

  getBundlePath(version, platform) {
    return `bundles/${platform}/${version}.js`;
  }

  async getDownloadUrl(bundlePath) {
    try {
      // Try to get a signed URL first
      return await this.storage.getSignedUrl(bundlePath, 3600); // 1 hour expiry
    } catch (error) {
      // Fallback to public URL
      return this.storage.getPublicUrl(bundlePath);
    }
  }
}

module.exports = new UpdateController();
