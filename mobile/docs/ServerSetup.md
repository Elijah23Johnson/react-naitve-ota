# Server Setup Guide

This guide explains how to set up a server to support OTA updates for your React Native app.

## Overview

Your server needs to provide two main endpoints:
1. **Update Check Endpoint** - Returns information about available updates
2. **Bundle Download Endpoint** - Serves the actual JavaScript bundles

## Update Check Endpoint

### Endpoint: `GET /api/check-update`

This endpoint should check if an update is available for the requesting app version.

#### Request Headers

The client will send these headers:
- `X-App-Version`: Current app version (e.g., "1.0.0")
- `Content-Type`: "application/json"
- Any custom headers you configured

#### Response Format

```json
{
  "available": true,
  "version": "1.0.1",
  "downloadUrl": "https://your-server.com/bundles/1.0.1/bundle.js",
  "changelog": "Bug fixes and performance improvements",
  "forceUpdate": false,
  "checksum": "sha256:abc123def456..."
}
```

#### Example Implementation (Node.js/Express)

```javascript
const express = require('express');
const app = express();

// Mock database of available versions
const availableVersions = {
  '1.0.0': {
    version: '1.0.1',
    downloadUrl: 'https://your-server.com/bundles/1.0.1/bundle.js',
    changelog: 'Bug fixes and performance improvements',
    forceUpdate: false,
    checksum: 'sha256:abc123def456...'
  }
};

app.get('/api/check-update', (req, res) => {
  const currentVersion = req.headers['x-app-version'];
  
  if (!currentVersion) {
    return res.status(400).json({ error: 'Missing X-App-Version header' });
  }

  const updateInfo = availableVersions[currentVersion];
  
  if (!updateInfo) {
    return res.json({
      available: false,
      version: currentVersion,
      downloadUrl: '',
      changelog: '',
      forceUpdate: false
    });
  }

  res.json({
    available: true,
    ...updateInfo
  });
});

app.listen(3000, () => {
  console.log('Update server running on port 3000');
});
```

## Bundle Download Endpoint

### Endpoint: `GET /bundles/{version}/bundle.js`

This endpoint serves the actual JavaScript bundle files.

#### Example Implementation (Node.js/Express)

```javascript
const path = require('path');
const fs = require('fs');

app.get('/bundles/:version/bundle.js', (req, res) => {
  const version = req.params.version;
  const bundlePath = path.join(__dirname, 'bundles', version, 'bundle.js');
  
  if (!fs.existsSync(bundlePath)) {
    return res.status(404).json({ error: 'Bundle not found' });
  }

  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Content-Length', fs.statSync(bundlePath).size);
  
  const stream = fs.createReadStream(bundlePath);
  stream.pipe(res);
});
```

## Security Considerations

### 1. Authentication

Add authentication to protect your update endpoints:

```javascript
const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

app.get('/api/check-update', authenticateToken, (req, res) => {
  // Your update check logic
});
```

### 2. Bundle Verification

Implement checksum verification to ensure bundle integrity:

```javascript
const crypto = require('crypto');

function calculateChecksum(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  const hashSum = crypto.createHash('sha256');
  hashSum.update(fileBuffer);
  return hashSum.digest('hex');
}

// When serving bundles
app.get('/bundles/:version/bundle.js', (req, res) => {
  const version = req.params.version;
  const bundlePath = path.join(__dirname, 'bundles', version, 'bundle.js');
  
  if (!fs.existsSync(bundlePath)) {
    return res.status(404).json({ error: 'Bundle not found' });
  }

  const checksum = calculateChecksum(bundlePath);
  res.setHeader('X-Checksum', `sha256:${checksum}`);
  
  // Serve the bundle
  res.sendFile(bundlePath);
});
```

### 3. Rate Limiting

Implement rate limiting to prevent abuse:

```javascript
const rateLimit = require('express-rate-limit');

const updateCheckLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many update checks, please try again later.'
});

app.use('/api/check-update', updateCheckLimiter);
```

### 4. HTTPS

Always use HTTPS in production to prevent man-in-the-middle attacks:

```javascript
const https = require('https');
const fs = require('fs');

const options = {
  key: fs.readFileSync('path/to/private-key.pem'),
  cert: fs.readFileSync('path/to/certificate.pem')
};

https.createServer(options, app).listen(443, () => {
  console.log('HTTPS server running on port 443');
});
```

## Bundle Generation

### 1. Create Production Bundle

For React Native, create a production bundle:

```bash
# For iOS
npx react-native bundle --platform ios --dev false --entry-file index.js --bundle-output ios/main.jsbundle

# For Android
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle
```

### 2. Bundle Structure

Organize your bundles in a clear directory structure:

```
bundles/
├── 1.0.0/
│   ├── bundle.js
│   └── metadata.json
├── 1.0.1/
│   ├── bundle.js
│   └── metadata.json
└── 1.1.0/
    ├── bundle.js
    └── metadata.json
```

### 3. Metadata File

Include metadata with each bundle:

```json
{
  "version": "1.0.1",
  "buildDate": "2023-12-01T10:00:00Z",
  "changelog": "Bug fixes and performance improvements",
  "forceUpdate": false,
  "checksum": "sha256:abc123def456...",
  "bundleSize": 1024000
}
```

## Deployment

### 1. Using Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
```

### 2. Using PM2

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'ota-update-server',
    script: 'server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
};
```

### 3. Using Nginx

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /bundles/ {
        alias /path/to/bundles/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

## Monitoring

### 1. Logging

Implement comprehensive logging:

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

app.get('/api/check-update', (req, res) => {
  logger.info('Update check requested', {
    version: req.headers['x-app-version'],
    ip: req.ip,
    userAgent: req.headers['user-agent']
  });
  
  // Your update check logic
});
```

### 2. Metrics

Track important metrics:

```javascript
const prometheus = require('prom-client');

const updateCheckCounter = new prometheus.Counter({
  name: 'update_checks_total',
  help: 'Total number of update checks',
  labelNames: ['version', 'status']
});

const bundleDownloadCounter = new prometheus.Counter({
  name: 'bundle_downloads_total',
  help: 'Total number of bundle downloads',
  labelNames: ['version']
});

app.get('/api/check-update', (req, res) => {
  const version = req.headers['x-app-version'];
  
  try {
    // Your update check logic
    updateCheckCounter.inc({ version, status: 'success' });
  } catch (error) {
    updateCheckCounter.inc({ version, status: 'error' });
    throw error;
  }
});
```

## Testing

### 1. Unit Tests

```javascript
const request = require('supertest');
const app = require('./server');

describe('Update Check Endpoint', () => {
  test('should return update info for valid version', async () => {
    const response = await request(app)
      .get('/api/check-update')
      .set('X-App-Version', '1.0.0')
      .expect(200);

    expect(response.body.available).toBe(true);
    expect(response.body.version).toBe('1.0.1');
  });

  test('should return no update for latest version', async () => {
    const response = await request(app)
      .get('/api/check-update')
      .set('X-App-Version', '1.0.1')
      .expect(200);

    expect(response.body.available).toBe(false);
  });
});
```

### 2. Integration Tests

```javascript
describe('Bundle Download', () => {
  test('should serve bundle file', async () => {
    const response = await request(app)
      .get('/bundles/1.0.1/bundle.js')
      .expect(200);

    expect(response.headers['content-type']).toBe('application/javascript');
    expect(response.text).toContain('__d('); // React Native bundle signature
  });
});
```

This completes the server setup guide. Your server should now be able to handle OTA update requests from your React Native app.
