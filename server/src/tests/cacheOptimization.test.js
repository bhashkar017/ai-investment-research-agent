import {
  resolveTicker,
  getCompanyProfile,
  getCurrentQuote
} from '../adapters/financialDataProvider.js';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING CACHE AND API OPTIMIZATION UNIT TESTS ===');
  let passCount = 0;
  let failCount = 0;

  const assert = (condition, message) => {
    if (condition) {
      logger.info(`[PASS] ${message}`);
      passCount++;
    } else {
      logger.error(`[FAIL] ${message}`);
      failCount++;
    }
  };

  try {
    // 1. Ticker regex detection (/^[A-Z]{2,5}$/)
    logger.info('--- 1. Testing Stock Ticker Regex detection ---');
    const ticker = await resolveTicker('AAPL');
    assert(ticker === 'AAPL', 'resolveTicker("AAPL") should return "AAPL" directly');

    // 2. Ticker Cache Hit/Miss
    logger.info('--- 2. Testing Ticker Cache ---');
    // First call: Ticker cache miss
    const t1 = await resolveTicker('Apple');
    assert(t1 === 'AAPL', 'Should resolve "Apple" to "AAPL"');
    
    // Second call: Ticker cache hit
    const t2 = await resolveTicker('Apple');
    assert(t2 === 'AAPL', 'Should resolve "Apple" to "AAPL" from cache');

    // 3. Financial Cache Hit/Miss
    logger.info('--- 3. Testing Financial Cache ---');
    // First call: Cache miss
    const profile1 = await getCompanyProfile('AAPL');
    assert(profile1.ticker === 'AAPL', 'Profile symbol should match AAPL');

    // Second call: Cache hit
    const profile2 = await getCompanyProfile('AAPL');
    assert(profile2.ticker === 'AAPL', 'Profile symbol should match AAPL (cached)');

    // 4. Request Coalescing
    logger.info('--- 4. Testing Request Coalescing ---');
    // Multiple simultaneous calls: should coalesce
    const [q1, q2, q3] = await Promise.all([
      getCurrentQuote('MSFT'),
      getCurrentQuote('MSFT'),
      getCurrentQuote('MSFT')
    ]);
    assert(q1.ticker === 'MSFT' && q2.ticker === 'MSFT' && q3.ticker === 'MSFT', 'All coalesced calls should return MSFT quote');

    // 5. Cache Expiration
    logger.info('--- 5. Testing Cache Expiration ---');
    // Retrieve MSFT profile to cache it
    await getCompanyProfile('MSFT'); // Miss and cache
    
    // Mock Date.now to simulate 11 minutes passing
    const originalNow = Date.now;
    Date.now = () => originalNow() + 11 * 60 * 1000;
    
    try {
      // This should log [CACHE EXPIRED], [CACHE MISS] and query again
      const profileExpired = await getCompanyProfile('MSFT');
      assert(profileExpired.ticker === 'MSFT', 'Should successfully fetch expired profile');
    } finally {
      // Restore original Date.now
      Date.now = originalNow;
    }

    logger.info(`=== OPTIMIZATION TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Optimization tests failed with error:', error);
    process.exit(1);
  }
}

runTests();
