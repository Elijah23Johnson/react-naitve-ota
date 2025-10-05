export interface OTAConfig {
  updateUrl: string;
  bundleUrl: string;
  currentVersion: string;
  checkInterval?: number;
  autoDownload?: boolean;
  autoInstall?: boolean;
  retryAttempts?: number;
  retryDelay?: number;
  headers?: Record<string, string>;
  onProgress?: (progress: DownloadProgress) => void;
  onError?: (error: OTAError) => void;
}

export interface UpdateInfo {
  available: boolean;
  version: string;
  downloadUrl: string;
  changelog?: string;
  forceUpdate?: boolean;
  checksum?: string;
}

export interface DownloadProgress {
  bytesWritten: number;
  totalBytes: number;
  percentage: number;
}

export interface DownloadResult {
  success: boolean;
  path?: string;
  error?: string;
}

export interface InstallResult {
  success: boolean;
  error?: string;
}

export interface OTAError {
  code: string;
  message: string;
  details?: any;
}

export interface VersionInfo {
  current: string;
  latest?: string;
  updateAvailable: boolean;
}
