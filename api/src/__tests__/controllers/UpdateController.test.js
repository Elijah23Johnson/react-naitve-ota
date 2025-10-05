const request = require('supertest');
const express = require('express');
const { UpdateController } = require('../controllers/UpdateController');
const { StorageFactory } = require('../storage/StorageFactory');

// Mock StorageFactory
jest.mock('../storage/StorageFactory');

describe('UpdateController', () => {
  let app;
  let mockStorageProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockStorageProvider = {
      initialize: jest.fn().mockResolvedValue(undefined),
      exists: jest.fn(),
      getMetadata: jest.fn(),
      download: jest.fn(),
      listFiles: jest.fn()
    };

    StorageFactory.createProvider.mockReturnValue(mockStorageProvider);

    app = express();
    app.use(express.json());
    
    // Mock the controller methods
    app.get('/api/check-update', UpdateController.checkUpdate);
    app.get('/api/download/:version', UpdateController.downloadBundle);
  });

  describe('checkUpdate', () => {
    it('should return update info when update is available', async () => {
      const version = '1.0.1';
      const mockMetadata = {
        size: 1024,
        lastModified: new Date('2023-01-01'),
        contentType: 'application/javascript'
      };

      mockStorageProvider.exists.mockResolvedValue(true);
      mockStorageProvider.getMetadata.mockResolvedValue(mockMetadata);

      const response = await request(app)
        .get('/api/check-update')
        .query({ version });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        available: true,
        version,
        downloadUrl: expect.stringContaining(`/api/download/${version}`),
        size: 1024,
        lastModified: mockMetadata.lastModified.toISOString()
      });
    });

    it('should return no update when version does not exist', async () => {
      const version = '1.0.1';

      mockStorageProvider.exists.mockResolvedValue(false);

      const response = await request(app)
        .get('/api/check-update')
        .query({ version });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        available: false,
        version: '',
        downloadUrl: '',
        size: 0,
        lastModified: null
      });
    });

    it('should return error for missing version parameter', async () => {
      const response = await request(app)
        .get('/api/check-update');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Version parameter is required'
      });
    });

    it('should return error for invalid version format', async () => {
      const version = 'invalid-version';

      const response = await request(app)
        .get('/api/check-update')
        .query({ version });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Invalid version format'
      });
    });

    it('should handle storage errors', async () => {
      const version = '1.0.1';

      mockStorageProvider.exists.mockRejectedValue(new Error('Storage error'));

      const response = await request(app)
        .get('/api/check-update')
        .query({ version });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Internal server error'
      });
    });
  });

  describe('downloadBundle', () => {
    it('should download bundle successfully', async () => {
      const version = '1.0.1';
      const mockStream = { pipe: jest.fn() };

      mockStorageProvider.exists.mockResolvedValue(true);
      mockStorageProvider.download.mockResolvedValue(mockStream);

      const response = await request(app)
        .get(`/api/download/${version}`);

      expect(response.status).toBe(200);
      expect(mockStorageProvider.download).toHaveBeenCalledWith(`bundles/${version}/bundle.js`);
    });

    it('should return 404 when bundle does not exist', async () => {
      const version = '1.0.1';

      mockStorageProvider.exists.mockResolvedValue(false);

      const response = await request(app)
        .get(`/api/download/${version}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        error: 'Bundle not found'
      });
    });

    it('should return error for invalid version format', async () => {
      const version = 'invalid-version';

      const response = await request(app)
        .get(`/api/download/${version}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Invalid version format'
      });
    });

    it('should handle storage errors', async () => {
      const version = '1.0.1';

      mockStorageProvider.exists.mockResolvedValue(true);
      mockStorageProvider.download.mockRejectedValue(new Error('Storage error'));

      const response = await request(app)
        .get(`/api/download/${version}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Internal server error'
      });
    });
  });
});
