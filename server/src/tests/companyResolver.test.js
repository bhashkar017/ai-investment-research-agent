import { companyResolverNode, compileGraph } from '../services/graphService.js';
import { mockProfiles } from '../adapters/mockData.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

async function runTests() {
  logger.info('=== STARTING COMPANY RESOLVER AGENT UNIT TESTS ===');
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
    // 1. Standalone Execution: Valid Company Name
    logger.info('--- 1. Testing Standalone Execution: Valid Company ---');
    const validState = { companyName: 'Apple' };
    const validRes = await companyResolverNode(validState);
    
    assert(validRes.resolvedCompany !== null, 'Should resolve valid company');
    assert(validRes.resolvedCompany.symbol === 'AAPL', `Should resolve "Apple" to symbol "AAPL", got: ${validRes.resolvedCompany?.symbol}`);
    assert(validRes.errors === undefined || validRes.errors.length === 0, 'No errors should be recorded on valid company');
    assert(typeof validRes.executionMetrics.company_resolver === 'number' && validRes.executionMetrics.company_resolver >= 0, 'Metrics should record execution duration');
    assert(validRes.activeNode === 'company_resolver', 'Active node state should set to "company_resolver"');

    // 2. Standalone Execution: Invalid Company Name
    logger.info('--- 2. Testing Standalone Execution: Invalid Company ---');
    const invalidState = { companyName: 'invalid_non_existent_co_xyz' };
    const invalidRes = await companyResolverNode(invalidState);
    
    assert(invalidRes.resolvedCompany === null, 'Invalid company should resolve to null');
    assert(invalidRes.errors && invalidRes.errors.length > 0, 'Errors list should populate message');
    assert(invalidRes.errors[0].includes('Could not resolve'), 'Error message should explain resolution failure');

    // 3. Standalone Execution: Ambiguous Company Name
    logger.info('--- 3. Testing Standalone Execution: Ambiguous Company ---');
    const ambiguousState = { companyName: 'Alphabet' };
    const ambiguousRes = await companyResolverNode(ambiguousState);
    
    assert(ambiguousRes.resolvedCompany !== null, 'Ambiguous company should resolve successfully');
    const resolvedSymbol = ambiguousRes.resolvedCompany?.symbol;
    assert(resolvedSymbol === 'GOOG' || resolvedSymbol === 'GOOGL', `Should resolve "Alphabet" to Google ticker, got: ${resolvedSymbol}`);

    // 4. Standalone Execution: Adapter Failure handling
    logger.info('--- 4. Testing Standalone Execution: Adapter Failure ---');
    
    // Save original FMP API Key and restore it later to force FMP adapter error
    const originalApiKey = config.fmp.apiKey;
    const originalFinnhubApiKey = config.finnhub.apiKey;
    config.fmp.apiKey = '';
    config.finnhub.apiKey = '';
    
    // Save original AAPL descriptor
    const originalAAPLDescriptor = Object.getOwnPropertyDescriptor(mockProfiles, 'AAPL');
    
    // Force mockProfiles access to throw an error to simulate severe adapter/internal failure
    Object.defineProperty(mockProfiles, 'AAPL', {
      get() {
        throw new Error('Database connection failed');
      },
      configurable: true
    });

    try {
      const failureState = { companyName: 'Apple' };
      const failureRes = await companyResolverNode(failureState);
      
      assert(failureRes.resolvedCompany === null, 'Adapter failure should result in null resolvedCompany');
      assert(failureRes.errors && failureRes.errors.length > 0, 'Adapter failure should record error message');
      assert(failureRes.errors[0].includes('Database connection failed'), `Error message should capture error message, got: ${failureRes.errors[0]}`);
    } finally {
      // Restore original FMP API key
      config.fmp.apiKey = originalApiKey;
      config.finnhub.apiKey = originalFinnhubApiKey;

      // Restore original AAPL mock descriptor
      if (originalAAPLDescriptor) {
        Object.defineProperty(mockProfiles, 'AAPL', originalAAPLDescriptor);
      } else {
        delete mockProfiles.AAPL;
      }
    }

    // 5. Graph Integration Execution: Success Path
    logger.info('--- 5. Testing Graph Integration success path ---');
    const graphApp = compileGraph();
    const graphRes = await graphApp.invoke({
      companyName: 'Apple',
      researchGoal: 'Verify resolver integration'
    });

    assert(graphRes.resolvedCompany !== null, 'Graph path should resolve valid company');
    assert(graphRes.resolvedCompany.symbol === 'AAPL', 'Graph state symbol should match AAPL');
    assert(graphRes.activeNode === 'final_report_generator', 'Graph should execute through to the end generator node');

    // 6. Graph Integration Execution: Error Termination Path
    logger.info('--- 6. Testing Graph Integration early error path ---');
    const graphErrRes = await graphApp.invoke({
      companyName: 'invalid_non_existent_co_xyz',
      researchGoal: 'Verify resolver failure termination'
    });

    assert(graphErrRes.resolvedCompany === null, 'Graph state symbol should remain null');
    assert(graphErrRes.errors && graphErrRes.errors.length > 0, 'Errors should collect on state');
    assert(graphErrRes.activeNode === 'company_resolver', 'Graph execution should terminate at resolver node');
    assert(graphErrRes.finalReport === null, 'Graph execution should bypass all subsequent nodes');

    logger.info(`=== COMPANY RESOLVER AGENT UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Company Resolver agent unit tests encountered an exception:', error);
    process.exit(1);
  }
}

runTests();
