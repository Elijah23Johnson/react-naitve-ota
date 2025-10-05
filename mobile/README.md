# React Native OTA Update Module

A React Native module for over-the-air (OTA) updates that automatically checks for new JavaScript bundles, downloads them, and installs them without requiring app store updates.

## Features

- 🔄 Automatic version checking
- 📥 Configurable bundle download URLs
- 🔧 Easy configuration and setup
- 📱 Cross-platform support (iOS & Android)
- 🛡️ Error handling and retry logic
- 🔒 Secure bundle verification
- 📊 Update progress tracking
- 🎯 TypeScript support

## Installation

```bash
npm install react-native-ota-update
# or
yarn add react-native-ota-update
```

### iOS Setup

Add to your `ios/Podfile`:
```ruby
pod 'react-native-ota-update', :path => '../node_modules/react-native-ota-update'
```

Then run:
```bash
cd ios && pod install
```

### Android Setup

No additional setup required for Android.

## Usage

### Basic Setup

```javascript
import OTAUpdate from 'react-native-ota-update';

// Configure the update server
OTAUpdate.configure({
  updateUrl: 'https://your-server.com/api/check-update',
  bundleUrl: 'https://your-server.com/bundles',
  currentVersion: '1.0.0',
  checkInterval: 300000, // 5 minutes
  autoDownload: true,
  autoInstall: false
});

// Check for updates
const updateInfo = await OTAUpdate.checkForUpdate();
if (updateInfo.available) {
  console.log('New version available:', updateInfo.version);
  
  // Download the update
  const downloadResult = await OTAUpdate.downloadUpdate();
  if (downloadResult.success) {
    // Install the update
    await OTAUpdate.installUpdate();
  }
}
```

### Advanced Configuration

```javascript
import OTAUpdate from 'react-native-ota-update';

OTAUpdate.configure({
  updateUrl: 'https://api.myapp.com/updates',
  bundleUrl: 'https://cdn.myapp.com/bundles',
  currentVersion: '1.0.0',
  checkInterval: 600000, // 10 minutes
  autoDownload: true,
  autoInstall: false,
  retryAttempts: 3,
  retryDelay: 5000,
  headers: {
    'Authorization': 'Bearer your-token',
    'X-App-Version': '1.0.0'
  },
  onProgress: (progress) => {
    console.log(`Download progress: ${progress.percentage}%`);
  },
  onError: (error) => {
    console.error('Update error:', error);
  }
});
```

## API Reference

### Configuration

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `updateUrl` | string | required | URL to check for updates |
| `bundleUrl` | string | required | Base URL for downloading bundles |
| `currentVersion` | string | required | Current app version |
| `checkInterval` | number | 300000 | Check interval in milliseconds |
| `autoDownload` | boolean | false | Automatically download updates |
| `autoInstall` | boolean | false | Automatically install updates |
| `retryAttempts` | number | 3 | Number of retry attempts |
| `retryDelay` | number | 5000 | Delay between retries in ms |
| `headers` | object | {} | Custom headers for requests |
| `onProgress` | function | null | Progress callback |
| `onError` | function | null | Error callback |

### Methods

#### `configure(options)`
Configure the OTA update module.

#### `checkForUpdate()`
Check for available updates.
Returns: `Promise<{available: boolean, version: string, downloadUrl: string}>`

#### `downloadUpdate()`
Download the latest update.
Returns: `Promise<{success: boolean, path: string}>`

#### `installUpdate()`
Install the downloaded update.
Returns: `Promise<{success: boolean}>`

#### `startAutoCheck()`
Start automatic update checking.

#### `stopAutoCheck()`
Stop automatic update checking.

#### `getCurrentVersion()`
Get the current app version.
Returns: `Promise<string>`

## Server Requirements

Your update server should provide an endpoint that returns JSON in this format:

```json
{
  "available": true,
  "version": "1.0.1",
  "downloadUrl": "https://your-server.com/bundles/1.0.1/bundle.js",
  "changelog": "Bug fixes and improvements",
  "forceUpdate": false
}
```

## Security Considerations

- Always use HTTPS for update URLs
- Verify bundle integrity using checksums
- Implement proper authentication for your update endpoints
- Consider code signing for production bundles

## License

MIT
