const AWS = require('aws-sdk');
const { AWSS3StorageProvider } = require('../storage/AWSS3StorageProvider');

// Mock AWS SDK
jest.mock('aws-sdk');

describe('AWSS3StorageProvider', () => {
  let provider;
  let mockS3;
  const testConfig = {
    bucketName: 'test-bucket',
    region: 'us-east-1',
    accessKeyId: 'test-key',
    secretAccessKey: 'test-secret'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockS3 = {
      headBucket: jest.fn().mockReturnValue({ promise: jest.fn().mockResolvedValue({}) }),
      headObject: jest.fn().mockReturnValue({ promise: jest.fn() }),
      getObject: jest.fn().mockReturnValue({ promise: jest.fn() }),
      upload: jest.fn().mockReturnValue({ promise: jest.fn() }),
      deleteObject: jest.fn().mockReturnValue({ promise: jest.fn() }),
      listObjectsV2: jest.fn().mockReturnValue({ promise: jest.fn() }),
      getSignedUrl: jest.fn()
    };

    AWS.S3.mockImplementation(() => mockS3);

    provider = new AWSS3StorageProvider(testConfig);
  });

  describe('initialize', () => {
    it('should check if bucket exists', async () => {
      mockS3.headBucket.mockReturnValue({ promise: jest.fn().mockResolvedValue({}) });

      await provider.initialize();

      expect(mockS3.headBucket).toHaveBeenCalledWith({ Bucket: testConfig.bucketName });
    });

    it('should throw error if bucket does not exist', async () => {
      mockS3.headBucket.mockReturnValue({ 
        promise: jest.fn().mockRejectedValue(new Error('Bucket does not exist')) 
      });

      await expect(provider.initialize()).rejects.toThrow('Bucket does not exist');
    });
  });

  describe('exists', () => {
    it('should return true if file exists', async () => {
      const filePath = 'test-file.js';
      mockS3.headObject.mockReturnValue({ 
        promise: jest.fn().mockResolvedValue({}) 
      });

      const result = await provider.exists(filePath);

      expect(result).toBe(true);
      expect(mockS3.headObject).toHaveBeenCalledWith({
        Bucket: testConfig.bucketName,
        Key: filePath
      });
    });

    it('should return false if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      mockS3.headObject.mockReturnValue({ 
        promise: jest.fn().mockRejectedValue(new Error('NotFound')) 
      });

      const result = await provider.exists(filePath);

      expect(result).toBe(false);
    });
  });

  describe('getMetadata', () => {
    it('should return file metadata', async () => {
      const filePath = 'test-file.js';
      const mockMetadata = {
        ContentLength: 1024,
        LastModified: '2023-01-01T00:00:00.000Z',
        ContentType: 'application/javascript'
      };
      mockS3.headObject.mockReturnValue({ 
        promise: jest.fn().mockResolvedValue(mockMetadata) 
      });

      const result = await provider.getMetadata(filePath);

      expect(result).toEqual({
        size: 1024,
        lastModified: new Date('2023-01-01T00:00:00.000Z'),
        contentType: 'application/javascript'
      });
    });

    it('should throw error if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      mockS3.headObject.mockReturnValue({ 
        promise: jest.fn().mockRejectedValue(new Error('NotFound')) 
      });

      await expect(provider.getMetadata(filePath)).rejects.toThrow('File not found');
    });
  });

  describe('download', () => {
    it('should download file as stream', async () => {
      const filePath = 'test-file.js';
      const mockStream = { pipe: jest.fn() };
      mockS3.getObject.mockReturnValue({ 
        promise: jest.fn().mockResolvedValue({ Body: mockStream }) 
      });

      const result = await provider.download(filePath);

      expect(result).toBe(mockStream);
      expect(mockS3.getObject).toHaveBeenCalledWith({
        Bucket: testConfig.bucketName,
        Key: filePath
      });
    });
  });

  describe('upload', () => {
    it('should upload file from stream', async () => {
      const filePath = 'test-file.js';
      const mockStream = { pipe: jest.fn() };
      mockS3.upload.mockReturnValue({ 
        promise: jest.fn().mockResolvedValue({}) 
      });

      await provider.upload(filePath, mockStream);

      expect(mockS3.upload).toHaveBeenCalledWith({
        Bucket: testConfig.bucketName,
        Key: filePath,
        Body: mockStream,
        ContentType: 'application/javascript'
      });
    });
  });

  describe('delete', () => {
    it('should delete file', async () => {
      const filePath = 'test-file.js';
      mockS3.deleteObject.mockReturnValue({ 
        promise: jest.fn().mockResolvedValue({}) 
      });

      await provider.delete(filePath);

      expect(mockS3.deleteObject).toHaveBeenCalledWith({
        Bucket: testConfig.bucketName,
        Key: filePath
      });
    });

    it('should throw error if file does not exist', async () => {
      const filePath = 'nonexistent-file.js';
      mockS3.deleteObject.mockReturnValue({ 
        promise: jest.fn().mockRejectedValue(new Error('NotFound')) 
      });

      await expect(provider.delete(filePath)).rejects.toThrow('File not found');
    });
  });

  describe('listFiles', () => {
    it('should list files with prefix', async () => {
      const prefix = 'bundles/';
      const mockResponse = {
        Contents: [
          { Key: 'bundles/1.0.0/bundle.js' },
          { Key: 'bundles/1.0.1/bundle.js' }
        ]
      };
      mockS3.listObjectsV2.mockReturnValue({ 
        promise: jest.fn().mockResolvedValue(mockResponse) 
      });

      const result = await provider.listFiles(prefix);

      expect(result).toEqual([
        'bundles/1.0.0/bundle.js',
        'bundles/1.0.1/bundle.js'
      ]);
      expect(mockS3.listObjectsV2).toHaveBeenCalledWith({
        Bucket: testConfig.bucketName,
        Prefix: prefix
      });
    });
  });

  describe('getSignedUrl', () => {
    it('should return signed URL', async () => {
      const filePath = 'test-file.js';
      const mockUrl = 'https://test-bucket.s3.amazonaws.com/test-file.js?signature=abc123';
      mockS3.getSignedUrl.mockReturnValue(mockUrl);

      const result = await provider.getSignedUrl(filePath);

      expect(result).toBe(mockUrl);
      expect(mockS3.getSignedUrl).toHaveBeenCalledWith('getObject', {
        Bucket: testConfig.bucketName,
        Key: filePath,
        Expires: expect.any(Number)
      });
    });
  });
});
