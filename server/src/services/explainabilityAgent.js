import { invokeJSON } from '../providers/geminiProvider.js';

/**
 * explainabilityAgent.js
 * Takes the deterministic rule engine output and converts it into a professional equity research explanation.
 * Does NOT calculate scores or recommendations.
 */
export const generateExplainability = async (data) => {
  const {
    companyProfile,
    validatedMetrics,
    categoryScores,
    overallScore,
    ruleEngineResult
  } = data;

  if (data.status === 'INSUFFICIENT_DATA' || ruleEngineResult.recommendation === null) {
    return {
      executiveSummary: "Financial statements unavailable. Deterministic analysis could not be completed.",
      businessModel: "Data unavailable.",
      revenueAnalysis: "Data unavailable.",
      profitabilityAnalysis: "Data unavailable.",
      balanceSheetAnalysis: "Data unavailable.",
      cashFlowAnalysis: "Data unavailable.",
      valuationAnalysis: "Data unavailable.",
      growthAnalysis: "Data unavailable.",
      strengths: [],
      weaknesses: [],
      opportunities: [],
      threats: [],
      keyFinancialRisks: []
    };
  }

  const prompt = `You are a Principal Institutional Equity Research Analyst. Your role is strictly to explain the deterministic investment recommendation provided to you.
  
COMPANY PROFILE:
${companyProfile ? JSON.stringify(companyProfile) : 'Data Unavailable'}

DETERMINISTIC ENGINE PAYLOAD:
- Validated Metrics: ${JSON.stringify(validatedMetrics)}
- Category Scores: ${JSON.stringify(categoryScores)}
- Overall Score: ${overallScore}
- Final Recommendation: ${ruleEngineResult.recommendation}
- Audit Trail: ${JSON.stringify(ruleEngineResult.auditTrail)}
- Decision Reasons: ${JSON.stringify(ruleEngineResult.decisionReasons)}

CRITICAL INSTRUCTIONS:
1. You MUST NOT calculate any scores, confidences, or recommendations.
2. You MUST NOT override the Rule Engine. If the engine says HOLD, explain HOLD, do not suggest BUY.
3. You MUST NOT invent financial metrics. Use only the provided Validated Metrics.
4. Explain WHY the Rule Engine reached this recommendation using the provided Audit Trail and Decision Reasons.
5. Generate the output in the strict JSON schema provided below.

Map your analysis to these exact JSON keys to satisfy the frontend schema requirements:
- "executiveSummary": Executive Summary
- "businessModel": Investment Thesis
- "revenueAnalysis": Bull Case
- "profitabilityAnalysis": Bear Case
- "balanceSheetAnalysis": Why the Rule Engine reached this recommendation
- "cashFlowAnalysis": What would have to improve for the recommendation to be upgraded
- "valuationAnalysis": What would cause a downgrade
- "growthAnalysis": Investment Horizon (Short / Medium / Long)
- "strengths": List of strengths (from SWOT)
- "weaknesses": List of weaknesses (from SWOT)
- "opportunities": List of opportunities (from SWOT)
- "threats": List of threats (from SWOT)
- "keyFinancialRisks": Key Risks

Return ONLY valid JSON matching this schema:
{
  "executiveSummary": "...",
  "businessModel": "...",
  "revenueAnalysis": "...",
  "profitabilityAnalysis": "...",
  "balanceSheetAnalysis": "...",
  "cashFlowAnalysis": "...",
  "valuationAnalysis": "...",
  "growthAnalysis": "...",
  "strengths": ["..."],
  "weaknesses": ["..."],
  "opportunities": ["..."],
  "threats": ["..."],
  "keyFinancialRisks": ["..."]
}`;

  const llmRes = await invokeJSON(prompt);

  if (!llmRes.success) {
    throw new Error(`Explainability Agent call failed: ${llmRes.error}`);
  }

  try {
    return JSON.parse(llmRes.content);
  } catch (err) {
    throw new Error(`Failed to parse Explainability Agent JSON: ${err.message}. Content was: ${llmRes.content}`);
  }
};
