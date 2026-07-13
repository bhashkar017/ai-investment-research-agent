/**
 * ruleEngine.js
 * Applies Sector Rules, Soft Rules, and Hard Rules deterministically.
 */

export const REC_LEVELS = ['STRONG SELL', 'SELL', 'HOLD', 'BUY', 'STRONG BUY'];

export const getBaseRecommendation = (score) => {
  if (score >= 90) return 'STRONG BUY';
  if (score >= 80) return 'BUY';
  if (score >= 65) return 'HOLD';
  if (score >= 45) return 'SELL';
  return 'STRONG SELL';
};

export const shiftRecommendation = (currentRec, shift) => {
  const index = REC_LEVELS.indexOf(currentRec);
  let newIndex = index + shift;
  if (newIndex < 0) newIndex = 0;
  if (newIndex > 4) newIndex = 4;
  return REC_LEVELS[newIndex];
};

export const capRecommendation = (currentRec, maxRec) => {
  const currentIndex = REC_LEVELS.indexOf(currentRec);
  const maxIndex = REC_LEVELS.indexOf(maxRec);
  if (currentIndex > maxIndex) {
    return maxRec;
  }
  return currentRec;
};

export const applyRules = ({ categoryScores, overallScore, validatedMetrics, sector }) => {
  if (overallScore === null || overallScore === undefined || isNaN(overallScore)) {
    return {
      status: "INSUFFICIENT_DATA",
      recommendation: null,
      recommendationScore: null,
      overallFinancialScore: null,
      confidence: 0,
      hardRulesApplied: [],
      softRulesApplied: [],
      auditTrail: ["Rule Engine aborted: Insufficient data to calculate overall score."],
      decisionReasons: ["Unable to calculate deterministic score because required financial metrics are missing."]
    };
  }

  let currentRec = getBaseRecommendation(overallScore);
  const auditTrail = [`Base Score (${overallScore}) -> ${currentRec}`];
  const decisionReasons = [];
  const softRulesApplied = [];
  const hardRulesApplied = [];

  // --- SECTOR RULES ---
  if (sector === 'Technology') {
    if (validatedMetrics.revenueCagr3Y > 25 && validatedMetrics.grossMargin > 70) {
      currentRec = shiftRecommendation(currentRec, 1);
      auditTrail.push(`Sector Rule: Hyper Growth Tech -> Shifted by +1 to ${currentRec}`);
      decisionReasons.push('Technology company exhibiting exceptional growth and margins.');
    }
  }

  // --- SOFT RULES ---
  // Upgrade Rules
  if (validatedMetrics.grossMargin > 60 && validatedMetrics.fcfMargin > 20 && validatedMetrics.revenueCagr3Y > 15) {
    currentRec = shiftRecommendation(currentRec, 1);
    softRulesApplied.push('Golden Triangle');
    auditTrail.push(`Soft Rule: Golden Triangle -> Shifted by +1 to ${currentRec}`);
    decisionReasons.push('Exhibits the Golden Triangle of high margins and growth.');
  }

  if (categoryScores?.cashFlow > 90) {
    currentRec = shiftRecommendation(currentRec, 1);
    softRulesApplied.push('Cash Cow');
    auditTrail.push(`Soft Rule: Cash Cow -> Shifted by +1 to ${currentRec}`);
    decisionReasons.push('Exceptional cash flow generation.');
  }

  // Downgrade Rules
  if (validatedMetrics.priceToEarnings < 10 && validatedMetrics.revenueCagr3Y < 0) {
    currentRec = shiftRecommendation(currentRec, -1);
    softRulesApplied.push('Value Trap');
    auditTrail.push(`Soft Rule: Value Trap -> Shifted by -1 to ${currentRec}`);
    decisionReasons.push('Low valuation but negative growth suggests a value trap.');
  }

  if (validatedMetrics.grossMargin < 20 && sector === 'Technology') {
    currentRec = shiftRecommendation(currentRec, -1);
    softRulesApplied.push('Low Margin Tech');
    auditTrail.push(`Soft Rule: Low Margin Tech -> Shifted by -1 to ${currentRec}`);
    decisionReasons.push('Technology companies typically require higher gross margins.');
  }


  // --- HARD RULES (FINAL AUTHORITY) ---
  if (validatedMetrics.totalEquity < 0) {
    currentRec = 'STRONG SELL';
    hardRulesApplied.push({ ruleId: 'HR_NEG_EQUITY', reason: 'Negative Equity', severity: 'CRITICAL' });
    auditTrail.push(`Hard Rule: Negative Equity -> Forced to ${currentRec}`);
    decisionReasons.push('The company has negative shareholder equity, indicating severe distress.');
  }

  if (validatedMetrics.currentRatio < 0.8) {
    currentRec = capRecommendation(currentRec, 'SELL');
    hardRulesApplied.push({ ruleId: 'HR_LIQUIDITY', reason: 'Liquidity Crisis', severity: 'HIGH' });
    auditTrail.push(`Hard Rule: Liquidity Crisis -> Capped at ${currentRec}`);
    decisionReasons.push('Current ratio below 0.8 indicates high short-term liquidity risk.');
  }

  if (validatedMetrics.priceToEarnings > 80) {
    currentRec = capRecommendation(currentRec, 'HOLD');
    hardRulesApplied.push({ ruleId: 'HR_VALUATION', reason: 'Extreme Valuation', severity: 'MEDIUM' });
    auditTrail.push(`Hard Rule: Extreme Valuation -> Capped at ${currentRec}`);
    decisionReasons.push('P/E ratio above 80 indicates extreme valuation risk.');
  }

  if (validatedMetrics.fcfMargin < -10) {
    currentRec = capRecommendation(currentRec, 'SELL');
    hardRulesApplied.push({ ruleId: 'HR_CASH_BURN', reason: 'Severe Cash Burn', severity: 'HIGH' });
    auditTrail.push(`Hard Rule: Severe Cash Burn -> Capped at ${currentRec}`);
    decisionReasons.push('Burning cash at an unsustainable rate (FCF Margin < -10%).');
  }

  auditTrail.push(`Final Recommendation: ${currentRec}`);

  return {
    recommendation: currentRec,
    recommendationScore: REC_LEVELS.indexOf(currentRec) + 1,
    hardRulesApplied,
    softRulesApplied,
    auditTrail,
    decisionReasons
  };
};
