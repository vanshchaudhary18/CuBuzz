/**
 * AWS S3 Upload Utility
 * Handles file uploads to S3 bucket (optional - fallback to local storage)
 */

// Try to load AWS SDK (optional dependency)
let AWS = null;
let s3 = null;

try {
  AWS = require('aws-sdk');
  
  // Configure AWS S3 (if credentials are provided)
  if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_BUCKET_NAME) {
    AWS.config.update({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1'
    });

    s3 = new AWS.S3();
    console.log('✅ AWS S3 configured successfully');
  } else {
    console.log('⚠️  AWS S3 credentials not provided - using local file storage');
  }
} catch (error) {
  console.log('⚠️  AWS SDK not installed - using local file storage');
}

/**
 * Upload file to S3
 * @param {Object} file - Multer file object
 * @returns {Promise<string>} - S3 file URL
 */
async function uploadToS3(file) {
  if (!s3) {
    throw new Error('S3 is not configured. Set AWS credentials in environment variables.');
  }

  const params = {
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: `uploads/${Date.now()}-${file.originalname}`,
    Body: file.buffer || require('fs').readFileSync(file.path),
    ContentType: file.mimetype,
    ACL: 'public-read'
  };

  try {
    const result = await s3.upload(params).promise();
    console.log('✅ File uploaded to S3:', result.Location);
    return result.Location;
  } catch (error) {
    console.error('❌ S3 upload error:', error);
    throw new Error('Failed to upload file to S3');
  }
}

/**
 * Delete file from S3
 * @param {string} fileUrl - S3 file URL
 * @returns {Promise<void>}
 */
async function deleteFromS3(fileUrl) {
  if (!s3) {
    throw new Error('S3 is not configured');
  }

  // Extract key from URL
  const key = fileUrl.split('.com/')[1];

  const params = {
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: key
  };

  try {
    await s3.deleteObject(params).promise();
    console.log('✅ File deleted from S3:', key);
  } catch (error) {
    console.error('❌ S3 delete error:', error);
    throw new Error('Failed to delete file from S3');
  }
}

/**
 * Check if S3 is configured
 * @returns {boolean}
 */
function isS3Configured() {
  return s3 !== null;
}

module.exports = {
  uploadToS3,
  deleteFromS3,
  isS3Configured
};
