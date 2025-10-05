import { FileManager } from '../FileManager';
import RNFS from 'react-native-fs';
import { OTAError } from '../OTAError';

// Mock RNFS
jest.mock('react-native-fs');

describe('FileManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initialize', () => {
    it('should create bundle directory if it does not exist', async () => {
      (RNFS.exists as jest.Mock).mockResolvedValue(false);
      (RNFS.mkdir as jest.Mock).mockResolvedValue(undefined);

      await FileManager.initialize();

      expect(RNFS.exists).toHaveBeenCalledWith(expect.stringContaining('ota_bundles'));
      expect(RNFS.mkdir).toHaveBeenCalledWith(expect.stringContaining('ota_bundles'));
    });

    it('should not create directory if it already exists', async () => {
      (RNFS.exists as jest.Mock).mockResolvedValue(true);

      await FileManager.initialize();

      expect(RNFS.exists).toHaveBeenCalledWith(expect.stringContaining('ota_bundles'));
      expect(RNFS.mkdir).not.toHaveBeenCalled();
    });

    it('should throw error if directory creation fails', async () => {
      (RNFS.exists as jest.Mock).mockResolvedValue(false);
      (RNFS.mkdir as jest.Mock).mockRejectedValue(new Error('Permission denied'));

      await expect(FileManager.initialize()).rejects.toThrow(OTAError);
    });
  });

  describe('saveBundle', () => {
    it('should save bundle data to file', async () => {
      const bundleData = 'dGVzdCBkYXRh'; // base64 for 'test data'
      const version = '1.0.1';
      
      (RNFS.exists as jest.Mock).mockResolvedValue(true);
      (RNFS.writeFile as jest.Mock).mockResolvedValue(undefined);

      const result = await FileManager.saveBundle(bundleData, version);

      expect(RNFS.writeFile).toHaveBeenCalledWith(
        expect.stringContaining(`${version}.bundle`),
        expect.any(String),
        'utf8'
      );
      expect(result).toContain(`${version}.bundle`);
    });

    it('should throw error if save fails', async () => {
      const bundleData = 'dGVzdCBkYXRh';
      const version = '1.0.1';
      
      (RNFS.exists as jest.Mock).mockResolvedValue(true);
      (RNFS.writeFile as jest.Mock).mockRejectedValue(new Error('Write failed'));

      await expect(FileManager.saveBundle(bundleData, version)).rejects.toThrow(OTAError);
    });
  });

  describe('installBundle', () => {
    it('should install bundle successfully', async () => {
      const version = '1.0.1';
      
      (RNFS.exists as jest.Mock)
        .mockResolvedValueOnce(true) // bundle exists
        .mockResolvedValueOnce(false); // current bundle doesn't exist
      (RNFS.moveFile as jest.Mock).mockResolvedValue(undefined);

      await FileManager.installBundle(version);

      expect(RNFS.moveFile).toHaveBeenCalledWith(
        expect.stringContaining(`${version}.bundle`),
        expect.stringContaining('current.bundle')
      );
    });

    it('should backup current bundle before installing new one', async () => {
      const version = '1.0.1';
      
      (RNFS.exists as jest.Mock)
        .mockResolvedValueOnce(true) // bundle exists
        .mockResolvedValueOnce(true); // current bundle exists
      (RNFS.moveFile as jest.Mock).mockResolvedValue(undefined);

      await FileManager.installBundle(version);

      expect(RNFS.moveFile).toHaveBeenCalledWith(
        expect.stringContaining('current.bundle'),
        expect.stringContaining('backup.bundle')
      );
    });

    it('should throw error if bundle does not exist', async () => {
      const version = '1.0.1';
      
      (RNFS.exists as jest.Mock).mockResolvedValue(false);

      await expect(FileManager.installBundle(version)).rejects.toThrow(OTAError);
    });
  });

  describe('getCurrentBundlePath', () => {
    it('should return path if current bundle exists', async () => {
      (RNFS.exists as jest.Mock).mockResolvedValue(true);

      const result = await FileManager.getCurrentBundlePath();

      expect(result).toContain('current.bundle');
    });

    it('should return null if current bundle does not exist', async () => {
      (RNFS.exists as jest.Mock).mockResolvedValue(false);

      const result = await FileManager.getCurrentBundlePath();

      expect(result).toBeNull();
    });
  });

  describe('rollback', () => {
    it('should rollback to backup bundle', async () => {
      (RNFS.exists as jest.Mock)
        .mockResolvedValueOnce(true) // backup exists
        .mockResolvedValueOnce(true); // current exists
      (RNFS.unlink as jest.Mock).mockResolvedValue(undefined);
      (RNFS.moveFile as jest.Mock).mockResolvedValue(undefined);

      await FileManager.rollback();

      expect(RNFS.unlink).toHaveBeenCalledWith(expect.stringContaining('current.bundle'));
      expect(RNFS.moveFile).toHaveBeenCalledWith(
        expect.stringContaining('backup.bundle'),
        expect.stringContaining('current.bundle')
      );
    });

    it('should throw error if no backup exists', async () => {
      (RNFS.exists as jest.Mock).mockResolvedValue(false);

      await expect(FileManager.rollback()).rejects.toThrow(OTAError);
    });
  });

  describe('cleanupOldBundles', () => {
    it('should cleanup old bundles except current and backup', async () => {
      const currentVersion = '1.0.1';
      const mockFiles = [
        { name: '1.0.0.bundle', isFile: () => true, path: '/path/1.0.0.bundle' },
        { name: '1.0.1.bundle', isFile: () => true, path: '/path/1.0.1.bundle' },
        { name: 'backup.bundle', isFile: () => true, path: '/path/backup.bundle' },
        { name: '1.0.2.bundle', isFile: () => true, path: '/path/1.0.2.bundle' },
      ];
      
      (RNFS.readDir as jest.Mock).mockResolvedValue(mockFiles);
      (RNFS.unlink as jest.Mock).mockResolvedValue(undefined);

      await FileManager.cleanupOldBundles(currentVersion);

      expect(RNFS.unlink).toHaveBeenCalledWith('/path/1.0.0.bundle');
      expect(RNFS.unlink).toHaveBeenCalledWith('/path/1.0.2.bundle');
      expect(RNFS.unlink).not.toHaveBeenCalledWith('/path/1.0.1.bundle');
      expect(RNFS.unlink).not.toHaveBeenCalledWith('/path/backup.bundle');
    });
  });

  describe('getBundleSize', () => {
    it('should return bundle size', async () => {
      const version = '1.0.1';
      const mockStat = { size: 1024 };
      
      (RNFS.stat as jest.Mock).mockResolvedValue(mockStat);

      const result = await FileManager.getBundleSize(version);

      expect(result).toBe(1024);
    });

    it('should throw error if bundle does not exist', async () => {
      const version = '1.0.1';
      
      (RNFS.stat as jest.Mock).mockRejectedValue(new Error('File not found'));

      await expect(FileManager.getBundleSize(version)).rejects.toThrow(OTAError);
    });
  });

  describe('getAvailableVersions', () => {
    it('should return available versions', async () => {
      const mockFiles = [
        { name: '1.0.0.bundle', isFile: () => true },
        { name: '1.0.1.bundle', isFile: () => true },
        { name: 'backup.bundle', isFile: () => true },
        { name: 'metadata.json', isFile: () => true },
      ];
      
      (RNFS.readDir as jest.Mock).mockResolvedValue(mockFiles);

      const result = await FileManager.getAvailableVersions();

      expect(result).toEqual(['1.0.0', '1.0.1']);
    });

    it('should throw error if read fails', async () => {
      (RNFS.readDir as jest.Mock).mockRejectedValue(new Error('Read failed'));

      await expect(FileManager.getAvailableVersions()).rejects.toThrow(OTAError);
    });
  });
});
