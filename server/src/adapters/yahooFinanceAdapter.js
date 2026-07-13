import yahooFinance from 'yahoo-finance2';
import { logger } from '../utils/logger.js';
import {
  mockProfiles,
  mockQuotes,
  mockHistorical,
  mockStatistics,
  mockBalanceSheets,
  mockIncomeStatements,
  mockCashFlows
} from './mockData.js';

// Extend prototype for methods not compiled in this package version
yahooFinance.prototype.search = async function (query, queryOptionsOverrides, moduleOptions) {
  return this._moduleExec({
    moduleName: "search",
    query: {
      url: "https://${YF_QUERY_HOST}/v1/finance/search",
      schemaKey: {},
      overrides: queryOptionsOverrides,
      runtime: { q: query },
    },
    result: {
      schemaKey: {}
    },
    moduleOptions,
  });
};

yahooFinance.prototype.quoteSummary = async function (symbol, queryOptionsOverrides, moduleOptions) {
  return this._moduleExec({
    moduleName: "quoteSummary",
    query: {
      url: "https://${YF_QUERY_HOST}/v10/finance/quoteSummary/" + symbol,
      schemaKey: {},
      overrides: queryOptionsOverrides,
    },
    result: {
      schemaKey: {},
      transformWith(rawResult) {
        if (!rawResult || !rawResult.quoteSummary) {
          throw new Error("Unexpected quoteSummary result: " + JSON.stringify(rawResult));
        }
        return rawResult.quoteSummary.result[0];
      }
    },
    moduleOptions,
  });
};

yahooFinance.prototype.chart = async function (symbol, queryOptionsOverrides, moduleOptions) {
  return this._moduleExec({
    moduleName: "chart",
    query: {
      url: "https://${YF_QUERY_HOST}/v8/finance/chart/" + symbol,
      schemaKey: {},
      overrides: queryOptionsOverrides,
    },
    result: {
      schemaKey: {},
      transformWith(rawResult) {
        if (!rawResult || !rawResult.chart) {
          throw new Error("Unexpected chart result: " + JSON.stringify(rawResult));
        }
        return rawResult.chart.result[0];
      }
    },
    moduleOptions,
  });
};

// Instantiate yahoo-finance2 class
const yfInstance = new yahooFinance();

// Startup verification
console.log('Available methods:');
['quote', 'quoteSummary', 'chart', 'search'].forEach(method => {
  const isAvailable = typeof yfInstance[method] === 'function';
  console.log(`${isAvailable ? '✓' : '✗'} ${method}`);
});

/**
 * Determines if an error is a genuine Yahoo rate limit, network failure, or service unavailability.
 * @param {Error} err - The caught error object.
 * @returns {boolean} - True if it's a genuine external error, false if it's an implementation or other error.
 */
const isYahooError = (err) => {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  const code = (err.code || '').toLowerCase();
  
  // Rate limit / Too Many Requests
  if (msg.includes('429') || msg.includes('too many requests') || err.status === 429) {
    return true;
  }
  // Network / DNS failures / Connection / Fetch / Timeout
  if (msg.includes('fetch') || msg.includes('network') || msg.includes('timeout') || 
      msg.includes('enotfound') || msg.includes('etimedout') || msg.includes('econnrefused') ||
      code === 'enotfound' || code === 'etimedout' || code === 'econnrefused') {
    return true;
  }
  // Service Unavailable / Bad Gateway / Gateway Timeout
  if (msg.includes('502') || msg.includes('503') || msg.includes('504')) {
    return true;
  }
  return false;
};

/**
 * Searches for a company on Yahoo Finance by its name or keyword.
 * @param {string} companyName - The name/keyword of the company.
 * @returns {Promise<Array<Object>>} - Normalized search results.
 */
export const searchCompany = async (companyName) => {
  if (!companyName || typeof companyName !== 'string' || companyName.trim() === '') {
    logger.warn('Search query is empty or invalid.');
    return [];
  }

  logger.info(`Searching company by name using yahoo-finance2: "${companyName}"...`);
  try {
    const res = await yfInstance.search(companyName);
    const quotes = res.quotes || [];
    
    logger.info(`Successfully retrieved ${quotes.length} search results from Yahoo API.`);
    return quotes.map(q => ({
      symbol: q.symbol,
      name: q.longname || q.shortname || '',
      exchange: q.exchange || '',
      type: q.quoteType || ''
    }));
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo Search API failed due to rate limit or network: ${err.message}. Falling back to mock search...`);
      const term = companyName.toLowerCase();
      const results = Object.values(mockProfiles).filter(p =>
        p.name.toLowerCase().includes(term) || p.ticker.toLowerCase().includes(term)
      );
      return results.map(r => ({
        symbol: r.ticker,
        name: r.name,
        exchange: 'NASDAQ',
        type: 'EQUITY'
      }));
    } else {
      logger.error(`Yahoo Search API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};

/**
 * Resolves a company name to its primary stock ticker symbol.
 * @param {string} companyName - The name of the company.
 * @returns {Promise<string|null>} - The ticker symbol or null.
 */
export const resolveTicker = async (companyName) => {
  const results = await searchCompany(companyName);
  const equity = results.find(r => r.type === 'EQUITY') || results[0];
  const ticker = equity ? equity.symbol : null;
  logger.info(`Resolved ticker for "${companyName}" to: ${ticker}`);
  return ticker;
};

/**
 * Fetches the company profile/description.
 * @param {string} ticker - The stock ticker.
 * @returns {Promise<Object>} - Normalized company profile.
 */
export const getCompanyProfile = async (ticker) => {
  logger.info(`Fetching company profile using yahoo-finance2 for: ${ticker}...`);
  try {
    const res = await yfInstance.quoteSummary(ticker, { modules: ['summaryProfile'] });
    const profile = res?.summaryProfile;
    if (!profile) {
      throw new Error('Profile details empty in response');
    }

    return {
      ticker,
      name: mockProfiles[ticker]?.name || ticker,
      sector: profile.sector || '',
      industry: profile.industry || '',
      summary: profile.longBusinessSummary || '',
      employees: profile.fullTimeEmployees || null,
      website: profile.website || ''
    };
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo Profile API failed due to rate limit or network: ${err.message}. Falling back to mock profile...`);
      if (mockProfiles[ticker]) {
        return mockProfiles[ticker];
      }
      throw new Error(`Profile not found for ticker: ${ticker}`);
    } else {
      logger.error(`Yahoo Profile API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};

/**
 * Fetches the current stock price and change details.
 * @param {string} ticker - The stock ticker.
 * @returns {Promise<Object>} - Normalized market quote.
 */
export const getCurrentQuote = async (ticker) => {
  logger.info(`Fetching current quote using yahoo-finance2 for: ${ticker}...`);
  try {
    const quote = await yfInstance.quote(ticker);
    if (!quote) throw new Error('Empty response from quote endpoint');

    return {
      ticker: quote.symbol || ticker,
      price: quote.regularMarketPrice || null,
      change: quote.regularMarketChange || null,
      changePercent: quote.regularMarketChangePercent || null,
      volume: quote.regularMarketVolume || null,
      marketCap: quote.marketCap || null,
      peRatio: quote.trailingPE || null
    };
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo Quote API failed due to rate limit or network: ${err.message}. Falling back to mock quote...`);
      if (mockQuotes[ticker]) {
        return mockQuotes[ticker];
      }
      throw new Error(`Quote not found for ticker: ${ticker}`);
    } else {
      logger.error(`Yahoo Quote API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};

/**
 * Fetches historical price data.
 * @param {string} ticker - The stock ticker.
 * @param {string} period - The time range (e.g., '1mo', '1y').
 * @param {string} interval - The granularity (e.g., '1d', '1wk').
 * @returns {Promise<Array<Object>>} - Normalized historical data array.
 */
export const getHistoricalData = async (ticker, period = '1mo', interval = '1d') => {
  logger.info(`Fetching historical prices using yahoo-finance2 for: ${ticker} (range: ${period}, interval: ${interval})...`);
  try {
    const res = await yfInstance.chart(ticker, { range: period, interval });
    const result = res;
    if (!result) {
      throw new Error('Chart data empty in response');
    }

    const timestamps = result.timestamp || [];
    const indicators = result.indicators?.quote?.[0] || {};
    const opens = indicators.open || [];
    const highs = indicators.high || [];
    const lows = indicators.low || [];
    const closes = indicators.close || [];
    const volumes = indicators.volume || [];

    logger.info(`Successfully retrieved ${timestamps.length} historical data points.`);
    return timestamps.map((t, idx) => ({
      date: new Date(t * 1000).toISOString().split('T')[0],
      open: opens[idx] !== undefined ? opens[idx] : null,
      high: highs[idx] !== undefined ? highs[idx] : null,
      low: lows[idx] !== undefined ? lows[idx] : null,
      close: closes[idx] !== undefined ? closes[idx] : null,
      volume: volumes[idx] !== undefined ? volumes[idx] : null
    }));
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo Chart API failed due to rate limit or network: ${err.message}. Falling back to mock history...`);
      if (mockHistorical[ticker]) {
        return mockHistorical[ticker];
      }
      throw new Error(`Historical data not found for ticker: ${ticker}`);
    } else {
      logger.error(`Yahoo Chart API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};

/**
 * Fetches key financial statistics/valuation details.
 * @param {string} ticker - The stock ticker.
 * @returns {Promise<Object>} - Normalized key statistics.
 */
export const getFinancialStatistics = async (ticker) => {
  logger.info(`Fetching financial statistics using yahoo-finance2 for: ${ticker}...`);
  try {
    const res = await yfInstance.quoteSummary(ticker, { modules: ['defaultKeyStatistics', 'financialData'] });
    const stats = res?.defaultKeyStatistics || {};
    const fin = res?.financialData || {};

    return {
      ticker,
      enterpriseValue: fin.enterpriseValue || null,
      forwardPE: stats.forwardPE || null,
      pegRatio: stats.pegRatio || null,
      priceToBook: stats.priceToBook || null,
      beta: stats.beta || null
    };
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo Stats API failed due to rate limit or network: ${err.message}. Falling back to mock statistics...`);
      if (mockStatistics[ticker]) {
        return mockStatistics[ticker];
      }
      throw new Error(`Financial statistics not found for ticker: ${ticker}`);
    } else {
      logger.error(`Yahoo Stats API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};

/**
 * Fetches company balance sheet statements.
 * @param {string} ticker - The stock ticker.
 * @returns {Promise<Object>} - Normalized balance sheet statements.
 */
export const getBalanceSheet = async (ticker) => {
  logger.info(`Fetching balance sheet using yahoo-finance2 for: ${ticker}...`);
  try {
    const res = await yfInstance.quoteSummary(ticker, { modules: ['balanceSheetHistory'] });
    const history = res?.balanceSheetHistory?.balanceSheetStatements || [];

    return {
      ticker,
      statements: history.map(s => ({
        date: s.endDate || '',
        totalAssets: s.totalAssets || null,
        totalLiabilities: s.totalLiab || null,
        totalEquity: s.totalStockholderEquity || null,
        cash: s.cash || null,
        longTermDebt: s.longTermDebt || null
      }))
    };
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo BalanceSheet API failed due to rate limit or network: ${err.message}. Falling back to mock balance sheets...`);
      if (mockBalanceSheets[ticker]) {
        return mockBalanceSheets[ticker];
      }
      throw new Error(`Balance sheet not found for ticker: ${ticker}`);
    } else {
      logger.error(`Yahoo BalanceSheet API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};

/**
 * Fetches company income statement statements.
 * @param {string} ticker - The stock ticker.
 * @returns {Promise<Object>} - Normalized income statements.
 */
export const getIncomeStatement = async (ticker) => {
  logger.info(`Fetching income statement using yahoo-finance2 for: ${ticker}...`);
  try {
    const res = await yfInstance.quoteSummary(ticker, { modules: ['incomeStatementHistory'] });
    const history = res?.incomeStatementHistory?.incomeStatementHistory || [];

    return {
      ticker,
      statements: history.map(s => ({
        date: s.endDate || '',
        totalRevenue: s.totalRevenue || null,
        netIncome: s.netIncome || null,
        grossProfit: s.grossProfit || null,
        operatingIncome: s.operatingIncome || null,
        eps: s.basicEps || null
      }))
    };
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo IncomeStatement API failed due to rate limit or network: ${err.message}. Falling back to mock income statements...`);
      if (mockIncomeStatements[ticker]) {
        return mockIncomeStatements[ticker];
      }
      throw new Error(`Income statement not found for ticker: ${ticker}`);
    } else {
      logger.error(`Yahoo IncomeStatement API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};

/**
 * Fetches company cash flow statements.
 * @param {string} ticker - The stock ticker.
 * @returns {Promise<Object>} - Normalized cash flow statements.
 */
export const getCashFlow = async (ticker) => {
  logger.info(`Fetching cash flow using yahoo-finance2 for: ${ticker}...`);
  try {
    const res = await yfInstance.quoteSummary(ticker, { modules: ['cashflowStatementHistory'] });
    const history = res?.cashflowStatementHistory?.cashflowStatements || [];

    return {
      ticker,
      statements: history.map(s => ({
        date: s.endDate || '',
        operatingCashFlow: s.totalCashFromOperatingActivities || null,
        capitalExpenditure: s.capitalExpenditures || null,
        freeCashFlow: (s.totalCashFromOperatingActivities && s.capitalExpenditures) ? 
                      (s.totalCashFromOperatingActivities + s.capitalExpenditures) : null
      }))
    };
  } catch (err) {
    if (isYahooError(err)) {
      logger.warn(`Yahoo CashFlow API failed due to rate limit or network: ${err.message}. Falling back to mock cash flows...`);
      if (mockCashFlows[ticker]) {
        return mockCashFlows[ticker];
      }
      throw new Error(`Cash flow statement not found for ticker: ${ticker}`);
    } else {
      logger.error(`Yahoo CashFlow API failed due to implementation error: ${err.message}`);
      throw err;
    }
  }
};
