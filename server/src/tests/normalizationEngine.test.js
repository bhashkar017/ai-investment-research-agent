import { normalizeValue, normalizeMetrics } from '../services/normalizationEngine.js';
import { logger } from '../utils/logger.js';

function runTests() {
  logger.info('=== STARTING NORMALIZATION ENGINE TESTS ===');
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

  const inverseConfig = {
    type: 'inverse',
    steps: [
      { max: 10, score: 100 },
      { max: 20, score: 75 },
      { max: 30, score: 50 },
      { max: 100, score: 0 }
    ]
  };

  const directConfig = {
    type: 'direct',
    steps: [
      { min: 30, score: 100 },
      { min: 20, score: 90 },
      { min: 0, score: 30 },
      { min: -10, score: 0 }
    ]
  };

  try {
    logger.info('--- 1. Testing Value Normalization (Discrete Buckets) ---');
    assert(normalizeValue(-5, inverseConfig) === 100, 'Inverse value below first bucket gets highest score (-5 <= 10 -> 100)');
    assert(normalizeValue(10, inverseConfig) === 100, 'Inverse exact boundary includes max (10 <= 10 -> 100)');
    assert(normalizeValue(15, inverseConfig) === 75, 'Inverse falls into next bucket (15 <= 20 -> 75)');
    assert(normalizeValue(25, inverseConfig) === 50, 'Inverse falls into next bucket (25 <= 30 -> 50)');
    assert(normalizeValue(150, inverseConfig) === 0, 'Inverse out of bounds defaults to lowest score');

    assert(normalizeValue(-15, directConfig) === 0, 'Direct out of bounds defaults to lowest score');
    assert(normalizeValue(-5, directConfig) === 0, 'Direct boundary (-5 >= -10 -> 0)');
    assert(normalizeValue(10, directConfig) === 30, 'Direct boundary (10 >= 0 -> 30)');
    assert(normalizeValue(25, directConfig) === 90, 'Direct boundary (25 >= 20 -> 90)');
    assert(normalizeValue(35, directConfig) === 100, 'Direct out of bounds high (35 >= 30 -> 100)');

    logger.info('--- 2. Testing Missing & Null Values ---');
    assert(normalizeValue(null, directConfig) === null, 'Null value returns null');
    assert(normalizeValue(undefined, directConfig) === null, 'Undefined value returns null');
    assert(normalizeValue(NaN, directConfig) === null, 'NaN value returns null');

    logger.info('--- 3. Testing Full Metric Normalization Payload ---');
    const validatedMetrics = {
      priceToEarnings: 15,
      grossMargin: 30,
      currentRatio: 1.25,
      fcfMargin: 5,
      debtToEquity: null // missing value
    };

    const res = normalizeMetrics(validatedMetrics);
    
    // Based on the actual normalization.json written
    assert(res.priceToEarnings === 90, `P/E of 15 maps to 90 (bucket <= 20)`);
    assert(res.grossMargin === 40, `Gross Margin of 30 maps to 40 (bucket >= 20)`);
    assert(res.currentRatio === 50, `Current Ratio of 1.25 maps to 50 (bucket >= 1.0)`);
    assert(res.fcfMargin === 30, `FCF Margin of 5 maps to 30 (bucket >= 0)`);
    assert(res.debtToEquity === null, 'Missing validated metric stays null');
    assert(res.revenue === undefined, 'Metric not present in config but present in raw is ignored or undefined');

    logger.info(`=== NORMALIZATION ENGINE UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) process.exit(1);
  } catch (err) {
    logger.error('Normalization Engine unit tests encountered an exception:', err);
    process.exit(1);
  }
}

runTests();
