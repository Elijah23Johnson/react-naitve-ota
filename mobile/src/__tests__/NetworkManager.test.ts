import { NetworkManager } from '../NetworkManager';
import { OTAConfig } from '../types';
import { OTAError } from '../OTAError';

// Mock fetch
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

describe('NetworkManager', () => {
  let networkManager: NetworkManager;
  let config: OTAConfig;

  beforeEach(() => {
    config = {
      updateUrl: 'https://api.example.com/check-update',
      bundleUrl: 'https://cdn.example.com/bundles',
      currentVersion: '1.0.0',
      headers: {
        'Authorization': 'Bearer token123'
      }
    };
    networkManager = new NetworkManager(config);
    jest.clearAllMocks();
  });

  describe('checkForUpdate', () => {
    it('should return update info when update is available', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          available: true,
          version: '1.0.1',
          downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js',
          changelog: 'Bug fixes'
        })
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      const result = await networkManager.checkForUpdate();

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/check-update',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-App-Version': '1.0.0',
            'Authorization': 'Bearer token123'
          })
        })
      );
      expect(result).toEqual({
        available: true,
        version: '1.0.1',
        downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js',
        changelog: 'Bug fixes'
      });
    });

    it('should return update info when no update is available', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          available: false,
          version: '1.0.0',
          downloadUrl: '',
          changelog: ''
        })
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      const result = await networkManager.checkForUpdate();

      expect(result.available).toBe(false);
    });

    it('should throw error for non-ok response', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      await expect(networkManager.checkForUpdate()).rejects.toThrow(OTAError);
    });

    it('should throw error for invalid response structure', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          // missing available field
          version: '1.0.1',
          downloadUrl: 'https://cdn.example.com/bundles/1.0.1/bundle.js'
        })
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      await expect(networkManager.checkForUpdate()).rejects.toThrow(OTAError);
    });

    it('should throw error for available update without downloadUrl', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          available: true,
          version: '1.0.1'
          // missing downloadUrl
        })
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      await expect(networkManager.checkForUpdate()).rejects.toThrow(OTAError);
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(networkManager.checkForUpdate()).rejects.toThrow(OTAError);
    });

    it('should handle timeout', async () => {
      mockFetch.mockImplementation(() => 
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('AbortError')), 100);
        })
      );

      await expect(networkManager.checkForUpdate()).rejects.toThrow(OTAError);
    });
  });

  describe('downloadBundle', () => {
    it('should download bundle successfully', async () => {
      const mockResponse = {
        ok: true,
        headers: {
          get: jest.fn().mockReturnValue('1000')
        },
        body: {
          getReader: jest.fn().mockReturnValue({
            read: jest.fn()
              .mockResolvedValueOnce({ done: false, value: new Uint8Array([1, 2, 3]) })
              .mockResolvedValueOnce({ done: false, value: new Uint8Array([4, 5, 6]) })
              .mockResolvedValueOnce({ done: true, value: undefined }),
            releaseLock: jest.fn()
          })
        }
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      const result = await networkManager.downloadBundle('https://cdn.example.com/bundle.js');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://cdn.example.com/bundle.js',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': 'Bearer token123'
          })
        })
      );
      expect(typeof result).toBe('string'); // base64 string
    });

    it('should call progress callback during download', async () => {
      const onProgress = jest.fn();
      const mockResponse = {
        ok: true,
        headers: {
          get: jest.fn().mockReturnValue('6') // 6 bytes total
        },
        body: {
          getReader: jest.fn().mockReturnValue({
            read: jest.fn()
              .mockResolvedValueOnce({ done: false, value: new Uint8Array([1, 2, 3]) })
              .mockResolvedValueOnce({ done: false, value: new Uint8Array([4, 5, 6]) })
              .mockResolvedValueOnce({ done: true, value: undefined }),
            releaseLock: jest.fn()
          })
        }
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      await networkManager.downloadBundle('https://cdn.example.com/bundle.js', onProgress);

      expect(onProgress).toHaveBeenCalledWith({
        bytesWritten: 3,
        totalBytes: 6,
        percentage: 50
      });
      expect(onProgress).toHaveBeenCalledWith({
        bytesWritten: 6,
        totalBytes: 6,
        percentage: 100
      });
    });

    it('should throw error for non-ok response', async () => {
      const mockResponse = {
        ok: false,
        status: 404,
        statusText: 'Not Found'
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      await expect(networkManager.downloadBundle('https://cdn.example.com/bundle.js')).rejects.toThrow(OTAError);
    });

    it('should throw error for null response body', async () => {
      const mockResponse = {
        ok: true,
        headers: {
          get: jest.fn().mockReturnValue('1000')
        },
        body: null
      };
      mockFetch.mockResolvedValue(mockResponse as any);

      await expect(networkManager.downloadBundle('https://cdn.example.com/bundle.js')).rejects.toThrow(OTAError);
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(networkManager.downloadBundle('https://cdn.example.com/bundle.js')).rejects.toThrow(OTAError);
    });
  });
});
