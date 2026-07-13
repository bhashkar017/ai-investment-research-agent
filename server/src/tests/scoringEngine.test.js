import { calculateScores } from '../services/scoringEngine.js';
import { logger } from '../utils/logger.js';

function runTests() {
  logger.info('=== STARTING SCORING ENGINE TESTS ===');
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

  const customWeights = {
    categories: {
      health: { weight: 50, metrics: ['metricA', 'metricB'] },
      growth: { weight: 50, metrics: ['metricC'] }
    }
  };

  try {
    logger.info('--- 1. Testing Category Averaging ---');
    const metrics1 = {
      metricA: 80,
      metricB: 100,
      metricC: 50
    };
    const res1 = calculateScores(metrics1, null, customWeights);
    assert(res1.categoryScores.health === 90, 'Category score averages multiple constituent metrics correctly (80, 100 -> 90)');
    assert(res1.categoryScores.growth === 50, 'Category score correctly parses single metric');
    assert(res1.overallScore === 70, 'Overall score correctly weights categories (0.5*90 + 0.5*50 = 70)');

    logger.info('--- 2. Testing Missing Metric Resilience (Category Level) ---');
    const metrics2 = {
      metricA: 80,
      metricB: null, // missing
      metricC: 50
    };
    const res2 = calculateScores(metrics2, null, customWeights);
    assert(res2.categoryScores.health === 80, 'Category score ignores null metric and averages remaining (just metricA)');
    assert(res2.overallScore === 65, 'Overall score processes dynamic category average correctly (0.5*80 + 0.5*50 = 65)');

    logger.info('--- 3. Testing Dynamic Weight Normalization (Missing Category) ---');
    const metrics3 = {
      metricA: null,
      metricB: null,
      metricC: 50
    };
    const res3 = calculateScores(metrics3, null, customWeights);
    assert(res3.categoryScores.health === null, 'Category evaluates to null if all constituent metrics are missing');
    assert(res3.overallScore === 50, 'Overall score dynamically normalizes weights to 100% (only growth exists, takes 100% weight)');

    logger.info('--- 4. Testing Default Engine File Loading ---');
    // We pass null customWeights, expecting it to load the physical weights.json
    const realMetrics = {
      currentRatio: 100,
      debtToEquity: 100,
      fcfMargin: 50,
      ocfToCurrentLiabilities: 50,
      priceToEarnings: 0,
      priceToBook: 0,
      priceToFcf: 0,
      evToEbitda: 0,
      grossMargin: 80,
      operatingMargin: 80,
      revenueCagr3Y: 100,
      epsCagr3Y: 100
    };
    const res4 = calculateScores(realMetrics);
    
    // Default weights:
    // health(20w): 100
    // cashFlow(20w): 50
    // valuation(30w): 0
    // profitability(20w): 80
    // growth(10w): 100
    // Overall: (100*0.2) + (50*0.2) + (0*0.3) + (80*0.2) + (100*0.1) = 20 + 10 + 0 + 16 + 10 = 56
    
    assert(res4.categoryScores.financialHealth === 100, 'Loads real weights.json (Health)');
    assert(res4.categoryScores.valuation === 0, 'Loads real weights.json (Valuation)');
    assert(res4.overallScore === 56, 'Calculates real baseline overall score correctly');

    logger.info('--- 5. Testing Sector Overrides (Technology) ---');
    const res5 = calculateScores(realMetrics, 'Technology');
    // Tech weights override:
    // health(20w): 100
    // cashFlow(20w): 50
    // valuation(15w, was 30): 0
    // profitability(25w, was 20): 80
    // growth(30w, was 10): 100
    // Total weight: 20 + 20 + 15 + 25 + 30 = 110 (normalizes correctly!)
    // Expected Sum: (100*20) + (50*20) + (0*15) + (80*25) + (100*30) = 2000 + 1000 + 0 + 2000 + 3000 = 8000
    // Overall: 8000 / 110 = 72.7272...
    
    assert(Math.abs(res5.overallScore - 72.73) < 0.01, `Applies Technology override JSON dynamically resolving to ~72.73 (got ${res5.overallScore})`);
    assert(res5.categoryScores.profitability === 80, 'Preserves inherited metrics during override merge');

    logger.info(`=== SCORING ENGINE UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) process.exit(1);
  } catch (err) {
    logger.error('Scoring Engine unit tests encountered an exception:', err);
    process.exit(1);
  }
}

runTests();
