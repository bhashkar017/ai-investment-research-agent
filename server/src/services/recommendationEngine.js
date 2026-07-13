/**
 * recommendationEngine.js
 * Pure functions to determine the final investment recommendation based on structured LLM category scores.
 */

const LEVELS = ["STRONG SELL", "SELL", "HOLD", "BUY", "STRONG BUY"];

export const calculateWeightedScore = (analysis) => {
  const fh = analysis.financialHealth?.score || 0;
  const cf = analysis.cashFlow?.score || 0;
  const val = analysis.valuation?.score || 0;
  const growth = analysis.growth?.score || 0;
  const cp = analysis.competitivePosition?.score || 0;
  const risk = analysis.risk?.score || 0;

  return Math.round(
    fh * 0.25 +
    cf * 0.15 +
    val * 0.20 +
    growth * 0.15 +
    cp * 0.10 +
    risk * 0.15
  );
};

export const mapRecommendation = (score) => {
  if (score >= 90) return "STRONG BUY";
  if (score >= 80) return "BUY";
  if (score >= 65) return "HOLD";
  if (score >= 45) return "SELL";
  return "STRONG SELL";
};

export const applyHardRules = (analysis, initialRec) => {
  const fh = analysis.financialHealth?.score || 0;
  const cf = analysis.cashFlow?.score || 0;
  const val = analysis.valuation?.score || 0;
  const cp = analysis.competitivePosition?.score || 0;
  const risk = analysis.risk?.score || 0;
  const growth = analysis.growth?.score || 0;
  
  const rulesApplied = [];
  let recIndex = LEVELS.indexOf(initialRec);

  const capRecommendation = (maxLevelStr, reason) => {
    const maxIdx = LEVELS.indexOf(maxLevelStr);
    if (recIndex > maxIdx) {
      recIndex = maxIdx;
      rulesApplied.push(reason);
    }
  };

  if (fh < 30) {
    rulesApplied.push("Immediate STRONG SELL due to Financial Health < 30");
    return { recommendation: "STRONG SELL", rulesApplied };
  }

  if (cf < 20) {
    rulesApplied.push("Immediate STRONG SELL due to Cash Flow < 20");
    return { recommendation: "STRONG SELL", rulesApplied };
  }

  if (risk < 25) {
    capRecommendation("SELL", "Maximum SELL due to Risk < 25");
  }

  if (val < 25) {
    capRecommendation("HOLD", "Maximum HOLD due to Valuation < 25");
  }

  if (cp < 30) {
    capRecommendation("HOLD", "Maximum HOLD due to Competitive Position < 30");
  }

  if (growth < 20) {
    if (recIndex > 0) {
      recIndex -= 1;
      rulesApplied.push("Downgraded one level due to Growth < 20");
    }
  }

  return { recommendation: LEVELS[recIndex], rulesApplied };
};

export const applyPositiveRules = (analysis, currentRec) => {
  const fh = analysis.financialHealth?.score || 0;
  const cf = analysis.cashFlow?.score || 0;
  const growth = analysis.growth?.score || 0;
  const risk = analysis.risk?.score || 0;
  
  const rulesApplied = [];
  let recIndex = LEVELS.indexOf(currentRec);

  if (fh >= 85 && cf >= 80 && risk >= 75) {
    if (recIndex < LEVELS.length - 1) {
      recIndex += 1;
      rulesApplied.push("Upgraded one level due to excellent FH, CF, and Risk");
    }
  }

  if (fh >= 80 && cf >= 75 && growth >= 75) {
    if (recIndex < LEVELS.indexOf("HOLD")) {
      recIndex = LEVELS.indexOf("HOLD");
      rulesApplied.push("Floor set to HOLD due to strong FH, CF, and Growth");
    }
  }

  return { recommendation: LEVELS[recIndex], rulesApplied };
};

export const calculateConfidence = (analysis) => {
  const scores = [
    analysis.financialHealth?.score,
    analysis.cashFlow?.score,
    analysis.valuation?.score,
    analysis.growth?.score,
    analysis.competitivePosition?.score,
    analysis.risk?.score
  ];

  // Check completeness
  const validScores = scores.filter(s => typeof s === 'number');
  if (validScores.length === 0) return 0;
  if (validScores.length < scores.length) {
    // Missing data reduces confidence
    return Math.round((validScores.length / scores.length) * 50); 
  }

  // Consistency / Variance calculation
  const mean = validScores.reduce((sum, s) => sum + s, 0) / validScores.length;
  const variance = validScores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) / validScores.length;
  const stdDev = Math.sqrt(variance);

  // Base confidence starts at 100, penalized by standard deviation
  let confidence = 100 - (stdDev * 1.5); 
  return Math.round(Math.max(0, Math.min(100, confidence)));
};

export const generateDecisionReasons = (analysis) => {
  const reasons = [];
  const fh = analysis.financialHealth?.score || 0;
  const cf = analysis.cashFlow?.score || 0;
  const val = analysis.valuation?.score || 0;
  const growth = analysis.growth?.score || 0;
  const cp = analysis.competitivePosition?.score || 0;
  const risk = analysis.risk?.score || 0;

  if (fh >= 80) reasons.push("Strong financial health");
  if (fh < 40) reasons.push("Weak financial health");

  if (cf >= 80) reasons.push("Healthy cash flow");
  if (cf < 40) reasons.push("Weak cash flow");

  if (val >= 80) reasons.push("Attractive valuation");
  if (val < 40) reasons.push("Company appears overvalued");

  if (growth >= 80) reasons.push("Strong growth outlook");
  if (growth < 40) reasons.push("Growth outlook is weak");

  if (cp >= 80) reasons.push("Strong competitive position");
  if (cp < 40) reasons.push("Weak competitive position");

  if (risk >= 80) reasons.push("Low business risk");
  if (risk < 40) reasons.push("High business risk");

  return reasons;
};

export const generateRecommendation = (analysis) => {
  const weightedScore = calculateWeightedScore(analysis);
  const initialRecommendation = mapRecommendation(weightedScore);
  
  // 1. Positive upgrade rules
  const positiveRes = applyPositiveRules(analysis, initialRecommendation);
  
  // 2. Absolute Hard Rules LAST
  const hardRes = applyHardRules(analysis, positiveRes.recommendation);
  
  const confidence = calculateConfidence(analysis);
  const decisionReasons = generateDecisionReasons(analysis);

  return {
    overallFinancialScore: weightedScore, // Legacy compatibility
    recommendation: hardRes.recommendation, // Legacy compatibility
    weightedScore,
    initialRecommendation,
    positiveRulesApplied: positiveRes.rulesApplied,
    hardRulesApplied: hardRes.rulesApplied,
    finalRecommendation: hardRes.recommendation,
    confidence,
    decisionReasons,
    decisionBreakdown: {
      financialHealth: analysis.financialHealth?.score || 0,
      cashFlow: analysis.cashFlow?.score || 0,
      valuation: analysis.valuation?.score || 0,
      growth: analysis.growth?.score || 0,
      competitivePosition: analysis.competitivePosition?.score || 0,
      risk: analysis.risk?.score || 0
    }
  };
};
