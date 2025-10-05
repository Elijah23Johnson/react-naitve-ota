const Joi = require('joi');

/**
 * Validation middleware factory
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property]);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details.map(detail => detail.message),
        available: false
      });
    }
    
    req[property] = value;
    next();
  };
};

// Validation schemas
const schemas = {
  checkUpdate: Joi.object({
    version: Joi.string().pattern(/^\d+\.\d+\.\d+$/).required(),
    platform: Joi.string().valid('ios', 'android').optional(),
    buildNumber: Joi.string().optional(),
  }),

  uploadBundle: Joi.object({
    version: Joi.string().pattern(/^\d+\.\d+\.\d+$/).required(),
    platform: Joi.string().valid('ios', 'android').optional(),
    changelog: Joi.string().optional(),
    forceUpdate: Joi.boolean().optional(),
  }),

  listBundles: Joi.object({
    platform: Joi.string().valid('ios', 'android').optional(),
    limit: Joi.number().integer().min(1).max(100).default(50),
    offset: Joi.number().integer().min(0).default(0),
  }),

  deleteBundle: Joi.object({
    version: Joi.string().pattern(/^\d+\.\d+\.\d+$/).required(),
    platform: Joi.string().valid('ios', 'android').optional(),
  }),
};

module.exports = {
  validate,
  schemas,
};
