# API Reference

## OTAUpdate

The main class for handling over-the-air updates.

### Methods

#### `configure(config: OTAConfig): void`

Configure the OTA update module with the provided configuration.

**Parameters:**
- `config` (OTAConfig): Configuration object

**Example:**
```javascript
OTAUpdate.configure({
  updateUrl: 'https://api.myapp.com/updates',
  bundleUrl: 'https://cdn.myapp.com/bundles',
  currentVersion: '1.0.0',
  checkInterval: 300000,
  autoDownload: true,
  autoInstall: false,
  onProgress: (progress) => console.log(progress),
  onError: (error) => console.error(error)
});
```

#### `checkForUpdate(): Promise<UpdateInfo>`

Check for available updates from the configured server.

**Returns:** Promise that resolves to UpdateInfo object

**Example:**
```javascript
const updateInfo = await OTAUpdate.checkForUpdate();
if (updateInfo.available) {
  console.log('New version available:', updateInfo.version);
}
```

#### `downloadUpdate(): Promise<DownloadResult>`

Download the latest available update.

**Returns:** Promise that resolves to DownloadResult object

**Example:**
```javascript
const result = await OTAUpdate.downloadUpdate();
if (result.success) {
  console.log('Download completed:', result.path);
}
```

#### `installUpdate(): Promise<InstallResult>`

Install the downloaded update and restart the app.

**Returns:** Promise that resolves to InstallResult object

**Example:**
```javascript
const result = await OTAUpdate.installUpdate();
if (result.success) {
  console.log('Update installed successfully');
}
```

#### `startAutoCheck(): void`

Start automatic update checking based on the configured interval.

**Example:**
```javascript
OTAUpdate.startAutoCheck();
```

#### `stopAutoCheck(): void`

Stop automatic update checking.

**Example:**
```javascript
OTAUpdate.stopAutoCheck();
```

#### `getCurrentVersion(): Promise<string>`

Get the current app version.

**Returns:** Promise that resolves to version string

**Example:**
```javascript
const version = await OTAUpdate.getCurrentVersion();
console.log('Current version:', version);
```

#### `getVersionInfo(): Promise<VersionInfo>`

Get detailed version information including current and latest versions.

**Returns:** Promise that resolves to VersionInfo object

**Example:**
```javascript
const versionInfo = await OTAUpdate.getVersionInfo();
console.log('Current:', versionInfo.current);
console.log('Latest:', versionInfo.latest);
console.log('Update available:', versionInfo.updateAvailable);
```

#### `rollback(): Promise<InstallResult>`

Rollback to the previous version.

**Returns:** Promise that resolves to InstallResult object

**Example:**
```javascript
const result = await OTAUpdate.rollback();
if (result.success) {
  console.log('Rollback completed');
}
```

#### `getAvailableVersions(): Promise<string[]>`

Get list of available versions on the device.

**Returns:** Promise that resolves to array of version strings

**Example:**
```javascript
const versions = await OTAUpdate.getAvailableVersions();
console.log('Available versions:', versions);
```

#### `isUpdateAvailable(): Promise<boolean>`

Check if an update is available without downloading.

**Returns:** Promise that resolves to boolean

**Example:**
```javascript
const hasUpdate = await OTAUpdate.isUpdateAvailable();
if (hasUpdate) {
  console.log('Update is available');
}
```

## Types

### OTAConfig

Configuration object for the OTA update module.

```typescript
interface OTAConfig {
  updateUrl: string;                    // URL to check for updates
  bundleUrl: string;                    // Base URL for downloading bundles
  currentVersion: string;               // Current app version
  checkInterval?: number;               // Check interval in milliseconds (default: 300000)
  autoDownload?: boolean;               // Automatically download updates (default: false)
  autoInstall?: boolean;                // Automatically install updates (default: false)
  retryAttempts?: number;               // Number of retry attempts (default: 3)
  retryDelay?: number;                  // Delay between retries in ms (default: 5000)
  headers?: Record<string, string>;     // Custom headers for requests
  onProgress?: (progress: DownloadProgress) => void;  // Progress callback
  onError?: (error: OTAError) => void;  // Error callback
}
```

### UpdateInfo

Information about available updates.

```typescript
interface UpdateInfo {
  available: boolean;        // Whether an update is available
  version: string;           // Version of the available update
  downloadUrl: string;       // URL to download the update
  changelog?: string;        // Changelog for the update
  forceUpdate?: boolean;     // Whether this is a forced update
  checksum?: string;         // Checksum for verification
}
```

### DownloadProgress

Progress information for downloads.

```typescript
interface DownloadProgress {
  bytesWritten: number;      // Bytes downloaded so far
  totalBytes: number;        // Total bytes to download
  percentage: number;        // Download percentage (0-100)
}
```

### DownloadResult

Result of a download operation.

```typescript
interface DownloadResult {
  success: boolean;          // Whether the download was successful
  path?: string;             // Path to the downloaded file
  error?: string;            // Error message if failed
}
```

### InstallResult

Result of an installation operation.

```typescript
interface InstallResult {
  success: boolean;          // Whether the installation was successful
  error?: string;            // Error message if failed
}
```

### OTAError

Error information.

```typescript
interface OTAError {
  code: string;              // Error code
  message: string;           // Error message
  details?: any;             // Additional error details
}
```

### VersionInfo

Version information.

```typescript
interface VersionInfo {
  current: string;           // Current app version
  latest?: string;           // Latest available version
  updateAvailable: boolean;  // Whether an update is available
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `NETWORK_ERROR` | Network-related errors (connection, timeout, etc.) |
| `DOWNLOAD_ERROR` | Download-related errors |
| `INSTALL_ERROR` | Installation-related errors |
| `CONFIG_ERROR` | Configuration-related errors |
| `VERSION_ERROR` | Version-related errors |
| `UNKNOWN_ERROR` | Unknown or unexpected errors |

## Server Requirements

Your update server should provide an endpoint that returns JSON in this format:

```json
{
  "available": true,
  "version": "1.0.1",
  "downloadUrl": "https://your-server.com/bundles/1.0.1/bundle.js",
  "changelog": "Bug fixes and improvements",
  "forceUpdate": false,
  "checksum": "sha256:abc123..."
}
```

### Required Fields

- `available`: Boolean indicating if an update is available
- `version`: Version string of the available update (format: x.y.z)
- `downloadUrl`: Full URL to download the update bundle

### Optional Fields

- `changelog`: Human-readable description of changes
- `forceUpdate`: Boolean indicating if this is a forced update
- `checksum`: Checksum for bundle verification

### Version Format

Versions should follow semantic versioning (semver) format: `x.y.z` where:
- `x` is the major version
- `y` is the minor version  
- `z` is the patch version

Examples: `1.0.0`, `1.2.3`, `2.0.0-beta.1`
