const express = require('express');
const multer = require('multer');
const { validate, schemas } = require('../middleware/validation');
const { authenticateApiKey, optionalAuth } = require('../middleware/auth');
const UpdateController = require('../controllers/UpdateController');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/javascript' || file.originalname.endsWith('.js')) {
      cb(null, true);
    } else {
      cb(new Error('Only JavaScript files are allowed'), false);
    }
  }
});

// Health check endpoint (no auth required)
router.get('/health', UpdateController.health.bind(UpdateController));

// Check for updates endpoint (mobile module compatible)
router.get('/check-update', 
  optionalAuth,
  validate(schemas.checkUpdate, 'query'),
  UpdateController.checkForUpdate.bind(UpdateController)
);

// Download bundle endpoint (mobile module compatible)
router.get('/download/:version', 
  optionalAuth,
  UpdateController.downloadBundle.bind(UpdateController)
);

// Legacy bundle endpoint for admin
router.get('/bundles/:platform/:version', 
  optionalAuth,
  UpdateController.getBundle.bind(UpdateController)
);

// Upload bundle endpoint (requires API key)
router.post('/bundles/upload',
  authenticateApiKey,
  upload.single('bundle'),
  validate(schemas.uploadBundle, 'body'),
  UpdateController.uploadBundle.bind(UpdateController)
);

// List bundles endpoint
router.get('/bundles',
  authenticateApiKey,
  validate(schemas.listBundles, 'query'),
  UpdateController.listBundles.bind(UpdateController)
);

// Delete bundle endpoint
router.delete('/bundles/:platform/:version',
  authenticateApiKey,
  UpdateController.deleteBundle.bind(UpdateController)
);

// Error handling middleware
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File too large. Maximum size is 50MB.',
        available: false
      });
    }
  }
  
  if (error.message === 'Only JavaScript files are allowed') {
    return res.status(400).json({
      error: 'Only JavaScript files are allowed',
      available: false
    });
  }

  console.error('Route error:', error);
  res.status(500).json({
    error: 'Internal server error',
    available: false
  });
});

module.exports = router;
