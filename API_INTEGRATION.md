# API Integration Guide

This guide explains how the React Native OTA Update module integrates with the Node.js API server.

## Overview

The mobile module communicates with the API server through two main endpoints:
- **Check Update**: `GET /api/check-update` - Checks if a newer version is available
- **Download Bundle**: `GET /api/download/:version` - Downloads the JavaScript bundle

## API Endpoints

### 1. Check for Updates

**Endpoint**: `GET /api/check-update`

**Query Parameters**:
- `version` (required): Current app version (e.g., "1.0.0")
- `platform` (optional): Platform type ("ios" or "android", defaults to "ios")

**Example Request**:
```bash
curl "http://localhost:3000/api/check-update?version=1.0.0&platform=ios"
```

**Response Format**:
```json
{
  "available": true,
  "version": "1.0.1",
  "downloadUrl": "http://localhost:3000/api/download/1.0.1?platform=ios",
  "changelog": "Bug fixes and improvements",
  "forceUpdate": false,
  "checksum": "sha256:abc123...",
  "size": 1024000
}
```

**Response Fields**:
- `available`: Boolean indicating if an update is available
- `version`: Version string of the available update
- `downloadUrl`: Direct URL to download the bundle
- `changelog`: Description of changes in the update
- `forceUpdate`: Boolean indicating if update is mandatory
- `checksum`: SHA256 checksum for integrity verification
- `size`: Size of the bundle in bytes

### 2. Download Bundle

**Endpoint**: `GET /api/download/:version`

**Path Parameters**:
- `version`: Version to download (e.g., "1.0.1")

**Query Parameters**:
- `platform` (optional): Platform type ("ios" or "android", defaults to "ios")

**Example Request**:
```bash
curl "http://localhost:3000/api/download/1.0.1?platform=ios"
```

**Response**:
- **Content-Type**: `application/javascript`
- **Body**: JavaScript bundle content
- **Headers**:
  - `X-Checksum`: SHA256 checksum for verification
  - `ETag`: Entity tag for caching
  - `Cache-Control`: Caching directives

## Mobile Module Configuration

### Basic Configuration

```typescript
import OTAUpdate from 'react-native-ota-update';

const config: OTAConfig = {
  updateUrl: 'http://localhost:3000/api/check-update',
  bundleUrl: 'http://localhost:3000/api/download', // Base URL for downloads
  currentVersion: '1.0.0',
  checkInterval: 300000, // 5 minutes
  autoDownload: false,
  autoInstall: false,
  retryAttempts: 3,
  retryDelay: 5000,
  headers: {
    'X-API-Key': 'your-api-key', // Optional
  },
  onProgress: (progress) => {
    console.log('Download progress:', progress);
  },
  onError: (error) => {
    console.error('OTA Error:', error);
  },
};

OTAUpdate.configure(config);
```

### Advanced Configuration

```typescript
const config: OTAConfig = {
  updateUrl: 'https://api.yourapp.com/check-update',
  bundleUrl: 'https://api.yourapp.com/download',
  currentVersion: '1.0.0',
  checkInterval: 600000, // 10 minutes
  autoDownload: true,    // Automatically download updates
  autoInstall: false,    // Manual installation
  retryAttempts: 5,
  retryDelay: 10000,
  headers: {
    'Authorization': 'Bearer your-jwt-token',
    'X-API-Key': 'your-api-key',
    'X-App-Version': '1.0.0',
  },
  onProgress: (progress) => {
    // Update UI with download progress
    setDownloadProgress(progress.percentage);
  },
  onError: (error) => {
    // Handle errors appropriately
    if (error.code === 'NETWORK_ERROR') {
      showRetryDialog();
    } else {
      showErrorDialog(error.message);
    }
  },
};
```

## Usage Examples

### 1. Manual Update Check

```typescript
const checkForUpdate = async () => {
  try {
    const update = await OTAUpdate.checkForUpdate();
    
    if (update.available) {
      console.log(`Update available: ${update.version}`);
      console.log(`Changelog: ${update.changelog}`);
      
      // Show update dialog to user
      showUpdateDialog(update);
    } else {
      console.log('No updates available');
    }
  } catch (error) {
    console.error('Failed to check for updates:', error);
  }
};
```

### 2. Download and Install Update

```typescript
const downloadAndInstall = async () => {
  try {
    // Check for update first
    const update = await OTAUpdate.checkForUpdate();
    if (!update.available) return;

    // Download the update
    const downloadResult = await OTAUpdate.downloadUpdate();
    if (!downloadResult.success) {
      throw new Error(downloadResult.error);
    }

    // Install the update
    const installResult = await OTAUpdate.installUpdate();
    if (!installResult.success) {
      throw new Error(installResult.error);
    }

    console.log('Update installed successfully');
  } catch (error) {
    console.error('Update failed:', error);
  }
};
```

### 3. Automatic Updates

```typescript
// Start automatic checking
OTAUpdate.startAutoCheck();

// Stop automatic checking
OTAUpdate.stopAutoCheck();
```

### 4. Progress Tracking

```typescript
const downloadWithProgress = async () => {
  const update = await OTAUpdate.checkForUpdate();
  if (!update.available) return;

  const downloadResult = await OTAUpdate.downloadUpdate((progress) => {
    console.log(`Downloaded: ${progress.bytesWritten}/${progress.totalBytes} bytes`);
    console.log(`Progress: ${progress.percentage}%`);
    
    // Update UI
    setDownloadProgress(progress.percentage);
  });

  if (downloadResult.success) {
    console.log('Download completed');
  }
};
```

## Error Handling

### Common Error Codes

- `NETWORK_ERROR`: Network connection issues
- `DOWNLOAD_ERROR`: Bundle download failed
- `INSTALL_ERROR`: Bundle installation failed
- `CONFIG_ERROR`: Invalid configuration
- `VERSION_ERROR`: Invalid version format

### Error Handling Example

```typescript
const handleUpdate = async () => {
  try {
    const update = await OTAUpdate.checkForUpdate();
    if (!update.available) return;

    const result = await OTAUpdate.downloadUpdate();
    if (!result.success) {
      throw new Error(result.error);
    }

    await OTAUpdate.installUpdate();
  } catch (error) {
    if (error.code === 'NETWORK_ERROR') {
      // Show retry option
      showRetryDialog();
    } else if (error.code === 'DOWNLOAD_ERROR') {
      // Show download failed message
      showErrorMessage('Download failed. Please try again.');
    } else {
      // Show generic error
      showErrorMessage('Update failed. Please try again later.');
    }
  }
};
```

## Security Considerations

### API Authentication

The API supports optional authentication via API keys or JWT tokens:

```typescript
const config: OTAConfig = {
  // ... other config
  headers: {
    'X-API-Key': 'your-secure-api-key',
    'Authorization': 'Bearer your-jwt-token',
  },
};
```

### Bundle Verification

The API provides checksums for bundle verification:

```typescript
const update = await OTAUpdate.checkForUpdate();
if (update.available && update.checksum) {
  // Verify bundle integrity after download
  const downloadedChecksum = calculateChecksum(downloadedBundle);
  if (downloadedChecksum !== update.checksum) {
    throw new Error('Bundle integrity check failed');
  }
}
```

## Testing

### Test API Endpoints

```bash
# Test health endpoint
curl http://localhost:3000/api/health

# Test check update endpoint
curl "http://localhost:3000/api/check-update?version=1.0.0&platform=ios"

# Test download endpoint
curl "http://localhost:3000/api/download/1.0.1?platform=ios"
```

### Test Mobile Module

```typescript
// Test configuration
const testConfig: OTAConfig = {
  updateUrl: 'http://localhost:3000/api/check-update',
  bundleUrl: 'http://localhost:3000/api/download',
  currentVersion: '1.0.0',
  // ... other config
};

OTAUpdate.configure(testConfig);

// Test update check
const update = await OTAUpdate.checkForUpdate();
console.log('Update available:', update.available);
```

## Deployment

### API Server Deployment

1. **Environment Variables**:
   ```bash
   PORT=3000
   STORAGE_PROVIDER=local
   LOCAL_STORAGE_PATH=./bundles
   JWT_SECRET=your-secret-key
   API_KEY=your-api-key
   ```

2. **Start Server**:
   ```bash
   cd api
   npm install
   npm start
   ```

3. **Upload Bundles**:
   ```bash
   curl -X POST http://localhost:3000/api/bundles/upload \
     -H "X-API-Key: your-api-key" \
     -F "bundle=@path/to/bundle.js" \
     -F "version=1.0.1" \
     -F "platform=ios" \
     -F "changelog=Bug fixes and improvements"
   ```

### Mobile App Integration

1. **Install Module**:
   ```bash
   npm install react-native-ota-update
   ```

2. **Configure Module**:
   ```typescript
   import OTAUpdate from 'react-native-ota-update';
   
   OTAUpdate.configure({
     updateUrl: 'https://api.yourapp.com/check-update',
     bundleUrl: 'https://api.yourapp.com/download',
     currentVersion: '1.0.0',
     // ... other config
   });
   ```

3. **Use in App**:
   ```typescript
   const checkForUpdates = async () => {
     const update = await OTAUpdate.checkForUpdate();
     if (update.available) {
       // Handle update
     }
   };
   ```

## Troubleshooting

### Common Issues

1. **Network Errors**:
   - Check API server is running
   - Verify network connectivity
   - Check CORS configuration

2. **Download Errors**:
   - Verify bundle exists on server
   - Check file permissions
   - Verify storage configuration

3. **Installation Errors**:
   - Check device storage space
   - Verify bundle integrity
   - Check file permissions

### Debug Mode

Enable debug logging:

```typescript
const config: OTAConfig = {
  // ... other config
  onError: (error) => {
    console.log('OTA Debug:', {
      code: error.code,
      message: error.message,
      details: error.details,
    });
  },
};
```

## Conclusion

The React Native OTA Update module provides a seamless way to deliver JavaScript updates to your mobile app. By integrating with the Node.js API server, you can manage updates centrally and provide a smooth user experience.

For more information, see the individual documentation files:
- [Mobile Module API](mobile/docs/API.md)
- [API Server Documentation](api/README.md)
- [Testing Guide](TESTING.md)
