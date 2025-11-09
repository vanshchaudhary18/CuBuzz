const { ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Validation middleware factory
 * Creates middleware that validates request data against a Joi schema
 * 
 * @param {Joi.Schema} schema - Joi validation schema
 * @param {string} property - Request property to validate ('body', 'query', 'params')
 * @returns {Function} Express middleware
 */
function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false, // Return all errors, not just the first
      stripUnknown: true // Remove unknown properties
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.validation('Validation failed', {
        path: req.path,
        method: req.method,
        errors
      });

      throw new ValidationError('Validation failed', errors);
    }

    // Replace request property with validated (and sanitized) value
    req[property] = value;
    next();
  };
}

/**
 * Validation middleware for multipart/form-data
 * Handles JSON strings that need to be parsed (from FormData)
 */
function validateFormData(schema) {
  return (req, res, next) => {
    // Parse JSON strings from FormData
    const data = { ...req.body };
    
    // Common fields that might be JSON strings
    const jsonFields = ['hashtags', 'mentions', 'interests'];
    
    jsonFields.forEach(field => {
      if (data[field] && typeof data[field] === 'string') {
        try {
          data[field] = JSON.parse(data[field]);
        } catch (e) {
          // If parsing fails, leave as is - validation will catch it
        }
      }
    });

    // Validate the parsed data
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.validation('Form data validation failed', {
        path: req.path,
        method: req.method,
        errors
      });

      throw new ValidationError('Validation failed', errors);
    }

    // Replace request body with validated value
    req.body = value;
    next();
  };
}

module.exports = {
  validate,
  validateFormData
};
