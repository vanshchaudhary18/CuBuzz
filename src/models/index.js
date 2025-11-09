/**
 * Central export for all Mongoose models
 */

const User = require('./User');
const Post = require('./Post');
const Club = require('./Club');
const Comment = require('./Comment');
const Like = require('./Like');

module.exports = {
  User,
  Post,
  Club,
  Comment,
  Like
};
