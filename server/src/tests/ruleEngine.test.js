import { getBaseRecommendation, shiftRecommendation, capRecommendation, applyRules, REC_LEVELS } from '../services/ruleEngine.js';
import { logger } from '../utils/logger.js';

function runTests() {
  logger.info('=== STARTING RULE ENGINE TESTS ===');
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
    logger.info('--- 1. Testing Base Recommendation Mapping ---');
    assert(getBaseRecommendation(95) === 'STRONG BUY', '95 -> STRONG BUY');
    assert(getBaseRecommendation(85) === 'BUY', '85 -> BUY');
    assert(getBaseRecommendation(75) === 'HOLD', '75 -> HOLD');
    assert(getBaseRecommendation(55) === 'SELL', '55 -> SELL');
    assert(getBaseRecommendation(30) === 'STRONG SELL', '30 -> STRONG SELL');

    logger.info('--- 2. Testing Soft Rule Shifts & Boundaries ---');
    assert(shiftRecommendation('HOLD', 1) === 'BUY', 'HOLD + 1 = BUY');
    assert(shiftRecommendation('STRONG BUY', 1) === 'STRONG BUY', 'STRONG BUY + 1 = STRONG BUY (Capped)');
    assert(shiftRecommendation('STRONG SELL', -1) === 'STRONG SELL', 'STRONG SELL - 1 = STRONG SELL (Capped)');

    logger.info('--- 3. Testing Hard Rule Capping ---');
    assert(capRecommendation('STRONG BUY', 'HOLD') === 'HOLD', 'Cap STRONG BUY to HOLD');
    assert(capRecommendation('SELL', 'HOLD') === 'SELL', 'Cap SELL to HOLD (no change, already lower)');

    logger.info('--- 4. Testing End-to-End Rule Precedence ---');
    const input = {
      overallScore: 75, // HOLD
      categoryScores: {},
      validatedMetrics: {
        grossMargin: 70,
        fcfMargin: 25,
        revenueCagr3Y: 20, // Should trigger Golden Triangle (HOLD -> BUY)
        priceToEarnings: 120 // Should trigger Extreme Valuation cap (BUY -> HOLD)
      },
      sector: 'Technology'
    };
    
    const result = applyRules(input);
    assert(result.auditTrail.length > 2, 'Audit trail populated');
    assert(result.softRulesApplied.includes('Golden Triangle'), 'Soft rule applied');
    assert(result.hardRulesApplied.some(r => r.ruleId === 'HR_VALUATION'), 'Hard rule applied');
    assert(result.recommendation === 'HOLD', 'Hard rule overrides soft rule shift');

    logger.info(`=== RULE ENGINE UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) process.exit(1);
  } catch (err) {
    logger.error('Rule Engine unit tests encountered an exception:', err);
    process.exit(1);
  }
}

runTests();
