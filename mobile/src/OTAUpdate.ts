import { NativeModules, Platform } from 'react-native';
import { 
  OTAConfig, 
  UpdateInfo, 
  DownloadResult, 
  InstallResult, 
  DownloadProgress,
  VersionInfo 
} from './types';
import { OTAError as OTAErrorClass } from './OTAError';
import { NetworkManager } from './NetworkManager';
import { FileManager } from './FileManager';
import { VersionManager } from './VersionManager';

const { RNReload } = NativeModules;

class OTAUpdateClass {
  private config: OTAConfig | null = null;
  private networkManager: NetworkManager | null = null;
  private autoCheckInterval: NodeJS.Timeout | null = null;
  private isDownloading = false;
  private isInstalling = false;

  /**
   * Configure the OTA update module
   */
  configure(config: OTAConfig): void {
    try {
      // Validate required configuration
      if (!config.updateUrl) {
        throw OTAErrorClass.configError('updateUrl is required');
      }
      if (!config.bundleUrl) {
        throw OTAErrorClass.configError('bundleUrl is required');
      }
      if (!config.currentVersion) {
        throw OTAErrorClass.configError('currentVersion is required');
      }

      // Validate version format
      VersionManager.validateVersion(config.currentVersion);

      // Set default values
      this.config = {
        checkInterval: 300000, // 5 minutes
        autoDownload: false,
        autoInstall: false,
        retryAttempts: 3,
        retryDelay: 5000,
        headers: {},
        ...config,
      };

      this.networkManager = new NetworkManager(this.config);
      
      // Initialize file manager
      FileManager.initialize().catch(error => {
        this.handleError(OTAErrorClass.installError('Failed to initialize file manager', error));
      });

    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      throw error;
    }
  }

  /**
   * Check for available updates
   */
  async checkForUpdate(): Promise<UpdateInfo> {
    if (!this.config || !this.networkManager) {
      throw OTAErrorClass.configError('OTA module not configured. Call configure() first.');
    }

    try {
      const updateInfo = await this.networkManager.checkForUpdate();
      
      // Validate version if update is available
      if (updateInfo.available) {
        VersionManager.validateVersion(updateInfo.version);
        
        // Check if the new version is actually newer
        if (!VersionManager.isNewerVersion(this.config.currentVersion, updateInfo.version)) {
          return {
            ...updateInfo,
            available: false,
          };
        }
      }

      return updateInfo;
    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      throw error;
    }
  }

  /**
   * Download the latest update
   */
  async downloadUpdate(): Promise<DownloadResult> {
    if (!this.config || !this.networkManager) {
      throw OTAErrorClass.configError('OTA module not configured. Call configure() first.');
    }

    if (this.isDownloading) {
      throw OTAErrorClass.downloadError('Download already in progress');
    }

    this.isDownloading = true;

    try {
      // First check for updates
      const updateInfo = await this.checkForUpdate();
      
      if (!updateInfo.available) {
        return { success: false, error: 'No update available' };
      }

      // Download the bundle
      const bundleData = await this.networkManager.downloadBundle(
        updateInfo.downloadUrl,
        this.config.onProgress
      );

      // Save the bundle
      const bundlePath = await FileManager.saveBundle(bundleData, updateInfo.version);

      return { success: true, path: bundlePath };
    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      return { success: false, error: error.message };
    } finally {
      this.isDownloading = false;
    }
  }

  /**
   * Install the downloaded update
   */
  async installUpdate(): Promise<InstallResult> {
    if (!this.config) {
      throw OTAErrorClass.configError('OTA module not configured. Call configure() first.');
    }

    if (this.isInstalling) {
      throw OTAErrorClass.installError('Installation already in progress');
    }

    this.isInstalling = true;

    try {
      // Get the latest available version
      const updateInfo = await this.checkForUpdate();
      
      if (!updateInfo.available) {
        return { success: false, error: 'No update available to install' };
      }

      // Install the bundle
      await FileManager.installBundle(updateInfo.version);

      // Reload the app
      await this.reloadApp();

      return { success: true };
    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      return { success: false, error: error.message };
    } finally {
      this.isInstalling = false;
    }
  }

  /**
   * Start automatic update checking
   */
  startAutoCheck(): void {
    if (!this.config) {
      throw OTAErrorClass.configError('OTA module not configured. Call configure() first.');
    }

    if (this.autoCheckInterval) {
      return; // Already running
    }

    this.autoCheckInterval = setInterval(async () => {
      try {
        const updateInfo = await this.checkForUpdate();
        
        if (updateInfo.available && this.config!.autoDownload) {
          const downloadResult = await this.downloadUpdate();
          
          if (downloadResult.success && this.config!.autoInstall) {
            await this.installUpdate();
          }
        }
      } catch (error) {
        this.handleError(OTAErrorClass.fromError(error));
      }
    }, this.config.checkInterval);
  }

  /**
   * Stop automatic update checking
   */
  stopAutoCheck(): void {
    if (this.autoCheckInterval) {
      clearInterval(this.autoCheckInterval);
      this.autoCheckInterval = null;
    }
  }

  /**
   * Get current app version
   */
  async getCurrentVersion(): Promise<string> {
    if (!this.config) {
      throw OTAErrorClass.configError('OTA module not configured. Call configure() first.');
    }

    return this.config.currentVersion;
  }

  /**
   * Get version information
   */
  async getVersionInfo(): Promise<VersionInfo> {
    if (!this.config) {
      throw OTAErrorClass.configError('OTA module not configured. Call configure() first.');
    }

    try {
      const updateInfo = await this.checkForUpdate();
      
      return {
        current: this.config.currentVersion,
        latest: updateInfo.available ? updateInfo.version : undefined,
        updateAvailable: updateInfo.available,
      };
    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      throw error;
    }
  }

  /**
   * Rollback to previous version
   */
  async rollback(): Promise<InstallResult> {
    try {
      await FileManager.rollback();
      await this.reloadApp();
      return { success: true };
    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      return { success: false, error: error.message };
    }
  }

  /**
   * Get available versions
   */
  async getAvailableVersions(): Promise<string[]> {
    try {
      return await FileManager.getAvailableVersions();
    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      throw error;
    }
  }

  /**
   * Check if an update is available without downloading
   */
  async isUpdateAvailable(): Promise<boolean> {
    try {
      const updateInfo = await this.checkForUpdate();
      return updateInfo.available;
    } catch (error) {
      this.handleError(OTAErrorClass.fromError(error));
      return false;
    }
  }

  /**
   * Reload the app
   */
  private async reloadApp(): Promise<void> {
    try {
      if (Platform.OS === 'ios' && RNReload) {
        RNReload.reload();
      } else if (Platform.OS === 'android' && RNReload) {
        RNReload.reload();
      } else {
        // Fallback: restart the app
        const { RNRestart } = NativeModules;
        if (RNRestart) {
          RNRestart.Restart();
        } else {
          throw OTAErrorClass.installError('No reload method available');
        }
      }
    } catch (error) {
      throw OTAErrorClass.installError('Failed to reload app', error);
    }
  }

  /**
   * Handle errors
   */
  private handleError(error: OTAErrorClass): void {
    if (this.config?.onError) {
      this.config.onError({
        code: error.code,
        message: error.message,
        details: error.details,
      });
    }
  }
}

// Export singleton instance
const OTAUpdate = new OTAUpdateClass();
export default OTAUpdate;
