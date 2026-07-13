import { compileGraph } from '../services/graphService.js';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING LANGGRAPH INFRASTRUCTURE UNIT TESTS ===');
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
    // 1. Verify Graph Compiles Successfully
    logger.info('--- 1. Testing Graph Compiler ---');
    const app = compileGraph();
    assert(app && typeof app.invoke === 'function', 'Graph should compile and expose invoke function');

    // 2. Verify Successful Path (Apple Inc.) with Retry Loop
    logger.info('--- 2. Testing Graph Successful Execution Path ---');
    const res = await app.invoke({
      companyName: 'Apple',
      researchGoal: 'Thorough Apple review'
    });

    // Check Company Resolver results
    assert(res.resolvedCompany !== null, 'Should resolve valid company symbol');
    assert(res.resolvedCompany.symbol === 'AAPL', 'Resolved ticker symbol should match expected AAPL');

    // Check Parallel execution logs and analytics updates
    assert(res.financialAnalysis !== null, 'Parallel financial analyst node should run');
    assert(res.newsAnalysis !== null, 'Parallel news analyst node should run');
    assert(res.riskAnalysis !== null, 'Parallel risk analyst node should run');

    // Check joining collector and engines
    assert(res.compiledEvidence !== null, 'Evidence collector node should combine reports');
    assert(res.scenarioAnalysis !== null, 'Scenario engine should populate 8 macro projections');
    assert(res.scenarioAnalysis.Bull && res.scenarioAnalysis.AIBoom, 'Projections should include specific Bull and AI Boom scenarios');
    
    // Check repositioned Confidence Engine
    assert(res.confidenceEvidence !== null, 'Confidence engine should execute');
    assert(res.confidenceEvidence.financialConfidence === 0.90, 'Confidence engine should score financial quality');

    // Check Devil's Advocate
    assert(res.devilsAdvocateCritique !== null, 'Devils Advocate should populate critiques');

    // Check Retry loop executions (needsReevaluation was forced true for retryCount < 1)
    assert(res.retryCount > 1, `Retry loop should loop back to Orchestrator and increment retryCount, count was: ${res.retryCount}`);
    assert(res.committeeVote.decision === 'BUY', 'Committee decision should resolve to BUY on the second pass');

    // Check explainability and report generation
    assert(res.explainabilityDetails !== null, 'Explainability engine should output feature weight estimates');
    assert(res.finalReport !== null, 'Report generator should compile markdown text');

    // Check Metrics tracking
    assert(res.executionMetrics.company_resolver !== undefined, 'Metrics should track resolver run duration');
    assert(res.executionMetrics.final_report_generator !== undefined, 'Metrics should track report generator run duration');

    // 3. Verify Error End Routing Path (Invalid Company Name)
    logger.info('--- 3. Testing Graph Error End Routing Path ---');
    const errRes = await app.invoke({
      companyName: 'invalid_company_name',
      researchGoal: 'Should trigger error'
    });
    assert(errRes.resolvedCompany === null, 'Error path should not resolve company');
    assert(errRes.errors.length > 0, 'Error path should populate error listings');
    assert(errRes.finalReport === null, 'Error path should terminate early and bypass report generation');

    // 4. Verify Streaming Events are Emitted
    logger.info('--- 4. Testing Graph Streaming Events ---');
    const stream = await app.stream({
      companyName: 'Microsoft',
      researchGoal: 'Microsoft streaming test'
    });

    let eventCount = 0;
    let containsResolverUpdate = false;
    let containsReportUpdate = false;

    for await (const event of stream) {
      eventCount++;
      const nodeKeys = Object.keys(event);
      if (nodeKeys.includes('company_resolver')) {
        containsResolverUpdate = true;
      }
      if (nodeKeys.includes('final_report_generator')) {
        containsReportUpdate = true;
      }
    }

    assert(eventCount > 0, `Graph stream should yield incremental updates, count was: ${eventCount}`);
    assert(containsResolverUpdate, 'Stream updates should contain resolver node transition event');
    assert(containsReportUpdate, 'Stream updates should contain final report generator transition event');

    logger.info(`=== LANGGRAPH INFRASTRUCTURE UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('LangGraph infrastructure unit tests encountered an exception:', error);
    process.exit(1);
  }
}

runTests();
