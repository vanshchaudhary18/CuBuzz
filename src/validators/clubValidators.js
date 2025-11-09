const Joi = require('joi');

/**
 * Club Validation Schemas
 */

const createClubSchema = Joi.object({
  name: Joi.string()
    .min(3)
    .max(100)
    .required()
    .messages({
      'string.min': 'Club name must be at least 3 characters long',
      'string.max': 'Club name cannot exceed 100 characters',
      'any.required': 'Club name is required'
    }),
  
  description: Joi.string()
    .min(10)
    .max(2000)
    .required()
    .messages({
      'string.min': 'Description must be at least 10 characters long',
      'string.max': 'Description cannot exceed 2000 characters',
      'any.required': 'Description is required'
    }),
  
  category: Joi.string()
    .valid('academic', 'sports', 'arts', 'technology', 'social', 'cultural', 'other')
    .required()
    .messages({
      'any.only': 'Category must be one of: academic, sports, arts, technology, social, cultural, other',
      'any.required': 'Category is required'
    }),
  
  avatarUrl: Joi.string()
    .uri()
    .optional()
    .allow('')
});

const createEventSchema = Joi.object({
  title: Joi.string()
    .min(3)
    .max(200)
    .required()
    .messages({
      'string.min': 'Event title must be at least 3 characters long',
      'string.max': 'Event title cannot exceed 200 characters',
      'any.required': 'Event title is required'
    }),
  
  description: Joi.string()
    .max(2000)
    .optional()
    .allow(''),
  
  date: Joi.date()
    .min('now')
    .required()
    .messages({
      'date.min': 'Event date must be in the future',
      'any.required': 'Event date is required'
    }),
  
  location: Joi.string()
    .max(200)
    .optional()
    .allow('')
});

module.exports = {
  createClubSchema,
  createEventSchema
};
