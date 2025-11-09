const Joi = require('joi');

/**
 * Post Validation Schemas
 */

const createPostSchema = Joi.object({
  contentText: Joi.string()
    .min(1)
    .max(5000)
    .required()
    .messages({
      'string.min': 'Post content cannot be empty',
      'string.max': 'Post content cannot exceed 5000 characters',
      'any.required': 'Post content is required'
    }),
  
  imageUrl: Joi.string()
    .uri()
    .optional()
    .allow(''),
  
  hashtags: Joi.alternatives()
    .try(
      Joi.array().items(Joi.string()),
      Joi.string() // Allow JSON string that will be parsed
    )
    .optional(),
  
  mentions: Joi.alternatives()
    .try(
      Joi.array().items(Joi.string()),
      Joi.string() // Allow JSON string that will be parsed
    )
    .optional(),
  
  visibility: Joi.string()
    .valid('public', 'friends', 'private')
    .default('public')
});

const updatePostSchema = Joi.object({
  contentText: Joi.string()
    .min(1)
    .max(5000)
    .optional()
    .messages({
      'string.min': 'Post content cannot be empty',
      'string.max': 'Post content cannot exceed 5000 characters'
    }),
  
  imageUrl: Joi.string()
    .uri()
    .optional()
    .allow(''),
  
  hashtags: Joi.alternatives()
    .try(
      Joi.array().items(Joi.string()),
      Joi.string()
    )
    .optional(),
  
  mentions: Joi.alternatives()
    .try(
      Joi.array().items(Joi.string()),
      Joi.string()
    )
    .optional(),
  
  visibility: Joi.string()
    .valid('public', 'friends', 'private')
    .optional()
});

const commentSchema = Joi.object({
  text: Joi.string()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'string.min': 'Comment cannot be empty',
      'string.max': 'Comment cannot exceed 1000 characters',
      'any.required': 'Comment text is required'
    })
});

module.exports = {
  createPostSchema,
  updatePostSchema,
  commentSchema
};
