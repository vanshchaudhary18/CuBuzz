/**
 * Performance Testing Helpers
 * Utilities for validating API response times
 */

/**
 * Measure execution time of an async function
 * @param {Function} fn - Async function to measure
 * @returns {Promise<{result: any, duration: number}>}
 */
async function measureTime(fn) {
  const startTime = Date.now();
  const result = await fn();
  const endTime = Date.now();
  const duration = endTime - startTime;

  return { result, duration };
}

/**
 * Assert that response time is within limit
 * @param {number} duration - Response time in milliseconds
 * @param {number} limit - Maximum allowed time in milliseconds (default: 500ms)
 * @param {string} operationName - Name of the operation for error message
 */
function assertPerformance(duration, limit = 500, operationName = 'Operation') {
  if (duration > limit) {
    throw new Error(
      `${operationName} took ${duration}ms, exceeding limit of ${limit}ms`
    );
  }
  console.log(`✅ ${operationName} completed in ${duration}ms (limit: ${limit}ms)`);
}

/**
 * Measure and validate request performance
 * @param {Function} requestFn - Supertest request function
 * @param {number} limit - Maximum allowed time in milliseconds (default: 500ms)
 * @param {string} operationName - Name of the operation
 * @returns {Promise<{response: any, duration: number}>}
 */
async function validateResponseTime(requestFn, limit = 500, operationName = 'Request') {
  const { result: response, duration } = await measureTime(requestFn);
  
  assertPerformance(duration, limit, operationName);
  
  return { response, duration };
}

/**
 * Supertest expectation helper for performance
 * Usage: .expect(expectPerformance(500, 'POST /api/posts'))
 */
function expectPerformance(limit = 500, operationName = 'Request') {
  const startTime = Date.now();
  
  return function(res) {
    const duration = Date.now() - startTime;
    
    if (duration > limit) {
      throw new Error(
        `${operationName} took ${duration}ms, exceeding limit of ${limit}ms`
      );
    }
    
    console.log(`⚡ ${operationName}: ${duration}ms`);
  };
}

/**
 * Performance statistics tracker
 */
class PerformanceTracker {
  constructor() {
    this.measurements = [];
  }

  /**
   * Add measurement
   * @param {string} operation - Operation name
   * @param {number} duration - Duration in milliseconds
   */
  add(operation, duration) {
    this.measurements.push({ operation, duration, timestamp: Date.now() });
  }

  /**
   * Get statistics for all measurements
   * @returns {Object} Stats object with avg, min, max, total
   */
  getStats() {
    if (this.measurements.length === 0) {
      return { count: 0, avg: 0, min: 0, max: 0, total: 0 };
    }

    const durations = this.measurements.map(m => m.duration);
    const total = durations.reduce((sum, d) => sum + d, 0);
    const avg = total / durations.length;
    const min = Math.min(...durations);
    const max = Math.max(...durations);

    return {
      count: this.measurements.length,
      avg: Math.round(avg),
      min,
      max,
      total
    };
  }

  /**
   * Get measurements grouped by operation
   * @returns {Object} Map of operation -> measurements array
   */
  getByOperation() {
    return this.measurements.reduce((acc, m) => {
      if (!acc[m.operation]) {
        acc[m.operation] = [];
      }
      acc[m.operation].push(m.duration);
      return acc;
    }, {});
  }

  /**
   * Print summary report
   */
  printSummary() {
    const stats = this.getStats();
    console.log('\n📊 Performance Summary:');
    console.log(`   Total requests: ${stats.count}`);
    console.log(`   Average time: ${stats.avg}ms`);
    console.log(`   Fastest: ${stats.min}ms`);
    console.log(`   Slowest: ${stats.max}ms`);
    
    const byOperation = this.getByOperation();
    console.log('\n   By Operation:');
    Object.keys(byOperation).forEach(op => {
      const durations = byOperation[op];
      const avg = Math.round(durations.reduce((sum, d) => sum + d, 0) / durations.length);
      console.log(`   - ${op}: ${avg}ms (${durations.length} calls)`);
    });
    console.log('');
  }

  /**
   * Clear all measurements
   */
  clear() {
    this.measurements = [];
  }
}

module.exports = {
  measureTime,
  assertPerformance,
  validateResponseTime,
  expectPerformance,
  PerformanceTracker
};
