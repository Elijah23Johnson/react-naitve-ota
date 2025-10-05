import { OTAError } from '../OTAError';

describe('OTAError', () => {
  describe('constructor', () => {
    it('should create an error with code and message', () => {
      const error = new OTAError('TEST_ERROR', 'Test error message');
      
      expect(error.name).toBe('OTAError');
      expect(error.code).toBe('TEST_ERROR');
      expect(error.message).toBe('Test error message');
      expect(error.details).toBeUndefined();
    });

    it('should create an error with details', () => {
      const details = { status: 404 };
      const error = new OTAError('TEST_ERROR', 'Test error message', details);
      
      expect(error.details).toEqual(details);
    });
  });

  describe('fromError', () => {
    it('should return the same error if already OTAError', () => {
      const originalError = new OTAError('TEST_ERROR', 'Test message');
      const result = OTAError.fromError(originalError);
      
      expect(result).toBe(originalError);
    });

    it('should create OTAError from error with code', () => {
      const originalError = { code: 'NETWORK_ERROR', message: 'Network failed' };
      const result = OTAError.fromError(originalError);
      
      expect(result).toBeInstanceOf(OTAError);
      expect(result.code).toBe('NETWORK_ERROR');
      expect(result.message).toBe('Network failed');
    });

    it('should create OTAError from generic error', () => {
      const originalError = new Error('Generic error');
      const result = OTAError.fromError(originalError);
      
      expect(result).toBeInstanceOf(OTAError);
      expect(result.code).toBe('UNKNOWN_ERROR');
      expect(result.message).toBe('Generic error');
    });

    it('should handle error without message', () => {
      const originalError = {};
      const result = OTAError.fromError(originalError);
      
      expect(result).toBeInstanceOf(OTAError);
      expect(result.code).toBe('UNKNOWN_ERROR');
      expect(result.message).toBe('Unknown error occurred');
    });
  });

  describe('static factory methods', () => {
    it('should create network error', () => {
      const error = OTAError.networkError('Network failed', { status: 500 });
      
      expect(error.code).toBe('NETWORK_ERROR');
      expect(error.message).toBe('Network failed');
      expect(error.details).toEqual({ status: 500 });
    });

    it('should create download error', () => {
      const error = OTAError.downloadError('Download failed');
      
      expect(error.code).toBe('DOWNLOAD_ERROR');
      expect(error.message).toBe('Download failed');
    });

    it('should create install error', () => {
      const error = OTAError.installError('Install failed', { path: '/invalid' });
      
      expect(error.code).toBe('INSTALL_ERROR');
      expect(error.message).toBe('Install failed');
      expect(error.details).toEqual({ path: '/invalid' });
    });

    it('should create config error', () => {
      const error = OTAError.configError('Invalid config');
      
      expect(error.code).toBe('CONFIG_ERROR');
      expect(error.message).toBe('Invalid config');
    });

    it('should create version error', () => {
      const error = OTAError.versionError('Invalid version format');
      
      expect(error.code).toBe('VERSION_ERROR');
      expect(error.message).toBe('Invalid version format');
    });
  });
});
