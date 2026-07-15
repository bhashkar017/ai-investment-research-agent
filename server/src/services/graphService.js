import { StateGraph, START, END } from '@langchain/langgraph';
import { logger } from '../utils/logger.js';
import {
  resolveTicker,
  getCompanyProfile,
  getCurrentQuote,
  getHistoricalData,
  getFinancialStatistics,
  getBalanceSheet,
  getIncomeStatement,
  getCashFlow
} from '../adapters/financialDataProvider.js';
import { invokeJSON } from '../providers/geminiProvider.js';
import { generateRecommendation } from './recommendationEngine.js';
import { validateFinancialData } from './dataValidation.js';
import { normalizeMetrics } from './normalizationEngine.js';
import { calculateScores } from './scoringEngine.js';
import { applyRules } from './ruleEngine.js';
import { generateExplainability } from './explainabilityAgent.js';

// Define the AgentState reducer logic
export const stateChannels = {
  companyName: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => ""
  },
  researchGoal: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => "Perform thorough investment research and valuation analysis."
  },
  resolvedCompany: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  financialData: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  newsData: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  riskData: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  compiledEvidence: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  financialAnalysis: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  newsAnalysis: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  riskAnalysis: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  scenarioAnalysis: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  devilsAdvocateCritique: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  confidenceEvidence: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  committeeVote: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  explainabilityDetails: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  finalReport: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => null
  },
  errors: {
    reducer: (x, y) => (x || []).concat(y || []),
    default: () => []
  },
  retryCount: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => 0
  },
  activeNode: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => ""
  },
  agentLogs: {
    reducer: (x, y) => (x || []).concat(y || []),
    default: () => []
  },
  citations: {
    reducer: (x, y) => (x || []).concat(y || []),
    default: () => []
  },
  streamStatus: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => "idle"
  },
  tokenUsage: {
    reducer: (x, y) => {
      const prev = x || { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      const next = y || { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      return {
        promptTokens: prev.promptTokens + next.promptTokens,
        completionTokens: prev.completionTokens + next.completionTokens,
        totalTokens: prev.totalTokens + next.totalTokens
      };
    },
    default: () => ({ promptTokens: 0, completionTokens: 0, totalTokens: 0 })
  },
  costEstimate: {
    reducer: (x, y) => y !== undefined ? y : x,
    default: () => 0.0
  },
  executionMetrics: {
    reducer: (x, y) => ({ ...(x || {}), ...(y || {}) }),
    default: () => ({})
  },
  reasoningTrace: {
    reducer: (x, y) => (x || []).concat(y || []),
    default: () => []
  }
};

/* ==========================================
   STUB NODE IMPLEMENTATIONS
   ========================================== */

/**
 * Helper to measure execution time of node stubs.
 */
const executeStubNode = (nodeName, callback, state) => {
  const start = Date.now();
  logger.info(`Executing Node: ${nodeName}`);
  
  const updates = callback(state);
  const duration = Date.now() - start;
  
  return {
    ...updates,
    activeNode: nodeName,
    agentLogs: [`[INFO] Finished executing ${nodeName} in ${duration}ms`],
    executionMetrics: {
      [nodeName]: duration
    }
  };
};

/**
 * Company Resolver Node.
 * Resolves the company name to a ticker symbol using the Yahoo Finance Adapter.
 */
export const companyResolverNode = async (state) => {
  const start = Date.now();
  const name = state.companyName || "";
  logger.info(`Company Resolver Node: Resolving "${name}"...`);

  try {
    const symbol = await resolveTicker(name);
    const duration = Date.now() - start;

    if (!symbol) {
      logger.warn(`Company Resolver Node: Resolution failed for "${name}"`);
      return {
        resolvedCompany: null,
        errors: [`Could not resolve company name: "${name}"`],
        activeNode: 'company_resolver',
        agentLogs: [`[WARN] Failed to resolve company name: "${name}" in ${duration}ms`],
        executionMetrics: {
          company_resolver: duration
        }
      };
    }

    logger.info(`Company Resolver Node: Resolved "${name}" to symbol: ${symbol}`);
    return {
      resolvedCompany: {
        symbol: symbol,
        name: name,
        exchange: 'NASDAQ'
      },
      activeNode: 'company_resolver',
      agentLogs: [`[INFO] Resolved company "${name}" to ${symbol} in ${duration}ms`],
      executionMetrics: {
        company_resolver: duration
      }
    };
  } catch (err) {
    const duration = Date.now() - start;
    logger.error(`Company Resolver Node Error: ${err.message}`);
    return {
      resolvedCompany: null,
      errors: [`Error resolving company name: ${err.message}`],
      activeNode: 'company_resolver',
      agentLogs: [`[ERROR] Error resolving company name: ${err.message} in ${duration}ms`],
      executionMetrics: {
        company_resolver: duration
      }
    };
  }
};

/**
 * Stub Research Orchestrator Node.
 */
export const researchOrchestratorNode = (state) => {
  return executeStubNode('research_orchestrator', () => {
    return {};
  }, state);
};

/**
 * Financial Analyst Node.
 * Fetches all available financial statements, statistics, and profile details in parallel,
 * then analyzes corporate fundamentals using Gemini in Structured JSON Mode.
 */
export const financialAnalystNode = async (state) => {
  const start = Date.now();
  const resolvedCompany = state.resolvedCompany;
  
  if (!resolvedCompany || !resolvedCompany.symbol) {
    const duration = Date.now() - start;
    logger.warn('Financial Analyst Node: resolvedCompany symbol is missing.');
    return {
      activeNode: 'financial_analyst',
      errors: ['Financial Analyst: Ticker symbol is missing from state.'],
      agentLogs: ['[WARN] Financial Analyst bypassed: Ticker symbol missing.'],
      reasoningTrace: ['[WARN] Financial Analyst execution bypassed due to missing company ticker.'],
      executionMetrics: { financial_analyst: duration }
    };
  }

  const ticker = resolvedCompany.symbol;
  logger.info(`Financial Analyst Node: Performing financial analysis for ticker: ${ticker}...`);

  // Reuse existing financial analysis if available (e.g., during committee reevaluation loop).
  // This prevents redundant LLM calls when the underlying financial data hasn't changed.
  if (state.financialAnalysis) {
    const duration = Date.now() - start;
    logger.info('[GRAPH STATE REUSE] financialAnalysis already exists. Skipping LLM re-invocation.');
    return {
      activeNode: 'financial_analyst',
      agentLogs: [`[INFO] Reused cached financial analysis in ${duration}ms`],
      reasoningTrace: ['[TRACE] Financial analysis reused from prior graph pass (no LLM call).'],
      executionMetrics: { financial_analyst: duration }
    };
  }

  try {
    let profile, quote, historical, statistics, balanceSheet, incomeStatement, cashFlow;
    let reusedState = false;
    let settledResults;

    if (state.financialData) {
      logger.info('[GRAPH STATE REUSE]');
      profile = state.financialData.profile;
      quote = state.financialData.quote;
      historical = state.financialData.historical;
      statistics = state.financialData.statistics;
      balanceSheet = state.financialData.balanceSheet;
      incomeStatement = state.financialData.incomeStatement;
      cashFlow = state.financialData.cashFlow;
      reusedState = true;
    } else {
      // 1. Fetch all 7 data modules in parallel using Promise.allSettled to handle partial failures
      settledResults = await Promise.allSettled([
        getCompanyProfile(ticker),
        getCurrentQuote(ticker),
        getHistoricalData(ticker),
        getFinancialStatistics(ticker),
        getBalanceSheet(ticker),
        getIncomeStatement(ticker),
        getCashFlow(ticker)
      ]);

      profile = settledResults[0].status === 'fulfilled' ? settledResults[0].value : null;
      quote = settledResults[1].status === 'fulfilled' ? settledResults[1].value : null;
      historical = settledResults[2].status === 'fulfilled' ? settledResults[2].value : null;
      statistics = settledResults[3].status === 'fulfilled' ? settledResults[3].value : null;
      balanceSheet = settledResults[4].status === 'fulfilled' ? settledResults[4].value : null;
      incomeStatement = settledResults[5].status === 'fulfilled' ? settledResults[5].value : null;
      cashFlow = settledResults[6].status === 'fulfilled' ? settledResults[6].value : null;

      // List any failed endpoints for logging
      const failedModules = [];
      const moduleNames = [
        'Company Profile',
        'Current Quote',
        'Historical Data',
        'Key Statistics',
        'Balance Sheet',
        'Income Statement',
        'Cash Flow'
      ];
      settledResults.forEach((res, index) => {
        if (res.status === 'rejected') {
          failedModules.push(`${moduleNames[index]} (${res.reason?.message || 'unknown error'})`);
        }
      });

      if (failedModules.length > 0) {
        logger.warn(`Financial Analyst Node: Encountered partial data source failures:\n - ${failedModules.join('\n - ')}`);
      }
    }

    // 2. Log size metrics of data sections
    const getLengthStr = (obj) => obj ? JSON.stringify(obj).length : 0;
    logger.info(`[DATA SIZES] for ${ticker}:
      - Profile: ${getLengthStr(profile)} chars
      - Quote: ${getLengthStr(quote)} chars
      - Historical: ${getLengthStr(historical)} chars (${historical?.length || 0} points)
      - Statistics: ${getLengthStr(statistics)} chars
      - Balance Sheet: ${getLengthStr(balanceSheet)} chars
      - Income Statement: ${getLengthStr(incomeStatement)} chars
      - Cash Flow: ${getLengthStr(cashFlow)} chars`);

    // 3. Summarize data to shorten prompt
    const latestBalanceSheet = (balanceSheet && balanceSheet.statements && balanceSheet.statements.length > 0)
      ? balanceSheet.statements[0]
      : null;
    const latestIncomeStatement = (incomeStatement && incomeStatement.statements && incomeStatement.statements.length > 0)
      ? incomeStatement.statements[0]
      : null;
    const latestCashFlow = (cashFlow && cashFlow.statements && cashFlow.statements.length > 0)
      ? cashFlow.statements[0]
      : null;
    const last5Historical = historical ? historical.slice(-5) : null;

    // Phase 1: Extract and Validate Financial Data
    const rawMetrics = {
      revenue: latestIncomeStatement?.revenue || latestIncomeStatement?.totalRevenue,
      grossProfit: latestIncomeStatement?.grossProfit,
      operatingIncome: latestIncomeStatement?.operatingIncome,
      netIncome: latestIncomeStatement?.netIncome,
      ebitda: latestIncomeStatement?.ebitda,
      
      totalAssets: latestBalanceSheet?.totalAssets,
      totalLiabilities: latestBalanceSheet?.totalLiabilities,
      totalDebt: latestBalanceSheet?.totalDebt || latestBalanceSheet?.longTermDebt,
      totalEquity: latestBalanceSheet?.totalStockholdersEquity || latestBalanceSheet?.totalEquity,
      cashAndEquivalents: latestBalanceSheet?.cashAndCashEquivalents || latestBalanceSheet?.cashAndShortTermInvestments || latestBalanceSheet?.cashAndEquivalents || latestBalanceSheet?.cash,
      currentAssets: latestBalanceSheet?.totalCurrentAssets || latestBalanceSheet?.currentAssets,
      currentLiabilities: latestBalanceSheet?.totalCurrentLiabilities || latestBalanceSheet?.currentLiabilities,

      operatingCashFlow: latestCashFlow?.operatingCashFlow,
      capitalExpenditure: latestCashFlow?.capitalExpenditure,
      freeCashFlow: latestCashFlow?.freeCashFlow,

      marketCap: quote?.marketCap || statistics?.marketCap,
      currentPrice: quote?.price || quote?.currentPrice,
      beta: profile?.beta
    };
// console.log("========== RAW METRICS ==========");
// console.log(rawMetrics);
// console.log("=================================");



    const validationResult = validateFinancialData(rawMetrics);

    console.log("========== VALIDATION ==========");
console.log(validationResult);
console.log("================================");
    
    // Execution Logging: Provider and Validation
    logger.info(`[EXECUTION LOG] Provider Used: FMP/Finnhub/Mock`);
    logger.info(`[EXECUTION LOG] Validation Passed: ${validationResult.hasMinimumData ? 'Yes' : 'No'}`);

    if (!validationResult.hasMinimumData) {
      logger.info(`[EXECUTION LOG] Normalization Passed: No`);
      logger.info(`[EXECUTION LOG] Scoring Passed: No`);
      logger.info(`[EXECUTION LOG] Rule Engine Executed: No`);

      const finalAnalysisResult = {
        executiveSummary: "Financial statements unavailable. Deterministic analysis could not be completed.",
        businessModel: "Data unavailable.",
        status: "INSUFFICIENT_DATA",
        overallFinancialScore: null,
        categoryScores: null,
        investmentOpinion: null,
        ruleEngineResult: {
          recommendation: null,
          recommendationScore: null,
          confidence: 0,
          auditTrail: [],
          decisionReasons: ["Unable to calculate deterministic score because required financial metrics are missing."]
        }
      };

      return {
        financialData: { metrics: validationResult.metrics, anomalies: validationResult.anomalies },
        financialAnalysis: finalAnalysisResult,
        costAccumulator: state.costAccumulator || 0,
        logs: [...(state.logs || []), `[INFO] Financial analysis aborted due to missing required metrics.`]
      };
    }

    // Phase 2, 3, 4: Deterministic Scoring & Rules
    const normalizedMetrics = normalizeMetrics(validationResult.metrics);
    logger.info(`[EXECUTION LOG] Normalization Passed: Yes`);
    
    const scores = calculateScores(normalizedMetrics, profile?.sector);
    logger.info(`[EXECUTION LOG] Scoring Passed: Yes`);

    const ruleEngineResult = applyRules({
      categoryScores: scores.categoryScores,
      overallScore: scores.overallScore,
      validatedMetrics: validationResult.metrics,
      sector: profile?.sector
    });
    logger.info(`[EXECUTION LOG] Rule Engine Executed: Yes`);

    // 4. Generate text analysis via Explainability Agent
    let parsedAnalysis = null;
    const startLLM = Date.now();
    try {
      parsedAnalysis = await generateExplainability({
        companyProfile: profile,
        validatedMetrics: validationResult.metrics,
        categoryScores: scores.categoryScores,
        overallScore: scores.overallScore,
        ruleEngineResult: ruleEngineResult,
        status: "OK"
      });
    } catch (err) {
      logger.error(`Explainability Agent Error: ${err.message}`);
      throw err;
    }
    const duration = Date.now() - startLLM;

    // Combine deterministic engine results with LLM text analysis
    const finalAnalysisResult = {
      ...parsedAnalysis,
      overallFinancialScore: scores.overallScore,
      categoryScores: scores.categoryScores,
      investmentOpinion: ruleEngineResult.recommendation,
      ruleEngineResult: ruleEngineResult,
      status: "OK"
    };

    const cost = 0.001; // placeholder for now since cost logic is abstracted to explainability agent

    const logMsg = `[INFO] Financial analysis completed for ${ticker} in ${duration}ms. Cost: $${cost.toFixed(5)}`;
    const gatheredCount = reusedState
      ? [profile, quote, historical, statistics, balanceSheet, incomeStatement, cashFlow].filter(x => x !== null).length
      : (settledResults ? settledResults.filter(r => r.status === 'fulfilled').length : 0);
    const traceMsg = `[TRACE] Financial Analyst gathered ${gatheredCount}/7 modules. Overall Financial Score evaluated: ${scores.overallScore}/100. Recommendation: ${ruleEngineResult.recommendation}`;

    return {
      financialData: {
        profile,
        quote,
        historical,
        statistics,
        balanceSheet,
        incomeStatement,
        cashFlow
      },
      financialAnalysis: finalAnalysisResult,
      activeNode: 'financial_analyst',
      agentLogs: [logMsg],
      reasoningTrace: [traceMsg],
      tokenUsage: {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0
      },
      costEstimate: cost,
      executionMetrics: {
        financial_analyst: duration
      }
    };
  } catch (err) {
    const duration = Date.now() - start;
    logger.error(`Financial Analyst Node Error: ${err.message}`);
    return {
      activeNode: 'financial_analyst',
      errors: [`Financial Analyst Error: ${err.message}`],
      agentLogs: [`[ERROR] Financial Analyst failed: ${err.message} in ${duration}ms`],
      reasoningTrace: [`[ERROR] Financial Analyst failed: ${err.message}`],
      executionMetrics: {
        financial_analyst: duration
      }
    };
  }
};

/**
 * Stub News Analyst Node.
 */
export const newsAnalystNode = (state) => {
  return executeStubNode('news_analyst', () => {
    return {
      newsData: { mockArticlesCount: 2 },
      newsAnalysis: 'News analysis: Bullish market sentiment.'
    };
  }, state);
};

/**
 * Stub Risk Analyst Node.
 */
export const riskAnalystNode = (state) => {
  return executeStubNode('risk_analyst', () => {
    return {
      riskData: { mockRisksCount: 1 },
      riskAnalysis: 'Risk analysis: Antitrust concerns present.'
    };
  }, state);
};

/**
 * Stub Evidence Collector Node.
 */
export const evidenceCollectorNode = (state) => {
  return executeStubNode('evidence_collector', () => {
    return {
      compiledEvidence: 'Compiled facts: Cash=High, Sentiment=Bullish, Risk=Antitrust.'
    };
  }, state);
};

/**
 * Stub Scenario Analysis Node.
 */
export const scenarioAnalysisNode = (state) => {
  return executeStubNode('scenario_analysis', () => {
    return {
      scenarioAnalysis: {
        Bull: { target: 210, desc: 'AI tailwinds push growth' },
        Base: { target: 190, desc: 'Steady market penetration' },
        Bear: { target: 160, desc: 'Macroeconomic deceleration' },
        Recession: { target: 140, desc: 'GDP contraction' },
        HighInflation: { target: 150, desc: 'Margin compression' },
        HighInterestRate: { target: 155, desc: 'Increased cost of capital' },
        AIBoom: { target: 220, desc: 'Accelerated tech deployment' },
        SupplyChainShock: { target: 145, desc: 'Logistics bottlenecks' }
      }
    };
  }, state);
};

/**
 * Stub Devil's Advocate Node.
 */
export const devilsAdvocateNode = (state) => {
  return executeStubNode('devils_advocate', () => {
    return {
      devilsAdvocateCritique: {
        critiquePoints: ['Valuation assumptions are overly bullish.', 'Regulatory risks are downplayed.'],
        rebuttalInstructions: 'Verify margin durability and evaluate historical antitrust penalties.'
      }
    };
  }, state);
};

/**
 * Stub Confidence Engine Node.
 */
export const confidenceEvidenceNode = (state) => {
  return executeStubNode('confidence_engine', () => {
    return {
      confidenceEvidence: {
        financialConfidence: 0.90,
        newsConfidence: 0.80,
        riskConfidence: 0.70,
        scenarioConfidence: 0.85,
        evidenceStrength: 0.82,
        citationCoverage: 0.95
      },
      citations: ['https://investor.apple.com/q3-report', 'https://reuters.com/apple-antitrust']
    };
  }, state);
};

/**
 * Investment Committee Node.
 */
export const investmentCommitteeNode = (state) => {
  return executeStubNode('investment_committee', () => {
    const currentRetry = state.retryCount || 0;
    
    // Wire deterministic engine output to the frontend
    const ruleEngineResult = state.financialAnalysis?.ruleEngineResult || {};
    const decision = ruleEngineResult.recommendation || 'HOLD';
    const confidence = (ruleEngineResult.recommendationScore || 3) / 5;
    const auditTrail = ruleEngineResult.auditTrail?.join('\n') || 'Rule engine trail missing.';
    const reasons = ruleEngineResult.decisionReasons || [];
    
    return {
      committeeVote: {
        decision: decision,
        votes: { buy: decision.includes('BUY') ? 5 : 0, hold: decision === 'HOLD' ? 5 : 0, sell: decision.includes('SELL') ? 5 : 0 },
        rationale: `Deterministic Audit Trail:\n${auditTrail}`,
        confidence: confidence,
        assumptions: reasons,
        rejectedEvidence: [],
        needsReevaluation: false,
        reevaluationReason: null
      },
      retryCount: currentRetry + 1
    };
  }, state);
};

/**
 * Stub Explainability Engine Node.
 */
export const explainabilityEngineNode = (state) => {
  return executeStubNode('explainability_engine', () => {
    return {
      explainabilityDetails: {
        localShapleyEstimates: { financials: 0.50, sentiment: 0.30, risks: -0.20 },
        featureImportanceText: 'Strong balance sheet carries the positive outlook.'
      }
    };
  }, state);
};

/**
 * Stub Final Report Generator Node.
 */
export const finalReportGeneratorNode = (state) => {
  return executeStubNode('final_report_generator', () => {
    return {
      finalReport: '# Investment Report\n\n- Executive Summary\n- Financials\n- Recommendation: BUY.',
      streamStatus: 'complete'
    };
  }, state);
};

/* ==========================================
   CONDITIONAL ROUTING HELPERS
   ========================================== */

/**
 * Conditional router for Company Resolver.
 */
export const isTickerResolved = (state) => {
  if (state.resolvedCompany && state.resolvedCompany.symbol) {
    return 'orchestrate';
  }
  return 'error';
};

/**
 * Conditional router for Investment Committee loopback retry check.
 */
export const shouldReevaluate = (state) => {
  const vote = state.committeeVote;
  const retries = state.retryCount || 0;
  
  if (vote && vote.needsReevaluation && retries < 3) {
    logger.info(`Re-evaluation triggered (retryCount: ${retries}). Routing back to orchestrator...`);
    return 'retry';
  }
  
  logger.info('Proceeding to explainability phase...');
  return 'explain';
};

/* ==========================================
   GRAPH COMPILER
   ========================================== */

/**
 * Compiles the StateGraph mapping nodes and edges.
 * @returns {Pregel} - Compiled graph application instance.
 */
export const compileGraph = () => {
  const graph = new StateGraph({
    channels: stateChannels
  });

  // 1. Register all 11 nodes
  graph.addNode('company_resolver', companyResolverNode);
  graph.addNode('research_orchestrator', researchOrchestratorNode);
  graph.addNode('financial_analyst', financialAnalystNode);
  graph.addNode('news_analyst', newsAnalystNode);
  graph.addNode('risk_analyst', riskAnalystNode);
  graph.addNode('evidence_collector', evidenceCollectorNode);
  graph.addNode('scenario_analysis', scenarioAnalysisNode);
  graph.addNode('devils_advocate', devilsAdvocateNode);
  graph.addNode('confidence_engine', confidenceEvidenceNode);
  graph.addNode('investment_committee', investmentCommitteeNode);
  graph.addNode('explainability_engine', explainabilityEngineNode);
  graph.addNode('final_report_generator', finalReportGeneratorNode);

  // 2. Set entry point
  graph.addEdge(START, 'company_resolver');

  // 3. Conditional route from resolver
  graph.addConditionalEdges(
    'company_resolver',
    isTickerResolved,
    {
      orchestrate: 'research_orchestrator',
      error: END
    }
  );

  // 4. Parallel execution from orchestrator
  graph.addEdge('research_orchestrator', 'financial_analyst');
  graph.addEdge('research_orchestrator', 'news_analyst');
  graph.addEdge('research_orchestrator', 'risk_analyst');

  // 5. Connect analysts to collector (joining parallel branches)
  graph.addEdge('financial_analyst', 'evidence_collector');
  graph.addEdge('news_analyst', 'evidence_collector');
  graph.addEdge('risk_analyst', 'evidence_collector');

  // 6. Linear flow from collector up to committee
  graph.addEdge('evidence_collector', 'scenario_analysis');
  graph.addEdge('scenario_analysis', 'devils_advocate');
  graph.addEdge('devils_advocate', 'confidence_engine');
  graph.addEdge('confidence_engine', 'investment_committee');

  // 7. Conditional loopback retry from committee
  graph.addConditionalEdges(
    'investment_committee',
    shouldReevaluate,
    {
      retry: 'research_orchestrator',
      explain: 'explainability_engine'
    }
  );

  // 8. Connection to end report
  graph.addEdge('explainability_engine', 'final_report_generator');
  graph.addEdge('final_report_generator', END);

  return graph.compile();
};
