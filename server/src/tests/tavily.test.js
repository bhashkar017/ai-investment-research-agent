import {
  searchNews,
  searchCompanyNews,
  searchMarketNews,
  searchRiskFactors,
  searchCompetitorNews
} from '../adapters/tavilyAdapter.js';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING TAVILY FINAL POLISHED ADAPTER UNIT TESTS ===');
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

  const verifyResponseStructure = (res, methodName) => {
    // 1. Top level keys
    assert(res.hasOwnProperty('success'), `${methodName} should return success property`);
    assert(res.hasOwnProperty('source'), `${methodName} should return source property`);
    assert(Array.isArray(res.data), `${methodName} should return data as array`);
    assert(res.hasOwnProperty('error'), `${methodName} should return error property`);
    
    // 2. Response Metadata
    assert(res.hasOwnProperty('metadata'), `${methodName} should return envelope metadata`);
    if (res.metadata) {
      assert(res.metadata.hasOwnProperty('totalFetched'), `${methodName} envelope metadata should contain totalFetched`);
      assert(res.metadata.hasOwnProperty('totalReturned'), `${methodName} envelope metadata should contain totalReturned`);
      assert(res.metadata.hasOwnProperty('duplicatesRemoved'), `${methodName} envelope metadata should contain duplicatesRemoved`);
      assert(res.metadata.hasOwnProperty('executionTime'), `${methodName} envelope metadata should contain executionTime`);
      
      // Detailed metrics checking
      assert(res.metadata.hasOwnProperty('metrics'), `${methodName} should return metrics inside envelope metadata`);
      if (res.metadata.metrics) {
        const m = res.metadata.metrics;
        assert(m.hasOwnProperty('apiLatency'), `${methodName} metrics should contain apiLatency`);
        assert(m.hasOwnProperty('normalizationTime'), `${methodName} metrics should contain normalizationTime`);
        assert(m.hasOwnProperty('scoringTime'), `${methodName} metrics should contain scoringTime`);
        assert(m.hasOwnProperty('deduplicationTime'), `${methodName} metrics should contain deduplicationTime`);
        assert(m.hasOwnProperty('totalExecutionTime'), `${methodName} metrics should contain totalExecutionTime`);
      }
    }

    // 3. Article level keys and article metadata
    if (Array.isArray(res.data) && res.data.length > 0) {
      const item = res.data[0];
      assert(item.hasOwnProperty('title'), `${methodName} article should contain title`);
      assert(item.hasOwnProperty('url'), `${methodName} article should contain url`);
      assert(item.hasOwnProperty('content'), `${methodName} article should contain content`);
      assert(item.hasOwnProperty('publishedDate'), `${methodName} article should contain publishedDate`);
      assert(item.hasOwnProperty('source'), `${methodName} article should contain source`);
      
      // Article Quality Scoring
      assert(item.hasOwnProperty('metadata'), `${methodName} article should contain quality metadata`);
      if (item.metadata) {
        assert(item.metadata.hasOwnProperty('sourceAuthority'), `${methodName} article metadata should contain sourceAuthority`);
        assert(item.metadata.hasOwnProperty('freshness'), `${methodName} article metadata should contain freshness`);
        assert(item.metadata.hasOwnProperty('relevance'), `${methodName} article metadata should contain relevance`);
        assert(item.metadata.hasOwnProperty('overallScore'), `${methodName} article metadata should contain overallScore`);
        assert(item.metadata.hasOwnProperty('confidenceLevel'), `${methodName} article metadata should contain confidenceLevel`);
        assert(['LOW', 'MEDIUM', 'HIGH'].includes(item.metadata.confidenceLevel), `${methodName} article metadata should have valid confidenceLevel`);
      }
    }
  };

  try {
    // 1. Test searchNews
    logger.info('--- 1. Testing searchNews ---');
    const newsRes = await searchNews('Apple AI technology', 3);
    verifyResponseStructure(newsRes, 'searchNews');
    assert(newsRes.data.length <= 3, 'searchNews should respect the limit constraint');
    if (newsRes.data.length > 0) {
      console.log('\n[EXAMPLE] Article Quality Scoring & Confidence:', JSON.stringify(newsRes.data[0].metadata, null, 2));
    }
    console.log('[EXAMPLE] Detailed Execution Metrics:', JSON.stringify(newsRes.metadata.metrics, null, 2), '\n');

    // 2. Test searchCompanyNews
    logger.info('--- 2. Testing searchCompanyNews ---');
    const compRes = await searchCompanyNews('Apple', 2);
    verifyResponseStructure(compRes, 'searchCompanyNews');
    assert(compRes.data.length <= 2, 'searchCompanyNews should respect the limit constraint');

    // 3. Test searchMarketNews
    logger.info('--- 3. Testing searchMarketNews ---');
    const marketRes = await searchMarketNews(2);
    verifyResponseStructure(marketRes, 'searchMarketNews');
    assert(marketRes.data.length <= 2, 'searchMarketNews should respect the limit constraint');

    // 4. Test searchRiskFactors
    logger.info('--- 4. Testing searchRiskFactors ---');
    const riskRes = await searchRiskFactors('Microsoft', 2);
    verifyResponseStructure(riskRes, 'searchRiskFactors');
    assert(riskRes.data.length <= 2, 'searchRiskFactors should respect the limit constraint');

    // 5. Test searchCompetitorNews
    logger.info('--- 5. Testing searchCompetitorNews ---');
    const compNewsRes = await searchCompetitorNews('Apple', 1);
    verifyResponseStructure(compNewsRes, 'searchCompetitorNews');
    assert(compNewsRes.data.length <= 1, 'searchCompetitorNews should respect the limit constraint');

    // 6. Test invalid query handling
    logger.info('--- 6. Testing invalid query handling ---');
    const invalidRes = await searchNews('', 5);
    assert(invalidRes.success === false, 'searchNews with empty query should return success: false');
    assert(invalidRes.data.length === 0, 'searchNews with empty query should return empty array');

    // 7. Verify Sorting Correctness
    logger.info('--- 7. Testing Sorting Correctness ---');
    const sortingRes = await searchNews('Microsoft Cloud', 5);
    if (sortingRes.data.length > 1) {
      let isSorted = true;
      for (let i = 0; i < sortingRes.data.length - 1; i++) {
        if (sortingRes.data[i].metadata.overallScore < sortingRes.data[i + 1].metadata.overallScore) {
          isSorted = false;
          break;
        }
      }
      assert(isSorted, 'Articles should be sorted in descending order by overallScore');
    } else {
      logger.info('[SKIP] Not enough search results to check sorting.');
    }

    // 8. Verify Caching Behavior
    logger.info('--- 8. Testing Cache Behavior ---');
    const query = 'AI Market Analysis 2026';
    const firstCallStart = Date.now();
    const firstCall = await searchNews(query, 3);
    const firstCallDuration = Date.now() - firstCallStart;
    
    const secondCallStart = Date.now();
    const secondCall = await searchNews(query, 3); // Should hit cache
    const secondCallDuration = Date.now() - secondCallStart;

    assert(secondCall.success === true, 'Cached response should be successful');
    assert(secondCallDuration < 10, `Cache hit should resolve extremely fast (< 10ms), took: ${secondCallDuration}ms`);
    assert(secondCall.data.length === firstCall.data.length, 'Cached response data length should match original');

    // 9. Verify Concurrent Request Handling (Request Coalescing / Deduplication)
    logger.info('--- 9. Testing Concurrent Request Coalescing ---');
    const concurrentQuery = 'Quantum Computing Stock Forecast';
    const [res1, res2] = await Promise.all([
      searchNews(concurrentQuery, 2),
      searchNews(concurrentQuery, 2)
    ]);
    assert(res1.success === true && res2.success === true, 'Concurrent requests should both succeed');
    assert(res1.data.length === res2.data.length, 'Coalesced request data length should match');
    assert(res1.data[0]?.title === res2.data[0]?.title, 'Coalesced requests should return identical article data');

    logger.info(`=== TAVILY FINAL POLISHED UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Tavily unit tests encountered an unhandled exception:', error);
    process.exit(1);
  }
}

runTests();
