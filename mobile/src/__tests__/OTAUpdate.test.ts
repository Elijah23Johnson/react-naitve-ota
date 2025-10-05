import OTAUpdate from '../OTAUpdate';
import { OTAConfig, UpdateInfo } from '../types';
import { NetworkManager } from '../NetworkManager';
import { FileManager } from '../FileManager';
import { VersionManager } from '../VersionManager';

// Mock dependencies
jest.mock('../NetworkManager');
jest.mock('../FileManager');
jest.mock('../VersionManager');

const MockedNetworkManager = NetworkManager as jest.MockedClass<typeof NetworkManager>;
const MockedFileManager = FileManager as jest.Mocked<typeof FileManager>;
const MockedVersionManager = VersionManager as jest.Mocked<typeof VersionManager>;

describe('OTAUpdate', () => {
  let mockNetworkManager: jest.Mocked<NetworkManager>;
  let config: OTAConfig;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockNetworkManager = {
      checkForUpdate: jest.fn(),
      downloadBundle: jest.fn()
    } as any;
    
    MockedNetworkManager.mockImplementation(() => mockNetworkManager);
    MockedFileManager.initialize = jest.fn().mockResolvedValue(undefined);
    MockedVersionManager.validateVersion = jest.fn();
    MockedVersionManager.isNewerVersion = jest.fn().mockReturnValue(true);

    config = {
      updateUrl: 'https://api.example.com/check-update',
      bundleUrl: 'https://cdn.example.com/bundles',
      currentVersion: '1.0.0'
    };
  });

  describe('configure', () => {
    it('should configure successfully with valid config', () => {
      expect(() => OTAUpdate.configure(config)).not.toThrow();
      expect(MockedVersionManager.validateVersion).toHaveBeenCalledWith('1.0.0');
      expect(MockedNetworkManager).toHaveBeenCalledWith(config);
    });

    it('should throw error for missing updateUrl', () => {
      const invalidConfig = { ...config, updateUrl: '' };
      
      expect(() => OTAUpdate.configure(invalidConfig)).toThrow();
    });

    it('should throw error for missing bundleUrl', () => {
      const invalidConfig = { ...config, bundleUrl: '' };
      
      expect(() => OTAUpdate.configure(invalidConfig)).toThrow();
    });

    it('should throw error for missing currentVersion', () => {
      const invalidConfig = { ...config, currentVersion: '' };
      
      expect(() => OTAUpdate.configure(invalidConfig)).toThrow();
    });

    it('should throw error for invalid version format', () => {
      MockedVersionManager.validateVersion.mockImplementation(() => {
        throw new Error('Invalid version');
      });
      
      expect(() => OTAUpdate.configure(config)).toThrow();
    });

    it('should set default values', () => {
      OTAUpdate.configure(config);
      
      // Should not throw and should use defaults
      expect(MockedNetworkManager).toHaveBeenCalledWith(
        expect.objectContaining({
          checkInterval: 300000,
          autoDownload: false,
          autoInstall: false,
          retryAttempts: 3,
          retryDelay: 5000,
          headers: {}
        })
      );
    });
  });

  describe('checkForUpdate', () => {
    beforeEach(() => {
      OTAUpdate.configure(config);
    });

    it('should throw error if not configured', async () => {
      // Create new instance without configuration
      const newOTAUpdate = new (OTAUpdate as any).constructor();
      
      await expect(newOTAUpdate.checkForUpdate()).rejects.toThrow();
    });

    it('should return update info when update is available', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);

      const result = await OTAUpdate.checkForUpdate();

      expect(result).toEqual(updateInfo);
      expect(MockedVersionManager.validateVersion).toHaveBeenCalledWith('1.0.1');
      expect(MockedVersionManager.isNewerVersion).toHaveBeenCalledWith('1.0.0', '1.0.1');
    });

    it('should return available false if version is not newer', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      MockedVersionManager.isNewerVersion.mockReturnValue(false);
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);

      const result = await OTAUpdate.checkForUpdate();

      expect(result.available).toBe(false);
    });

    it('should handle errors', async () => {
      const error = new Error('Network error');
      mockNetworkManager.checkForUpdate.mockRejectedValue(error);

      await expect(OTAUpdate.checkForUpdate()).rejects.toThrow();
    });
  });

  describe('downloadUpdate', () => {
    beforeEach(() => {
      OTAUpdate.configure(config);
    });

    it('should download update successfully', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);
      mockNetworkManager.downloadBundle.mockResolvedValue('base64data');
      MockedFileManager.saveBundle.mockResolvedValue('/path/to/bundle');

      const result = await OTAUpdate.downloadUpdate();

      expect(result.success).toBe(true);
      expect(result.path).toBe('/path/to/bundle');
    });

    it('should return error if no update available', async () => {
      const updateInfo: UpdateInfo = {
        available: false,
        version: '1.0.0',
        downloadUrl: ''
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);

      const result = await OTAUpdate.downloadUpdate();

      expect(result.success).toBe(false);
      expect(result.error).toBe('No update available');
    });

    it('should handle download errors', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);
      mockNetworkManager.downloadBundle.mockRejectedValue(new Error('Download failed'));

      const result = await OTAUpdate.downloadUpdate();

      expect(result.success).toBe(false);
      expect(result.error).toBe('Download failed');
    });

    it('should prevent concurrent downloads', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);
      mockNetworkManager.downloadBundle.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve('data'), 100))
      );

      // Start two downloads concurrently
      const promise1 = OTAUpdate.downloadUpdate();
      const promise2 = OTAUpdate.downloadUpdate();

      await expect(promise2).rejects.toThrow();
    });
  });

  describe('installUpdate', () => {
    beforeEach(() => {
      OTAUpdate.configure(config);
    });

    it('should install update successfully', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);
      MockedFileManager.installBundle.mockResolvedValue(undefined);

      const result = await OTAUpdate.installUpdate();

      expect(result.success).toBe(true);
      expect(MockedFileManager.installBundle).toHaveBeenCalledWith('1.0.1');
    });

    it('should return error if no update available', async () => {
      const updateInfo: UpdateInfo = {
        available: false,
        version: '1.0.0',
        downloadUrl: ''
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);

      const result = await OTAUpdate.installUpdate();

      expect(result.success).toBe(false);
      expect(result.error).toBe('No update available to install');
    });

    it('should handle installation errors', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);
      MockedFileManager.installBundle.mockRejectedValue(new Error('Install failed'));

      const result = await OTAUpdate.installUpdate();

      expect(result.success).toBe(false);
      expect(result.error).toBe('Install failed');
    });
  });

  describe('auto check functionality', () => {
    beforeEach(() => {
      OTAUpdate.configure(config);
    });

    it('should start auto check', () => {
      jest.useFakeTimers();
      
      OTAUpdate.startAutoCheck();
      
      // Should not throw
      expect(() => OTAUpdate.startAutoCheck()).not.toThrow();
      
      jest.useRealTimers();
    });

    it('should stop auto check', () => {
      OTAUpdate.startAutoCheck();
      OTAUpdate.stopAutoCheck();
      
      // Should not throw
      expect(() => OTAUpdate.stopAutoCheck()).not.toThrow();
    });
  });

  describe('utility methods', () => {
    beforeEach(() => {
      OTAUpdate.configure(config);
    });

    it('should get current version', async () => {
      const version = await OTAUpdate.getCurrentVersion();
      expect(version).toBe('1.0.0');
    });

    it('should get version info', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);

      const result = await OTAUpdate.getVersionInfo();

      expect(result).toEqual({
        current: '1.0.0',
        latest: '1.0.1',
        updateAvailable: true
      });
    });

    it('should get available versions', async () => {
      const versions = ['1.0.0', '1.0.1'];
      MockedFileManager.getAvailableVersions.mockResolvedValue(versions);

      const result = await OTAUpdate.getAvailableVersions();

      expect(result).toEqual(versions);
    });

    it('should check if update is available', async () => {
      const updateInfo: UpdateInfo = {
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
      };
      
      mockNetworkManager.checkForUpdate.mockResolvedValue(updateInfo);

      const result = await OTAUpdate.isUpdateAvailable();

      expect(result).toBe(true);
    });

    it('should rollback', async () => {
      MockedFileManager.rollback.mockResolvedValue(undefined);

      const result = await OTAUpdate.rollback();

      expect(result.success).toBe(true);
    });
  });
});
