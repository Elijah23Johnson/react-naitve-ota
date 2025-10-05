const fs = require('fs');
const path = require('path');
const { LocalStorageProvider } = require('../storage/LocalStorageProvider');

// Mock fs
jest.mock('fs');

describe('LocalStorageProvider', () => {
  let provider;
  const testConfig = {
    path: './test-storage'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    provider = new LocalStorageProvider(testConfig);
  });

  describe('initialize', () => {
    it('should create storage directory if it does not exist', async () => {
      fs.existsSync.mockReturnValue(false);
      fs.mkdirSync.mockImplementation(() => {});

      await provider.initialize();

      expect(fs.existsSync).toHaveBeenCalledWith(testConfig.path);
      expect(fs.mkdirSync).toHaveBeenCalledWith(testConfig.path, { recursive: true });
    });

    it('should not create directory if it already exists', async () => {
      fs.existsSync.mockReturnValue(true);

      await provider.initialize();

      expect(fs.existsSync).toHaveBeenCalledWith(testConfig.path);
      expect(fs.mkdirSync).not.toHaveBeenCalled();
    });
  });

  describe('exists', () => {
    it('should return true if file exists', async () => {
      const filePath = 'test-file.js';
      fs.promises.access.mockResolvedValue(undefined);

      const result = await provider.exists(filePath);

      expect(result).toBe(true);
      expect(fs.promises.access).toHaveBeenCalledWith(
        path.join(testConfig.path, filePath)
      );
    });

    it('should return false if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      fs.promises.access.mockRejectedValue(new Error('ENOENT'));

      const result = await provider.exists(filePath);

      expect(result).toBe(false);
    });
  });

  describe('getMetadata', () => {
    it('should return file metadata', async () => {
      const filePath = 'test-file.js';
      const mockStats = {
        size: 1024,
        mtime: new Date('2023-01-01'),
        isFile: () => true
      };
      fs.promises.stat.mockResolvedValue(mockStats);

      const result = await provider.getMetadata(filePath);

      expect(result).toEqual({
        size: 1024,
        lastModified: mockStats.mtime,
        contentType: 'application/javascript'
      });
      expect(fs.promises.stat).toHaveBeenCalledWith(
        path.join(testConfig.path, filePath)
      );
    });

    it('should throw error if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      fs.promises.stat.mockRejectedValue(new Error('ENOENT'));

      await expect(provider.getMetadata(filePath)).rejects.toThrow('File not found');
    });
  });

  describe('download', () => {
    it('should download file as stream', async () => {
      const filePath = 'test-file.js';
      const mockStream = { pipe: jest.fn() };
      fs.createReadStream.mockReturnValue(mockStream);

      const result = await provider.download(filePath);

      expect(result).toBe(mockStream);
      expect(fs.createReadStream).toHaveBeenCalledWith(
        path.join(testConfig.path, filePath)
      );
    });
  });

  describe('upload', () => {
    it('should upload file from stream', async () => {
      const filePath = 'test-file.js';
      const mockStream = { pipe: jest.fn() };
      const mockWriteStream = { on: jest.fn() };
      fs.createWriteStream.mockReturnValue(mockWriteStream);

      await provider.upload(filePath, mockStream);

      expect(fs.createWriteStream).toHaveBeenCalledWith(
        path.join(testConfig.path, filePath)
      );
      expect(mockStream.pipe).toHaveBeenCalledWith(mockWriteStream);
    });
  });

  describe('delete', () => {
    it('should delete file', async () => {
      const filePath = 'test-file.js';
      fs.promises.unlink.mockResolvedValue(undefined);

      await provider.delete(filePath);

      expect(fs.promises.unlink).toHaveBeenCalledWith(
        path.join(testConfig.path, filePath)
      );
    });

    it('should throw error if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      fs.promises.unlink.mockRejectedValue(new Error('ENOENT'));

      await expect(provider.delete(filePath)).rejects.toThrow('File not found');
    });
  });

  describe('listFiles', () => {
    it('should list files in directory', async () => {
      const prefix = 'bundles/';
      const mockFiles = [
        { name: 'bundles/1.0.0/bundle.js', isFile: () => true },
        { name: 'bundles/1.0.1/bundle.js', isFile: () => true },
        { name: 'bundles/metadata.json', isFile: () => true }
      ];
      fs.promises.readdir.mockResolvedValue(mockFiles);
      fs.promises.stat.mockResolvedValue({ isFile: () => true });

      const result = await provider.listFiles(prefix);

      expect(result).toEqual([
        'bundles/1.0.0/bundle.js',
        'bundles/1.0.1/bundle.js',
        'bundles/metadata.json'
      ]);
    });

    it('should filter files by prefix', async () => {
      const prefix = 'bundles/1.0.0/';
      const mockFiles = [
        { name: 'bundles/1.0.0/bundle.js', isFile: () => true },
        { name: 'bundles/1.0.1/bundle.js', isFile: () => true }
      ];
      fs.promises.readdir.mockResolvedValue(mockFiles);
      fs.promises.stat.mockResolvedValue({ isFile: () => true });

      const result = await provider.listFiles(prefix);

      expect(result).toEqual(['bundles/1.0.0/bundle.js']);
    });
  });

  describe('getSignedUrl', () => {
    it('should return file URL for local storage', async () => {
      const filePath = 'test-file.js';
      const result = await provider.getSignedUrl(filePath);

      expect(result).toBe(`file://${path.join(testConfig.path, filePath)}`);
    });
  });
});
