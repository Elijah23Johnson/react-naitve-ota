# React Native OTA Update API

A configurable Node.js API server for React Native over-the-air (OTA) updates with support for multiple storage providers including Google Cloud Storage, AWS S3, and local file system.

## Features

- 🔄 **Configurable Storage Providers**: Google Cloud Storage, AWS S3, or Local File System
- 📱 **React Native OTA Support**: Check for updates, download bundles, and manage versions
- 🔒 **Security**: API key authentication, rate limiting, and input validation
- 📊 **Monitoring**: Comprehensive logging and health checks
- 🚀 **Production Ready**: Error handling, graceful shutdown, and performance optimizations
- 📝 **TypeScript Support**: Full type definitions and validation

## Quick Start

### 1. Installation

```bash
cd api
npm install
```

### 2. Configuration

Copy the example environment file and configure it:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Storage Provider (choose one)
STORAGE_PROVIDER=google-cloud
# STORAGE_PROVIDER=aws-s3
# STORAGE_PROVIDER=local

# Google Cloud Storage Configuration
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_BUCKET_NAME=your-bucket-name
GOOGLE_CLOUD_KEY_FILE=path/to/service-account-key.json

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket-name

# Local Storage Configuration
LOCAL_STORAGE_PATH=./storage

# Security
JWT_SECRET=your-jwt-secret-key
API_KEY=your-api-key
```

### 3. Start the Server

```bash
# Development
npm run dev

# Production
npm start
```

## Storage Providers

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

## API Endpoints

### Health Check

```http
GET /api/health
```

Returns server status and available versions.

### Check for Updates

```http
GET /api/check-update?version=1.0.0&platform=ios
```

**Query Parameters:**
- `version` (required): Current app version (format: x.y.z)
- `platform` (optional): Platform (ios/android)

**Response:**
```json
{
  "available": true,
  "version": "1.0.1",
  "downloadUrl": "https://storage.googleapis.com/bucket/bundles/ios/1.0.1.js",
  "changelog": "Bug fixes and improvements",
  "forceUpdate": false,
  "checksum": "sha256:abc123...",
  "size": 1024000
}
```

### Download Bundle

```http
GET /api/bundles/ios/1.0.1
```

Downloads the JavaScript bundle file.

### Upload Bundle

```http
POST /api/bundles/upload
Content-Type: multipart/form-data
X-API-Key: your-api-key

{
  "version": "1.0.1",
  "platform": "ios",
  "changelog": "Bug fixes and improvements",
  "forceUpdate": false,
  "bundle": <file>
}
```

### List Bundles

```http
GET /api/bundles?platform=ios&limit=50&offset=0
X-API-Key: your-api-key
```

### Delete Bundle

```http
DELETE /api/bundles/ios/1.0.1
X-API-Key: your-api-key
```

## Usage with React Native

Update your React Native OTA configuration:

```javascript
import OTAUpdate from 'react-native-ota-update';

OTAUpdate.configure({
  updateUrl: 'https://your-api.com/api/check-update',
  bundleUrl: 'https://your-api.com/api/bundles',
  currentVersion: '1.0.0',
  autoDownload: true,
  autoInstall: false,
  headers: {
    'X-API-Key': 'your-api-key'
  }
});
```

## Bundle Structure

The API expects bundles to be organized as follows:

```
bundles/
├── ios/
│   ├── 1.0.0.js
│   ├── 1.0.1.js
│   └── 1.1.0.js
└── android/
    ├── 1.0.0.js
    ├── 1.0.1.js
    └── 1.1.0.js
```

## Security

### API Key Authentication

All write operations (upload, delete) require an API key:

```http
X-API-Key: your-api-key
```

### Rate Limiting

- Default: 100 requests per 15 minutes per IP
- Configurable via environment variables

### Input Validation

- Version format validation (x.y.z)
- File type validation (JavaScript only)
- File size limits (50MB max)

## Monitoring

### Logging

- Structured JSON logging
- Log rotation (5MB files, 5 files max)
- Separate error logs
- Console output in development

### Health Checks

```bash
curl http://localhost:3000/api/health
```

## Development

### Running Tests

```bash
npm test
```

### Linting

```bash
npm run lint
npm run lint:fix
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `STORAGE_PROVIDER` | Storage provider | local |
| `JWT_SECRET` | JWT secret key | required |
| `API_KEY` | API key for write operations | required |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | 900000 |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | 100 |

## Deployment

### Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
```

### PM2

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'ota-api',
    script: 'src/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
};
```

## License

MIT
