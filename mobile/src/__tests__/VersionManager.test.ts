import { VersionManager } from '../VersionManager';
import { OTAError } from '../OTAError';

describe('VersionManager', () => {
  describe('compareVersions', () => {
    it('should return 0 for equal versions', () => {
      expect(VersionManager.compareVersions('1.0.0', '1.0.0')).toBe(0);
      expect(VersionManager.compareVersions('2.1.3', '2.1.3')).toBe(0);
    });

    it('should return 1 when first version is newer', () => {
      expect(VersionManager.compareVersions('1.0.1', '1.0.0')).toBe(1);
      expect(VersionManager.compareVersions('1.1.0', '1.0.0')).toBe(1);
      expect(VersionManager.compareVersions('2.0.0', '1.9.9')).toBe(1);
    });

    it('should return -1 when first version is older', () => {
      expect(VersionManager.compareVersions('1.0.0', '1.0.1')).toBe(-1);
      expect(VersionManager.compareVersions('1.0.0', '1.1.0')).toBe(-1);
      expect(VersionManager.compareVersions('1.9.9', '2.0.0')).toBe(-1);
    });

    it('should handle different length versions', () => {
      expect(VersionManager.compareVersions('1.0.0', '1.0.0.0')).toBe(0);
      expect(VersionManager.compareVersions('1.0', '1.0.0')).toBe(0);
      expect(VersionManager.compareVersions('1.0.0.1', '1.0.0')).toBe(1);
    });
  });

  describe('isNewerVersion', () => {
    it('should return true when new version is newer', () => {
      expect(VersionManager.isNewerVersion('1.0.0', '1.0.1')).toBe(true);
      expect(VersionManager.isNewerVersion('1.0.0', '1.1.0')).toBe(true);
      expect(VersionManager.isNewerVersion('1.0.0', '2.0.0')).toBe(true);
    });

    it('should return false when new version is not newer', () => {
      expect(VersionManager.isNewerVersion('1.0.0', '1.0.0')).toBe(false);
      expect(VersionManager.isNewerVersion('1.0.1', '1.0.0')).toBe(false);
      expect(VersionManager.isNewerVersion('2.0.0', '1.9.9')).toBe(false);
    });
  });

  describe('isValidVersion', () => {
    it('should return true for valid versions', () => {
      expect(VersionManager.isValidVersion('1.0.0')).toBe(true);
      expect(VersionManager.isValidVersion('2.1.3')).toBe(true);
      expect(VersionManager.isValidVersion('0.0.1')).toBe(true);
    });

    it('should return false for invalid versions', () => {
      expect(VersionManager.isValidVersion('1.0')).toBe(false);
      expect(VersionManager.isValidVersion('1.0.0.0')).toBe(false);
      expect(VersionManager.isValidVersion('1.0.0-beta')).toBe(false);
      expect(VersionManager.isValidVersion('v1.0.0')).toBe(false);
      expect(VersionManager.isValidVersion('')).toBe(false);
    });
  });

  describe('parseVersion', () => {
    it('should parse version string to array', () => {
      expect(VersionManager.parseVersion('1.0.0')).toEqual([1, 0, 0]);
      expect(VersionManager.parseVersion('2.1.3')).toEqual([2, 1, 3]);
      expect(VersionManager.parseVersion('0.0.1')).toEqual([0, 0, 1]);
    });
  });

  describe('formatVersion', () => {
    it('should format array to version string', () => {
      expect(VersionManager.formatVersion([1, 0, 0])).toBe('1.0.0');
      expect(VersionManager.formatVersion([2, 1, 3])).toBe('2.1.3');
      expect(VersionManager.formatVersion([0, 0, 1])).toBe('0.0.1');
    });
  });

  describe('getNextVersion', () => {
    it('should increment patch version', () => {
      expect(VersionManager.getNextVersion('1.0.0', 'patch')).toBe('1.0.1');
      expect(VersionManager.getNextVersion('1.2.3', 'patch')).toBe('1.2.4');
    });

    it('should increment minor version', () => {
      expect(VersionManager.getNextVersion('1.0.0', 'minor')).toBe('1.1.0');
      expect(VersionManager.getNextVersion('1.2.3', 'minor')).toBe('1.3.0');
    });

    it('should increment major version', () => {
      expect(VersionManager.getNextVersion('1.0.0', 'major')).toBe('2.0.0');
      expect(VersionManager.getNextVersion('1.2.3', 'major')).toBe('2.0.0');
    });

    it('should default to patch version', () => {
      expect(VersionManager.getNextVersion('1.0.0')).toBe('1.0.1');
    });

    it('should throw error for invalid version type', () => {
      expect(() => {
        VersionManager.getNextVersion('1.0.0', 'invalid' as any);
      }).toThrow(OTAError);
    });
  });

  describe('validateVersion', () => {
    it('should not throw for valid versions', () => {
      expect(() => {
        VersionManager.validateVersion('1.0.0');
        VersionManager.validateVersion('2.1.3');
      }).not.toThrow();
    });

    it('should throw OTAError for invalid versions', () => {
      expect(() => {
        VersionManager.validateVersion('1.0');
      }).toThrow(OTAError);

      expect(() => {
        VersionManager.validateVersion('invalid');
      }).toThrow(OTAError);
    });
  });
});
