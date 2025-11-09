/**
 * Central export for all data access layer modules
 * Use this for convenient imports across the application
 */

const userDAL = require('./userDAL');
const postDAL = require('./postDAL');
const clubDAL = require('./clubDAL');
const commentDAL = require('./commentDAL');
const likeDAL = require('./likeDAL');

module.exports = {
  userDAL,
  postDAL,
  clubDAL,
  commentDAL,
  likeDAL
};
