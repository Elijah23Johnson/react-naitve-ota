const { Storage } = require('@google-cloud/storage');
const { GoogleCloudStorageProvider } = require('../storage/GoogleCloudStorageProvider');

// Mock Google Cloud Storage
jest.mock('@google-cloud/storage');

describe('GoogleCloudStorageProvider', () => {
  let provider;
  let mockBucket;
  let mockFile;
  const testConfig = {
    bucketName: 'test-bucket',
    projectId: 'test-project'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockFile = {
      exists: jest.fn(),
      getMetadata: jest.fn(),
      download: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      getSignedUrl: jest.fn(),
      makePublic: jest.fn()
    };

    mockBucket = {
      exists: jest.fn(),
      getMetadata: jest.fn(),
      download: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      getFiles: jest.fn(),
      file: jest.fn().mockReturnValue(mockFile)
    };

    Storage.mockImplementation(() => ({
      bucket: jest.fn().mockReturnValue(mockBucket)
    }));

    provider = new GoogleCloudStorageProvider(testConfig);
  });

  describe('initialize', () => {
    it('should check if bucket exists', async () => {
      mockBucket.exists.mockResolvedValue([true]);

      await provider.initialize();

      expect(mockBucket.exists).toHaveBeenCalled();
    });

    it('should throw error if bucket does not exist', async () => {
      mockBucket.exists.mockResolvedValue([false]);

      await expect(provider.initialize()).rejects.toThrow('Bucket does not exist');
    });
  });

  describe('exists', () => {
    it('should return true if file exists', async () => {
      const filePath = 'test-file.js';
      mockFile.exists.mockResolvedValue([true]);

      const result = await provider.exists(filePath);

      expect(result).toBe(true);
      expect(mockBucket.file).toHaveBeenCalledWith(filePath);
      expect(mockFile.exists).toHaveBeenCalled();
    });

    it('should return false if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      mockFile.exists.mockResolvedValue([false]);

      const result = await provider.exists(filePath);

      expect(result).toBe(false);
    });
  });

  describe('getMetadata', () => {
    it('should return file metadata', async () => {
      const filePath = 'test-file.js';
      const mockMetadata = {
        size: 1024,
        updated: '2023-01-01T00:00:00.000Z',
        contentType: 'application/javascript'
      };
      mockFile.getMetadata.mockResolvedValue([mockMetadata]);

      const result = await provider.getMetadata(filePath);

      expect(result).toEqual({
        size: 1024,
        lastModified: new Date('2023-01-01T00:00:00.000Z'),
        contentType: 'application/javascript'
      });
    });

    it('should throw error if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      mockFile.getMetadata.mockRejectedValue(new Error('Not found'));

      await expect(provider.getMetadata(filePath)).rejects.toThrow('File not found');
    });
  });

  describe('download', () => {
    it('should download file as stream', async () => {
      const filePath = 'test-file.js';
      const mockStream = { pipe: jest.fn() };
      mockFile.download.mockResolvedValue([mockStream]);

      const result = await provider.download(filePath);

      expect(result).toBe(mockStream);
      expect(mockFile.download).toHaveBeenCalled();
    });
  });

  describe('upload', () => {
    it('should upload file from stream', async () => {
      const filePath = 'test-file.js';
      const mockStream = { pipe: jest.fn() };
      mockFile.save.mockResolvedValue([{}]);

      await provider.upload(filePath, mockStream);

      expect(mockFile.save).toHaveBeenCalledWith(mockStream);
    });
  });

  describe('delete', () => {
    it('should delete file', async () => {
      const filePath = 'test-file.js';
      mockFile.delete.mockResolvedValue([{}]);

      await provider.delete(filePath);

      expect(mockFile.delete).toHaveBeenCalled();
    });

    it('should throw error if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      mockFile.delete.mockRejectedValue(new Error('Not found'));

      await expect(provider.delete(filePath)).rejects.toThrow('File not found');
    });
  });

  describe('listFiles', () => {
    it('should list files with prefix', async () => {
      const prefix = 'bundles/';
      const mockFiles = [
        { name: 'bundles/1.0.0/bundle.js' },
        { name: 'bundles/1.0.1/bundle.js' }
      ];
      mockBucket.getFiles.mockResolvedValue([mockFiles]);

      const result = await provider.listFiles(prefix);

      expect(result).toEqual([
        'bundles/1.0.0/bundle.js',
        'bundles/1.0.1/bundle.js'
      ]);
      expect(mockBucket.getFiles).toHaveBeenCalledWith({ prefix });
    });
  });

  describe('getSignedUrl', () => {
    it('should return signed URL', async () => {
      const filePath = 'test-file.js';
      const mockUrl = 'https://storage.googleapis.com/test-bucket/test-file.js?signature=abc123';
      mockFile.getSignedUrl.mockResolvedValue([mockUrl]);

      const result = await provider.getSignedUrl(filePath);

      expect(result).toBe(mockUrl);
      expect(mockFile.getSignedUrl).toHaveBeenCalledWith({
        action: 'read',
        expires: expect.any(Number)
      });
    });
  });
});
