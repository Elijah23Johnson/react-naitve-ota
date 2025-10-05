import { OTAError as OTAErrorClass } from './OTAError';

export class VersionManager {
  static compareVersions(version1: string, version2: string): number {
    const v1Parts = version1.split('.').map(Number);
    const v2Parts = version2.split('.').map(Number);
    
    const maxLength = Math.max(v1Parts.length, v2Parts.length);
    
    for (let i = 0; i < maxLength; i++) {
      const v1Part = v1Parts[i] || 0;
      const v2Part = v2Parts[i] || 0;
      
      if (v1Part > v2Part) return 1;
      if (v1Part < v2Part) return -1;
    }
    
    return 0;
  }

  static isNewerVersion(currentVersion: string, newVersion: string): boolean {
    return this.compareVersions(newVersion, currentVersion) > 0;
  }

  static isValidVersion(version: string): boolean {
    const versionRegex = /^\d+\.\d+\.\d+$/;
    return versionRegex.test(version);
  }

  static parseVersion(version: string): number[] {
    return version.split('.').map(Number);
  }

  static formatVersion(versionParts: number[]): string {
    return versionParts.join('.');
  }

  static getNextVersion(currentVersion: string, type: 'major' | 'minor' | 'patch' = 'patch'): string {
    const parts = this.parseVersion(currentVersion);
    
    switch (type) {
      case 'major':
        return this.formatVersion([parts[0] + 1, 0, 0]);
      case 'minor':
        return this.formatVersion([parts[0], parts[1] + 1, 0]);
      case 'patch':
        return this.formatVersion([parts[0], parts[1], parts[2] + 1]);
      default:
        throw OTAErrorClass.versionError(`Invalid version type: ${type}`);
    }
  }

  static validateVersion(version: string): void {
    if (!this.isValidVersion(version)) {
      throw OTAErrorClass.versionError(`Invalid version format: ${version}. Expected format: x.y.z`);
    }
  }
}
