import { 
  calculateWeightedScore, 
  mapRecommendation, 
  applyHardRules, 
  applyPositiveRules, 
  calculateConfidence, 
  generateDecisionReasons, 
  generateRecommendation 
} from '../services/recommendationEngine.js';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING RECOMMENDATION ENGINE V2 UNIT TESTS ===');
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
    const mockAnalysis = (overrides = {}) => ({
      financialHealth: { score: 70 },
      cashFlow: { score: 70 },
      valuation: { score: 70 },
      growth: { score: 70 },
      competitivePosition: { score: 70 },
      risk: { score: 70 },
      ...overrides
    });

    // 1. Weighted Score Calculation
    logger.info('--- 1. Testing Weighted Score Calculation ---');
    const score1 = calculateWeightedScore(mockAnalysis({
      financialHealth: { score: 100 }, // 25
      cashFlow: { score: 100 }, // 15
      valuation: { score: 100 }, // 20
      growth: { score: 0 }, // 0
      competitivePosition: { score: 0 }, // 0
      risk: { score: 0 } // 0
    })); // Total should be 60
    assert(score1 === 60, `Weighted score expected 60, got ${score1}`);

    // 2. Recommendation Mapping
    logger.info('--- 2. Testing Recommendation Mapping ---');
    assert(mapRecommendation(95) === 'STRONG BUY', '95 maps to STRONG BUY');
    assert(mapRecommendation(80) === 'BUY', '80 maps to BUY');
    assert(mapRecommendation(79) === 'HOLD', '79 maps to HOLD');
    assert(mapRecommendation(45) === 'SELL', '45 maps to SELL');
    assert(mapRecommendation(44) === 'STRONG SELL', '44 maps to STRONG SELL');

    // 3. Hard Rule Overrides
    logger.info('--- 3. Testing Hard Rule Overrides ---');
    // FH < 30 -> STRONG SELL
    const hr1 = applyHardRules(mockAnalysis({ financialHealth: { score: 25 } }), 'BUY');
    assert(hr1.recommendation === 'STRONG SELL', `Expected STRONG SELL for FH<30, got ${hr1.recommendation}`);
    
    // CF < 20 -> STRONG SELL
    const hr2 = applyHardRules(mockAnalysis({ cashFlow: { score: 15 } }), 'BUY');
    assert(hr2.recommendation === 'STRONG SELL', `Expected STRONG SELL for CF<20, got ${hr2.recommendation}`);

    // Risk < 25 -> Max SELL
    const hr3 = applyHardRules(mockAnalysis({ risk: { score: 20 } }), 'BUY');
    assert(hr3.recommendation === 'SELL', `Expected SELL for Risk<25, got ${hr3.recommendation}`);

    // Valuation < 25 -> Max HOLD
    const hr4 = applyHardRules(mockAnalysis({ valuation: { score: 20 } }), 'BUY');
    assert(hr4.recommendation === 'HOLD', `Expected HOLD for Valuation<25, got ${hr4.recommendation}`);

    // Competitive Position < 30 -> Max HOLD
    const hr5 = applyHardRules(mockAnalysis({ competitivePosition: { score: 25 } }), 'BUY');
    assert(hr5.recommendation === 'HOLD', `Expected HOLD for CP<30, got ${hr5.recommendation}`);

    // Growth < 20 -> Downgrade 1 level
    const hr6 = applyHardRules(mockAnalysis({ growth: { score: 15 } }), 'BUY');
    assert(hr6.recommendation === 'HOLD', `Expected HOLD for Growth<20 downgrade from BUY, got ${hr6.recommendation}`);

    // 4. Positive Rule Upgrades
    logger.info('--- 4. Testing Positive Rule Upgrades ---');
    // Upgrade 1 level (FH>=85, CF>=80, Risk>=75)
    const pr1 = applyPositiveRules(mockAnalysis({
      financialHealth: { score: 85 }, cashFlow: { score: 80 }, risk: { score: 75 }
    }), 'BUY');
    assert(pr1.recommendation === 'STRONG BUY', `Expected STRONG BUY upgrade, got ${pr1.recommendation}`);

    // Cannot become SELL/STRONG SELL (FH>=80, CF>=75, Growth>=75)
    const pr2 = applyPositiveRules(mockAnalysis({
      financialHealth: { score: 80 }, cashFlow: { score: 75 }, growth: { score: 75 }
    }), 'STRONG SELL');
    assert(pr2.recommendation === 'HOLD', `Expected floor at HOLD, got ${pr2.recommendation}`);

    // 4.5 Execution Order Precedence (Hard overrides Positive)
    logger.info('--- 4.5 Testing Rule Execution Order ---');
    const orderRes = generateRecommendation(mockAnalysis({
      financialHealth: { score: 85 }, cashFlow: { score: 80 }, risk: { score: 75 }, // Positive Upgrade
      valuation: { score: 20 } // Hard Rule Max HOLD
    }));
    // Base is 74.25 -> 74 (HOLD). 
    // Positive rule upgrades to BUY.
    // Hard rule caps at HOLD.
    assert(orderRes.finalRecommendation === 'HOLD', `Hard rules must override positive rules. Expected HOLD, got ${orderRes.finalRecommendation}`);
    assert(orderRes.positiveRulesApplied.length > 0, 'Positive rule was detected and applied');
    assert(orderRes.hardRulesApplied.length > 0, 'Hard rule was detected and applied over positive');

    // 5. Confidence Calculation
    logger.info('--- 5. Testing Confidence Calculation ---');
    const conf1 = calculateConfidence(mockAnalysis({
      financialHealth: { score: 50 }, cashFlow: { score: 50 }, valuation: { score: 50 },
      growth: { score: 50 }, competitivePosition: { score: 50 }, risk: { score: 50 }
    }));
    assert(conf1 === 100, `Expected 100 confidence for zero variance, got ${conf1}`);

    const conf2 = calculateConfidence(mockAnalysis({
      financialHealth: { score: 100 }, cashFlow: { score: 0 }, valuation: { score: 100 },
      growth: { score: 0 }, competitivePosition: { score: 100 }, risk: { score: 0 }
    }));
    assert(conf2 < 100, `Expected lower confidence for high variance, got ${conf2}`);

    // 6. Decision Reasons
    logger.info('--- 6. Testing Decision Reasons ---');
    const reasons = generateDecisionReasons(mockAnalysis({
      financialHealth: { score: 85 }, valuation: { score: 30 }
    }));
    assert(reasons.includes("Strong financial health"), 'Includes strong financial health reason');
    assert(reasons.includes("Company appears overvalued"), 'Includes overvalued reason');
    assert(!reasons.includes("Weak cash flow"), 'Does not include false reasons');

    // 7. Full Integration
    logger.info('--- 7. Testing Full Recommendation Engine Object ---');
    const fullRes = generateRecommendation(mockAnalysis({
      financialHealth: { score: 85 }, cashFlow: { score: 85 }, valuation: { score: 85 },
      growth: { score: 85 }, competitivePosition: { score: 85 }, risk: { score: 85 }
    })); 
    
    assert(fullRes.finalRecommendation === 'STRONG BUY', `Expected STRONG BUY, got ${fullRes.finalRecommendation}`);
    assert(fullRes.recommendation === 'STRONG BUY', `Expected legacy recommendation to match, got ${fullRes.recommendation}`);
    assert(fullRes.weightedScore === 85, 'Weighted score is correct');
    assert(fullRes.overallFinancialScore === 85, 'Legacy overallFinancialScore is correct');
    assert(fullRes.decisionReasons.length > 0, 'Decision reasons exist');
    assert(fullRes.positiveRulesApplied !== undefined, 'positiveRulesApplied exists');
    assert(fullRes.hardRulesApplied !== undefined, 'hardRulesApplied exists');

    logger.info(`=== RECOMMENDATION ENGINE V2 UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Recommendation Engine unit tests encountered an exception:', error);
    process.exit(1);
  }
}

runTests();
