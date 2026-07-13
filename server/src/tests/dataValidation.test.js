import { validateFinancialData } from '../services/dataValidation.js';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING DATA VALIDATION UNIT TESTS ===');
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
    const validRaw = {
      revenue: 1000,
      grossProfit: 600,
      netIncome: 150,
      totalAssets: 2000,
      currentAssets: 500,
      totalLiabilities: 1000,
      currentLiabilities: 250,
      totalDebt: 500,
      totalEquity: 1000,
      cashAndEquivalents: 100,
      ebitda: 200,
      operatingCashFlow: 300,
      freeCashFlow: 200,
      marketCap: 3000
    };

    logger.info('--- 1. Testing Valid Data & Safe Ratios ---');
    const validRes = validateFinancialData(validRaw);
    assert(validRes.isValid === true, 'Data should be valid');
    assert(validRes.missingCount === 6, 'Missing count correctly identifies missing CAGR/beta fields');
    assert(validRes.anomalies.length === 0, 'No anomalies found');
    assert(validRes.metrics.currentRatio === 2.0, 'Current ratio correctly calculated (500 / 250 = 2)');
    assert(validRes.metrics.grossMargin === 60, 'Gross margin correctly calculated (600 / 1000 * 100 = 60)');
    assert(validRes.metrics.priceToEarnings === 20, 'P/E correctly calculated (3000 / 150 = 20)');

    logger.info('--- 2. Testing Missing & Null Values ---');
    const missingRes = validateFinancialData({});
    assert(missingRes.isValid === true, 'Empty data does not invalidate (just drops confidence/weights)');
    assert(missingRes.metrics.currentRatio === null, 'Missing denominator results in null ratio');
    assert(missingRes.missingCount > 15, 'High missing count tracked');

    logger.info('--- 3. Testing Zero Denominators ---');
    const zeroRes = validateFinancialData({ ...validRaw, currentLiabilities: 0 });
    assert(zeroRes.metrics.currentRatio === null, 'Zero denominator in current ratio safely returns null');

    logger.info('--- 4. Testing Negative Equity ---');
    const negEquity1 = validateFinancialData({ ...validRaw, totalEquity: -500, freeCashFlow: 100 });
    assert(negEquity1.anomalies.some(a => a.includes('buybacks (Positive FCF)')), 'Flags negative equity driven by buybacks');
    
    const negEquity2 = validateFinancialData({ ...validRaw, totalEquity: -500, freeCashFlow: -100 });
    assert(negEquity2.anomalies.some(a => a.includes('Distressed')), 'Flags negative equity as distressed if FCF is negative');

    logger.info('--- 5. Testing Inconsistent Statements ---');
    const inconsistent1 = validateFinancialData({ ...validRaw, currentAssets: 2500, totalAssets: 2000 });
    assert(inconsistent1.isValid === false, 'Current assets > total assets flags invalid');
    assert(inconsistent1.anomalies.some(a => a.includes('Current Assets > Total Assets')), 'Identifies specific inconsistency');

    const inconsistent2 = validateFinancialData({ ...validRaw, grossProfit: 1200, revenue: 1000 });
    assert(inconsistent2.isValid === false, 'Gross profit > revenue flags invalid');

    logger.info(`=== DATA VALIDATION UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Data Validation unit tests encountered an exception:', error);
    process.exit(1);
  }
}

runTests();
