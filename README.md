# React Native OTA Update System

A complete solution for over-the-air (OTA) updates in React Native applications, including both the mobile module and a configurable API server with support for multiple storage providers.

## 🏗️ Project Structure

```
react-native-ota-update/
├── mobile/                    # React Native OTA Update Module
│   ├── src/                   # TypeScript source code
│   ├── ios/                   # iOS native implementation
│   ├── android/               # Android native implementation
│   ├── examples/              # Usage examples
│   ├── docs/                  # Mobile module documentation
│   └── README.md              # Mobile module README
├── api/                       # Node.js API Server
│   ├── src/                   # Server source code
│   ├── examples/              # Server examples
│   └── README.md              # API server README
└── README.md                  # This file
```

## 🚀 Quick Start

### 1. Mobile Module

The React Native module for handling OTA updates in your mobile app.

```bash
cd mobile
npm install
npm run build
```

**Installation in your React Native app:**
```bash
npm install react-native-ota-update
```

**Basic usage:**
```javascript
import OTAUpdate from 'react-native-ota-update';

OTAUpdate.configure({
  updateUrl: 'https://your-api.com/api/check-update',
  bundleUrl: 'https://your-api.com/api/bundles',
  currentVersion: '1.0.0',
  autoDownload: true,
  autoInstall: false
});

// Check for updates
const updateInfo = await OTAUpdate.checkForUpdate();
if (updateInfo.available) {
  await OTAUpdate.downloadUpdate();
  await OTAUpdate.installUpdate();
}
```

### 2. API Server

The configurable Node.js API server with support for multiple storage providers.

```bash
cd api
npm install
cp env.example .env
# Configure your .env file
npm start
```

**Supported Storage Providers:**
- Google Cloud Storage
- AWS S3
- Local File System

**Configuration:**
```env
STORAGE_PROVIDER=google-cloud
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_BUCKET_NAME=your-bucket-name
```

## 📱 Mobile Module Features

- 🔄 **Automatic Version Checking**: Check for updates from your server
- 📥 **Bundle Downloading**: Download JavaScript bundles with progress tracking
- 🔧 **Easy Configuration**: Simple setup with configurable URLs
- 📱 **Cross-Platform**: Full support for iOS and Android
- 🛡️ **Error Handling**: Comprehensive error handling and retry logic
- 🔒 **Security**: Bundle verification and secure downloads
- 📊 **Progress Tracking**: Real-time download progress callbacks
- 🎯 **TypeScript**: Complete TypeScript support

## 🌐 API Server Features

- 🔄 **Configurable Storage**: Google Cloud Storage, AWS S3, or Local File System
- 📱 **React Native OTA Support**: Check for updates, download bundles, manage versions
- 🔒 **Security**: API key authentication, rate limiting, input validation
- 📊 **Monitoring**: Comprehensive logging and health checks
- 🚀 **Production Ready**: Error handling, graceful shutdown, performance optimizations
- 📝 **TypeScript Support**: Full type definitions and validation

## 📚 Documentation

### Mobile Module
- [Mobile Module README](mobile/README.md) - Installation and usage guide
- [API Reference](mobile/docs/API.md) - Complete API documentation
- [Server Setup Guide](mobile/docs/ServerSetup.md) - Server configuration guide

### API Server
- [API Server README](api/README.md) - Server setup and configuration
- [Storage Providers](api/README.md#storage-providers) - Google Cloud, AWS S3, Local
- [API Endpoints](api/README.md#api-endpoints) - Complete endpoint documentation

## 🔧 Configuration Examples

### Google Cloud Storage
```env
STORAGE_PROVIDER=google-cloud
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_BUCKET_NAME=your-bucket-name
GOOGLE_CLOUD_KEY_FILE=path/to/service-account-key.json
```

### AWS S3
```env
STORAGE_PROVIDER=aws-s3
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket-name
```

### Local File System
```env
STORAGE_PROVIDER=local
LOCAL_STORAGE_PATH=./storage
```

## 🚀 Getting Started

1. **Set up the API Server:**
   ```bash
   cd api
   npm install
   cp env.example .env
   # Configure your .env file
   npm start
   ```

2. **Install the Mobile Module:**
   ```bash
   npm install react-native-ota-update
   ```

3. **Configure in your React Native app:**
   ```javascript
   import OTAUpdate from 'react-native-ota-update';
   
   OTAUpdate.configure({
     updateUrl: 'https://your-api.com/api/check-update',
     bundleUrl: 'https://your-api.com/api/bundles',
     currentVersion: '1.0.0'
   });
   ```

4. **Upload your first bundle:**
   ```bash
   curl -X POST https://your-api.com/api/bundles/upload \
     -H "X-API-Key: your-api-key" \
     -F "bundle=@your-bundle.js" \
     -F "version=1.0.1" \
     -F "platform=ios"
   ```

## 🔒 Security

- **HTTPS Required**: All communication must use HTTPS in production
- **API Key Authentication**: Secure API endpoints with API keys
- **Bundle Verification**: Checksum verification for downloaded bundles
- **Rate Limiting**: Prevent abuse with configurable rate limits
- **Input Validation**: Comprehensive input validation and sanitization

## 📊 Monitoring

- **Health Checks**: Built-in health check endpoints
- **Comprehensive Logging**: Structured logging with Winston
- **Error Tracking**: Detailed error reporting and tracking
- **Performance Metrics**: Built-in performance monitoring

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Mobile Module Issues**: [Mobile Module Issues](mobile/README.md#support)
- **API Server Issues**: [API Server Issues](api/README.md#support)
- **General Questions**: [GitHub Discussions](https://github.com/yourusername/react-native-ota-update/discussions)

---

This OTA update system provides a complete solution for over-the-air updates in React Native apps, with enterprise-grade features like security, reliability, and comprehensive configuration options.