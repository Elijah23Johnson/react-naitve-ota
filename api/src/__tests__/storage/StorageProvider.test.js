const { StorageProvider } = require('../storage/StorageProvider');

describe('StorageProvider', () => {
  it('should be an abstract class', () => {
    expect(() => new StorageProvider()).toThrow();
  });

  it('should define required methods', () => {
    const methods = [
      'initialize',
      'exists',
      'getMetadata',
      'download',
      'upload',
      'delete',
      'listFiles',
      'getSignedUrl'
    ];

    methods.forEach(method => {
      expect(typeof StorageProvider.prototype[method]).toBe('function');
    });
  });
});
