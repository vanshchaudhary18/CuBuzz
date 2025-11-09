/**
 * Mock S3 Utility for Testing
 * Mocks AWS S3 upload/delete operations without requiring actual S3 connection
 */

const s3Module = require('../../src/utils/s3');

/**
 * Enable S3 mocking for tests
 * Replaces uploadToS3 and deleteFromS3 with mock implementations
 */
function enableS3Mock() {
  // Store original functions
  const originalUploadToS3 = s3Module.uploadToS3;
  const originalDeleteFromS3 = s3Module.deleteFromS3;
  const originalIsS3Configured = s3Module.isS3Configured;

  // Mock uploadToS3 - returns fake S3 URL
  s3Module.uploadToS3 = jest.fn(async (file) => {
    if (!file) {
      throw new Error('File is required');
    }

    const timestamp = Date.now();
    const filename = file.originalname || 'test-file.jpg';
    const mockUrl = `https://mock-s3-bucket.s3.amazonaws.com/uploads/${timestamp}-${filename}`;
    
    console.log('🎭 Mock S3: File uploaded ->', mockUrl);
    return mockUrl;
  });

  // Mock deleteFromS3 - simulates deletion
  s3Module.deleteFromS3 = jest.fn(async (fileUrl) => {
    if (!fileUrl) {
      throw new Error('File URL is required');
    }

    const key = fileUrl.split('.com/')[1];
    console.log('🎭 Mock S3: File deleted ->', key);
    return;
  });

  // Mock isS3Configured - always return true in tests
  s3Module.isS3Configured = jest.fn(() => true);

  return {
    uploadToS3: s3Module.uploadToS3,
    deleteFromS3: s3Module.deleteFromS3,
    isS3Configured: s3Module.isS3Configured,
    restore: () => {
      s3Module.uploadToS3 = originalUploadToS3;
      s3Module.deleteFromS3 = originalDeleteFromS3;
      s3Module.isS3Configured = originalIsS3Configured;
    }
  };
}

/**
 * Disable S3 mocking and restore original functions
 */
function disableS3Mock() {
  jest.restoreAllMocks();
}

/**
 * Get mock upload calls for testing
 */
function getMockUploadCalls() {
  return s3Module.uploadToS3.mock?.calls || [];
}

/**
 * Clear mock upload history
 */
function clearMockUploadHistory() {
  if (s3Module.uploadToS3.mock) {
    s3Module.uploadToS3.mock.calls = [];
  }
}

module.exports = {
  enableS3Mock,
  disableS3Mock,
  getMockUploadCalls,
  clearMockUploadHistory
};
