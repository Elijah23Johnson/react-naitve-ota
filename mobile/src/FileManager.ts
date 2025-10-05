import RNFS from 'react-native-fs';
import { OTAError as OTAErrorClass } from './OTAError';

export class FileManager {
  private static readonly BUNDLE_DIR = `${RNFS.DocumentDirectoryPath}/ota_bundles`;
  private static readonly CURRENT_BUNDLE_PATH = `${FileManager.BUNDLE_DIR}/current.bundle`;
  private static readonly TEMP_BUNDLE_PATH = `${FileManager.BUNDLE_DIR}/temp.bundle`;

  static async initialize(): Promise<void> {
    try {
      const exists = await RNFS.exists(FileManager.BUNDLE_DIR);
      if (!exists) {
        await RNFS.mkdir(FileManager.BUNDLE_DIR);
      }
    } catch (error) {
      throw OTAErrorClass.installError('Failed to initialize bundle directory', error);
    }
  }

  static async saveBundle(bundleData: string, version: string): Promise<string> {
    try {
      await FileManager.initialize();
      
      const bundlePath = `${FileManager.BUNDLE_DIR}/${version}.bundle`;
      
      // Convert base64 to binary and save
      const binaryData = atob(bundleData);
      const bytes = new Uint8Array(binaryData.length);
      
      for (let i = 0; i < binaryData.length; i++) {
        bytes[i] = binaryData.charCodeAt(i);
      }
      
      await RNFS.writeFile(bundlePath, binaryData, 'utf8');
      
      return bundlePath;
    } catch (error) {
      throw OTAErrorClass.installError('Failed to save bundle', error);
    }
  }

  static async installBundle(version: string): Promise<void> {
    try {
      const bundlePath = `${FileManager.BUNDLE_DIR}/${version}.bundle`;
      const bundleExists = await RNFS.exists(bundlePath);
      
      if (!bundleExists) {
        throw OTAErrorClass.installError(`Bundle for version ${version} not found`);
      }

      // Backup current bundle if it exists
      const currentExists = await RNFS.exists(FileManager.CURRENT_BUNDLE_PATH);
      if (currentExists) {
        await RNFS.moveFile(
          FileManager.CURRENT_BUNDLE_PATH,
          `${FileManager.BUNDLE_DIR}/backup.bundle`
        );
      }

      // Install new bundle
      await RNFS.moveFile(bundlePath, FileManager.CURRENT_BUNDLE_PATH);
      
      // Clean up old bundles (keep only current and backup)
      await FileManager.cleanupOldBundles(version);
    } catch (error) {
      throw OTAErrorClass.installError('Failed to install bundle', error);
    }
  }

  static async getCurrentBundlePath(): Promise<string | null> {
    try {
      const exists = await RNFS.exists(FileManager.CURRENT_BUNDLE_PATH);
      return exists ? FileManager.CURRENT_BUNDLE_PATH : null;
    } catch (error) {
      throw OTAErrorClass.installError('Failed to get current bundle path', error);
    }
  }

  static async rollback(): Promise<void> {
    try {
      const backupPath = `${FileManager.BUNDLE_DIR}/backup.bundle`;
      const backupExists = await RNFS.exists(backupPath);
      
      if (!backupExists) {
        throw OTAErrorClass.installError('No backup bundle available for rollback');
      }

      // Remove current bundle
      const currentExists = await RNFS.exists(FileManager.CURRENT_BUNDLE_PATH);
      if (currentExists) {
        await RNFS.unlink(FileManager.CURRENT_BUNDLE_PATH);
      }

      // Restore backup
      await RNFS.moveFile(backupPath, FileManager.CURRENT_BUNDLE_PATH);
    } catch (error) {
      throw OTAErrorClass.installError('Failed to rollback bundle', error);
    }
  }

  static async cleanupOldBundles(currentVersion: string): Promise<void> {
    try {
      const files = await RNFS.readDir(FileManager.BUNDLE_DIR);
      
      for (const file of files) {
        if (file.isFile() && file.name.endsWith('.bundle')) {
          const version = file.name.replace('.bundle', '');
          if (version !== currentVersion && version !== 'backup') {
            await RNFS.unlink(file.path);
          }
        }
      }
    } catch (error) {
      // Don't throw error for cleanup failures
      console.warn('Failed to cleanup old bundles:', error);
    }
  }

  static async getBundleSize(version: string): Promise<number> {
    try {
      const bundlePath = `${FileManager.BUNDLE_DIR}/${version}.bundle`;
      const stat = await RNFS.stat(bundlePath);
      return stat.size;
    } catch (error) {
      throw OTAErrorClass.installError(`Failed to get bundle size for version ${version}`, error);
    }
  }

  static async getAvailableVersions(): Promise<string[]> {
    try {
      const files = await RNFS.readDir(FileManager.BUNDLE_DIR);
      return files
        .filter(file => file.isFile() && file.name.endsWith('.bundle'))
        .map(file => file.name.replace('.bundle', ''))
        .filter(version => version !== 'backup');
    } catch (error) {
      throw OTAErrorClass.installError('Failed to get available versions', error);
    }
  }
}
