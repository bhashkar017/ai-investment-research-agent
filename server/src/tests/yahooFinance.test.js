import {
  searchCompany,
  resolveTicker,
  getCompanyProfile,
  getCurrentQuote,
  getHistoricalData,
  getFinancialStatistics,
  getBalanceSheet,
  getIncomeStatement,
  getCashFlow
} from '../adapters/yahooFinanceAdapter.js';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING YAHOO FINANCE ADAPTER UNIT TESTS ===');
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
    // 1. Test searchCompany
    logger.info('--- 1. Testing searchCompany ---');
    const searchRes = await searchCompany('Apple');
    assert(Array.isArray(searchRes), 'searchCompany should return an array');
    assert(searchRes.length > 0, 'searchCompany should return matching results');
    if (searchRes.length > 0) {
      const match = searchRes[0];
      assert(match.symbol && match.name, 'search result should contain symbol and name properties');
    }

    // 2. Test resolveTicker
    logger.info('--- 2. Testing resolveTicker ---');
    const ticker = await resolveTicker('Apple');
    assert(ticker === 'AAPL', `resolveTicker('Apple') should resolve to 'AAPL', got: ${ticker}`);

    // 3. Test getCompanyProfile
    logger.info('--- 3. Testing getCompanyProfile ---');
    const profile = await getCompanyProfile('AAPL');
    assert(profile.ticker === 'AAPL', 'profile should match ticker');
    assert(profile.sector && profile.industry && profile.summary, 'profile should contain sector, industry, and summary');

    // 4. Test getCurrentQuote
    logger.info('--- 4. Testing getCurrentQuote ---');
    const quote = await getCurrentQuote('AAPL');
    assert(quote.ticker === 'AAPL', 'quote should match ticker');
    assert(typeof quote.price === 'number', 'quote price should be a number');

    // 5. Test getHistoricalData
    logger.info('--- 5. Testing getHistoricalData ---');
    const hist = await getHistoricalData('AAPL', '1mo', '1d');
    assert(Array.isArray(hist), 'historical data should be an array');
    assert(hist.length > 0, 'historical data should contain elements');
    if (hist.length > 0) {
      const point = hist[0];
      assert(point.date && typeof point.close === 'number', 'historical data point should contain date and close price');
    }

    // 6. Test getFinancialStatistics
    logger.info('--- 6. Testing getFinancialStatistics ---');
    const stats = await getFinancialStatistics('AAPL');
    assert(stats.ticker === 'AAPL', 'financial stats should match ticker');
    assert(stats.hasOwnProperty('enterpriseValue') && stats.hasOwnProperty('forwardPE'), 'stats should contain enterpriseValue and forwardPE');

    // 7. Test getBalanceSheet
    logger.info('--- 7. Testing getBalanceSheet ---');
    const balance = await getBalanceSheet('AAPL');
    assert(balance.ticker === 'AAPL', 'balance sheet should match ticker');
    assert(Array.isArray(balance.statements), 'balance statements should be an array');
    if (balance.statements.length > 0) {
      const bs = balance.statements[0];
      assert(bs.hasOwnProperty('totalAssets') && bs.hasOwnProperty('totalLiabilities'), 'balance statement should contain totalAssets and totalLiabilities');
    }

    // 8. Test getIncomeStatement
    logger.info('--- 8. Testing getIncomeStatement ---');
    const income = await getIncomeStatement('AAPL');
    assert(income.ticker === 'AAPL', 'income statement should match ticker');
    assert(Array.isArray(income.statements), 'income statements should be an array');
    if (income.statements.length > 0) {
      const inc = income.statements[0];
      assert(inc.hasOwnProperty('totalRevenue') && inc.hasOwnProperty('netIncome'), 'income statement should contain totalRevenue and netIncome');
    }

    // 9. Test getCashFlow
    logger.info('--- 9. Testing getCashFlow ---');
    const cashFlow = await getCashFlow('AAPL');
    assert(cashFlow.ticker === 'AAPL', 'cash flow should match ticker');
    assert(Array.isArray(cashFlow.statements), 'cash flow statements should be an array');
    if (cashFlow.statements.length > 0) {
      const cf = cashFlow.statements[0];
      assert(cf.hasOwnProperty('operatingCashFlow') && cf.hasOwnProperty('freeCashFlow'), 'cash flow statement should contain operatingCashFlow and freeCashFlow');
    }

    logger.info(`=== UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Unit tests encountered an unhandled exception:', error);
    process.exit(1);
  }
}

runTests();
