require('dotenv').config();
const Joi = require('joi');

// Configuration schema
const configSchema = Joi.object({
  // Server configuration
  port: Joi.number().port().default(3000),
  nodeEnv: Joi.string().valid('development', 'production', 'test').default('development'),
  
  // Storage provider configuration
  storageProvider: Joi.string().valid('google-cloud', 'aws-s3', 'local').default('local'),
  
  // Google Cloud Storage configuration
  googleCloudProjectId: Joi.string().when('storageProvider', {
    is: 'google-cloud',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  googleCloudBucketName: Joi.string().when('storageProvider', {
    is: 'google-cloud',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  googleCloudKeyFile: Joi.string().optional(),
  
  // AWS S3 configuration
  awsAccessKeyId: Joi.string().when('storageProvider', {
    is: 'aws-s3',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  awsSecretAccessKey: Joi.string().when('storageProvider', {
    is: 'aws-s3',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  awsRegion: Joi.string().when('storageProvider', {
    is: 'aws-s3',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  awsS3BucketName: Joi.string().when('storageProvider', {
    is: 'aws-s3',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  
  // Local storage configuration
  localStoragePath: Joi.string().when('storageProvider', {
    is: 'local',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  
  // Security configuration
  jwtSecret: Joi.string().min(32).required(),
  apiKey: Joi.string().min(16).required(),
  
  // Rate limiting
  rateLimitWindowMs: Joi.number().positive().default(900000), // 15 minutes
  rateLimitMaxRequests: Joi.number().positive().default(100),
  
  // Logging
  logLevel: Joi.string().valid('error', 'warn', 'info', 'debug').default('info'),
  logFile: Joi.string().default('logs/app.log'),
  
  // CORS
  corsOrigin: Joi.string().default('*'),
});

// Load and validate configuration
const rawConfig = {
  port: process.env.PORT,
  nodeEnv: process.env.NODE_ENV,
  storageProvider: process.env.STORAGE_PROVIDER,
  
  // Google Cloud Storage
  googleCloudProjectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
  googleCloudBucketName: process.env.GOOGLE_CLOUD_BUCKET_NAME,
  googleCloudKeyFile: process.env.GOOGLE_CLOUD_KEY_FILE,
  
  // AWS S3
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  awsRegion: process.env.AWS_REGION,
  awsS3BucketName: process.env.AWS_S3_BUCKET_NAME,
  
  // Local storage
  localStoragePath: process.env.LOCAL_STORAGE_PATH,
  
  // Security
  jwtSecret: process.env.JWT_SECRET,
  apiKey: process.env.API_KEY,
  
  // Rate limiting
  rateLimitWindowMs: process.env.RATE_LIMIT_WINDOW_MS,
  rateLimitMaxRequests: process.env.RATE_LIMIT_MAX_REQUESTS,
  
  // Logging
  logLevel: process.env.LOG_LEVEL,
  logFile: process.env.LOG_FILE,
  
  // CORS
  corsOrigin: process.env.CORS_ORIGIN,
};

const { error, value: config } = configSchema.validate(rawConfig);

if (error) {
  console.error('Configuration validation error:', error.details);
  process.exit(1);
}

// Create storage-specific configuration
const getStorageConfig = () => {
  switch (config.storageProvider) {
    case 'google-cloud':
      return {
        projectId: config.googleCloudProjectId,
        bucketName: config.googleCloudBucketName,
        keyFile: config.googleCloudKeyFile,
      };
    case 'aws-s3':
      return {
        accessKeyId: config.awsAccessKeyId,
        secretAccessKey: config.awsSecretAccessKey,
        region: config.awsRegion,
        bucketName: config.awsS3BucketName,
      };
    case 'local':
      return {
        storagePath: config.localStoragePath,
      };
    default:
      throw new Error(`Unsupported storage provider: ${config.storageProvider}`);
  }
};

module.exports = {
  ...config,
  storageConfig: getStorageConfig(),
};
