const Joi = require('joi');

/**
 * User Validation Schemas
 */

const updateProfileSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name cannot exceed 100 characters'
    }),
  
  bio: Joi.string()
    .max(500)
    .optional()
    .allow(''),
  
  department: Joi.string()
    .max(100)
    .optional()
    .allow(''),
  
  interests: Joi.alternatives()
    .try(
      Joi.array().items(Joi.string()).max(20),
      Joi.string() // Allow JSON string that will be parsed
    )
    .optional(),
  
  avatarUrl: Joi.string()
    .uri()
    .optional()
    .allow('')
});

module.exports = {
  updateProfileSchema
};
