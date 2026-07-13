import { financialAnalystNode, compileGraph } from '../services/graphService.js';
import yahooFinance from 'yahoo-finance2';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING FINANCIAL ANALYST AGENT UNIT TESTS ===');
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
    // 1. Standalone Execution: Valid Company (AAPL)
    logger.info('--- 1. Testing Standalone Execution: Valid Ticker (AAPL) ---');
    const validState = {
      resolvedCompany: { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ' }
    };
    
    const validRes = await financialAnalystNode(validState);
    
    assert(validRes.financialData !== null, 'Should return financialData');
    assert(validRes.financialAnalysis !== null, 'Should return financialAnalysis');
    
    // Print the keys and structure of the parsed response
    console.log('[DEBUG] parsed analysis keys:', Object.keys(validRes.financialAnalysis || {}));
    console.log('[DEBUG] parsed analysis body:', JSON.stringify(validRes.financialAnalysis, null, 2));

    // Check JSON Schema validity
    const analysis = validRes.financialAnalysis;
    assert(typeof analysis.executiveSummary === 'string' && analysis.executiveSummary.length > 0, 'Schema contains executiveSummary');
    assert(typeof analysis.financialHealth?.score === 'number', `Schema contains financialHealth.score: ${analysis.financialHealth?.score}`);
    assert(typeof analysis.financialHealth?.reasoning === 'string', `Schema contains financialHealth.reasoning: ${analysis.financialHealth?.reasoning}`);
    assert(analysis.investmentOpinion === undefined, `Schema no longer contains investmentOpinion: ${analysis.investmentOpinion}`);
    assert(Array.isArray(analysis.strengths), 'Schema contains strengths array');
    
    // Check Observability updates
    assert(validRes.tokenUsage && typeof validRes.tokenUsage.totalTokens === 'number' && validRes.tokenUsage.totalTokens > 0, `Should track tokenUsage, total: ${validRes.tokenUsage?.totalTokens}`);
    assert(validRes.costEstimate && typeof validRes.costEstimate === 'number' && validRes.costEstimate > 0, `Should track costEstimate, USD: ${validRes.costEstimate}`);
    assert(validRes.executionMetrics && typeof validRes.executionMetrics.financial_analyst === 'number', 'Should record executionMetrics');
    assert(validRes.agentLogs && validRes.agentLogs.length > 0, 'Should record agentLogs');
    assert(validRes.reasoningTrace && validRes.reasoningTrace.length > 0, 'Should record reasoningTrace');

    // 2. Standalone Execution: Partial Failure Recovery
    logger.info('--- 2. Testing Standalone Execution: Partial Failure Recovery (Balance Sheet API fails) ---');
    
    // Intercept getBalanceSheet to fail
    global.__INTERCEPTORS__.getBalanceSheet = async function (symbol) {
      throw new Error('Balance sheet fetch connection timeout');
    };

    try {
      const partialRes = await financialAnalystNode(validState);
      
      assert(partialRes.financialData !== null, 'Should return financialData on partial failure');
      assert(partialRes.errors === undefined || partialRes.errors.length === 0, 'Should not output crash errors on partial data failure');
      assert(partialRes.financialAnalysis !== null, 'Should still successfully generate financial analysis on partial data');
      assert(typeof partialRes.financialAnalysis.executiveSummary === 'string', 'Generated analysis contains valid schema properties');
      
      console.log('[INFO] Completed financial analysis with missing balance sheet endpoint data.');
    } finally {
      // Restore original
      delete global.__INTERCEPTORS__.getBalanceSheet;
    }

    // 3. Standalone Execution: Invalid Company/Missing Ticker
    logger.info('--- 3. Testing Standalone Execution: Missing Ticker --- / Bypassing');
    const invalidState = { resolvedCompany: null };
    const invalidRes = await financialAnalystNode(invalidState);
    assert(invalidRes.errors && invalidRes.errors.length > 0, 'Should return errors listing on missing ticker');
    assert(invalidRes.errors[0].includes('Ticker symbol is missing'), 'Error message describes missing ticker');

    // 4. Graph Integration: Complete path
    logger.info('--- 4. Testing Graph Integration ---');
    const app = compileGraph();
    const graphRes = await app.invoke({
      companyName: 'Apple',
      researchGoal: 'Verify financial analyst integration'
    });

    assert(graphRes.resolvedCompany.symbol === 'AAPL', 'Graph resolves ticker symbol');
    assert(graphRes.financialAnalysis !== null, 'Graph generates financial analysis');
    assert(typeof graphRes.financialAnalysis === 'object', 'Graph retains parsed analysis object');
    assert(graphRes.tokenUsage.totalTokens > 0, `Graph accumulates total tokenUsage: ${graphRes.tokenUsage.totalTokens}`);
    assert(graphRes.costEstimate > 0, `Graph accumulates costEstimate USD: $${graphRes.costEstimate}`);

    logger.info(`=== FINANCIAL ANALYST AGENT UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Financial Analyst agent unit tests encountered an exception:', error);
    process.exit(1);
  }
}

runTests();
