import { logger } from '../utils/logger.js';
import * as fmp from './fmpAdapter.js';
import * as finnhub from './finnhubAdapter.js';
import {
  mockProfiles,
  mockQuotes,
  mockHistorical,
  mockStatistics,
  mockBalanceSheets,
  mockIncomeStatements,
  mockCashFlows
} from './mockData.js';

console.log('[INFO]: Using financial data provider chain: FMP -> Finnhub -> Mock');

global.__INTERCEPTORS__ = global.__INTERCEPTORS__ || {};

const tickerCache = new Map();
const financialCache = new Map();
const activeRequests = new Map();
const TTL = 10 * 60 * 1000;

const isCacheable = (value) => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string' && value.trim() === '') return false;
  if (Array.isArray(value) && value.length === 0) return false;
  if (typeof value === 'object') {
    if (Object.keys(value).length === 0 && value.constructor === Object) return false;
    if (Array.isArray(value.statements) && value.statements.length === 0) return false;
  }
  return true;
};

const isValidResult = (value) => isCacheable(value);

const getTickerFromCache = (key) => {
  const entry = tickerCache.get(key);
  if (!entry) {
    logger.info('[TICKER CACHE MISS]');
    return null;
  }
  if (Date.now() >= entry.expiry) {
    tickerCache.delete(key);
    logger.info('[CACHE EXPIRED]');
    logger.info('[TICKER CACHE MISS]');
    return null;
  }
  logger.info('[TICKER CACHE HIT]');
  return entry.value;
};

const getFinancialFromCache = (key) => {
  const entry = financialCache.get(key);
  if (!entry) {
    logger.info('[CACHE MISS]');
    return null;
  }
  if (Date.now() >= entry.expiry) {
    financialCache.delete(key);
    logger.info('[CACHE EXPIRED]');
    logger.info('[CACHE MISS]');
    return null;
  }
  logger.info('[CACHE HIT]');
  return entry.value;
};

const getCachedOrFetch = async (key, fetchFn) => {
  const cachedValue = getFinancialFromCache(key);
  if (cachedValue !== null) {
    return cachedValue;
  }

  if (activeRequests.has(key)) {
    return activeRequests.get(key);
  }

  const promise = (async () => {
    const result = await fetchFn();
    if (isCacheable(result)) {
      financialCache.set(key, {
        value: result,
        expiry: Date.now() + TTL
      });
    }
    return result;
  })();

  activeRequests.set(key, promise);

  try {
    return await promise;
  } finally {
    activeRequests.delete(key);
  }
};

const getMockSearchResults = (companyName) => {
  const term = companyName.toLowerCase();
  return Object.values(mockProfiles)
    .filter(p => p.name.toLowerCase().includes(term) || p.ticker.toLowerCase().includes(term))
    .map(r => ({
      symbol: r.ticker,
      name: r.name,
      exchange: r.exchange || 'NASDAQ',
      type: 'EQUITY'
    }));
};

const getMockByTicker = (mockMap, ticker, label) => {
  const normalized = ticker.trim().toUpperCase();
  const data = mockMap[normalized];
  if (!data) {
    throw new Error(`${label} not found for ticker: ${normalized}`);
  }
  return data;
};

/**
 * Executes FMP -> Finnhub -> Mock fallback chain.
 * @param {string} operation - Human-readable operation name for logs.
 * @param {Function} fmpFn - Primary FMP call.
 * @param {Function|null} finnhubFn - Secondary Finnhub call (null to skip).
 * @param {Function} mockFn - Mock fallback call.
 */
const withProviderFallback = async (operation, fmpFn, finnhubFn, mockFn) => {
  try {
    const fmpResult = await fmpFn();
    if (isValidResult(fmpResult)) {
      logger.info(`[FMP SUCCESS] ${operation}`);
      return fmpResult;
    }
    throw new Error(`Empty FMP response for ${operation}`);
  } catch (fmpErr) {
    logger.warn(`[FMP FAILED -> FINNHUB] ${operation}: ${fmpErr.message}`);

    if (finnhubFn) {
      try {
        const finnhubResult = await finnhubFn();
        if (isValidResult(finnhubResult)) {
          logger.info(`[FINNHUB SUCCESS] ${operation}`);
          return finnhubResult;
        }
        throw new Error(`Empty Finnhub response for ${operation}`);
      } catch (finnhubErr) {
        logger.warn(`[FINNHUB FAILED -> MOCK] ${operation}: ${finnhubErr.message}`);
      }
    } else {
      logger.warn(`[FMP FAILED -> MOCK] ${operation} (Finnhub not available for this endpoint)`);
    }

    const mockResult = await mockFn();
    if (!isValidResult(mockResult)) {
      throw new Error(`Mock data unavailable for ${operation}`);
    }
    return mockResult;
  }
};

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of tickerCache.entries()) {
    if (now >= entry.expiry) tickerCache.delete(key);
  }
  for (const [key, entry] of financialCache.entries()) {
    if (now >= entry.expiry) financialCache.delete(key);
  }
}, 5 * 60 * 1000).unref();

export const searchCompany = async (companyName) => {
  if (global.__INTERCEPTORS__.searchCompany) return global.__INTERCEPTORS__.searchCompany(companyName);

  return withProviderFallback(
    `searchCompany("${companyName}")`,
    () => fmp.searchCompany(companyName),
    () => finnhub.searchCompany(companyName),
    () => getMockSearchResults(companyName)
  );
};

export const resolveTicker = async (companyName) => {
  if (global.__INTERCEPTORS__.resolveTicker) return global.__INTERCEPTORS__.resolveTicker(companyName);
  if (!companyName || typeof companyName !== 'string') return null;

  const trimmed = companyName.trim();

  if (/^[A-Z]{2,5}$/.test(trimmed)) {
    return trimmed;
  }

  const key = trimmed.toLowerCase();
  const cachedTicker = getTickerFromCache(key);
  if (cachedTicker !== null) {
    return cachedTicker;
  }

  const requestKey = `ticker:${key}`;
  if (activeRequests.has(requestKey)) {
    return activeRequests.get(requestKey);
  }

  const promise = (async () => {
    const result = await withProviderFallback(
      `resolveTicker("${companyName}")`,
      () => fmp.resolveTicker(companyName),
      () => finnhub.resolveTicker(companyName),
      async () => {
        const results = getMockSearchResults(companyName);
        const equity = results.find(r => r.type === 'EQUITY') || results[0];
        return equity ? equity.symbol : null;
      }
    );

    if (isCacheable(result)) {
      tickerCache.set(key, {
        value: result,
        expiry: Date.now() + TTL
      });
    }
    return result;
  })();

  activeRequests.set(requestKey, promise);

  try {
    return await promise;
  } finally {
    activeRequests.delete(requestKey);
  }
};

export const getCompanyProfile = async (symbol) => {
  if (global.__INTERCEPTORS__.getCompanyProfile) return global.__INTERCEPTORS__.getCompanyProfile(symbol);
  if (!symbol || typeof symbol !== 'string') return null;
  const normalizedSymbol = symbol.trim().toUpperCase();
  const key = `profile:${normalizedSymbol}`;
  return getCachedOrFetch(key, () =>
    withProviderFallback(
      `getCompanyProfile(${normalizedSymbol})`,
      () => fmp.getCompanyProfile(normalizedSymbol),
      () => finnhub.getCompanyProfile(normalizedSymbol),
      () => getMockByTicker(mockProfiles, normalizedSymbol, 'Profile')
    )
  );
};

export const getCurrentQuote = async (symbol) => {
  if (global.__INTERCEPTORS__.getCurrentQuote) return global.__INTERCEPTORS__.getCurrentQuote(symbol);
  if (!symbol || typeof symbol !== 'string') return null;
  const normalizedSymbol = symbol.trim().toUpperCase();
  const key = `quote:${normalizedSymbol}`;
  return getCachedOrFetch(key, () =>
    withProviderFallback(
      `getCurrentQuote(${normalizedSymbol})`,
      () => fmp.getCurrentQuote(normalizedSymbol),
      () => finnhub.getCurrentQuote(normalizedSymbol),
      () => getMockByTicker(mockQuotes, normalizedSymbol, 'Quote')
    )
  );
};

export const getHistoricalData = async (symbol, range, interval) => {
  if (global.__INTERCEPTORS__.getHistoricalData) return global.__INTERCEPTORS__.getHistoricalData(symbol, range, interval);
  if (!symbol || typeof symbol !== 'string') return null;
  const normalizedSymbol = symbol.trim().toUpperCase();
  const key = `historical:${normalizedSymbol}:${range || ''}:${interval || ''}`;
  return getCachedOrFetch(key, () =>
    withProviderFallback(
      `getHistoricalData(${normalizedSymbol})`,
      () => fmp.getHistoricalData(normalizedSymbol, range, interval),
      () => finnhub.getHistoricalData(normalizedSymbol, range, interval),
      () => getMockByTicker(mockHistorical, normalizedSymbol, 'Historical data')
    )
  );
};

export const getFinancialStatistics = async (symbol) => {
  if (global.__INTERCEPTORS__.getFinancialStatistics) return global.__INTERCEPTORS__.getFinancialStatistics(symbol);
  if (!symbol || typeof symbol !== 'string') return null;
  const normalizedSymbol = symbol.trim().toUpperCase();
  const key = `statistics:${normalizedSymbol}`;
  return getCachedOrFetch(key, () =>
    withProviderFallback(
      `getFinancialStatistics(${normalizedSymbol})`,
      () => fmp.getFinancialStatistics(normalizedSymbol),
      () => finnhub.getFinancialStatistics(normalizedSymbol),
      () => getMockByTicker(mockStatistics, normalizedSymbol, 'Financial statistics')
    )
  );
};

export const getBalanceSheet = async (symbol) => {
  if (global.__INTERCEPTORS__.getBalanceSheet) return global.__INTERCEPTORS__.getBalanceSheet(symbol);
  if (!symbol || typeof symbol !== 'string') return null;
  const normalizedSymbol = symbol.trim().toUpperCase();
  const key = `balanceSheet:${normalizedSymbol}`;
  return getCachedOrFetch(key, () =>
    withProviderFallback(
      `getBalanceSheet(${normalizedSymbol})`,
      () => fmp.getBalanceSheet(normalizedSymbol),
      null,
      () => getMockByTicker(mockBalanceSheets, normalizedSymbol, 'Balance sheet')
    )
  );
};

export const getIncomeStatement = async (symbol) => {
  if (global.__INTERCEPTORS__.getIncomeStatement) return global.__INTERCEPTORS__.getIncomeStatement(symbol);
  if (!symbol || typeof symbol !== 'string') return null;
  const normalizedSymbol = symbol.trim().toUpperCase();
  const key = `incomeStatement:${normalizedSymbol}`;
  return getCachedOrFetch(key, () =>
    withProviderFallback(
      `getIncomeStatement(${normalizedSymbol})`,
      () => fmp.getIncomeStatement(normalizedSymbol),
      null,
      () => getMockByTicker(mockIncomeStatements, normalizedSymbol, 'Income statement')
    )
  );
};

export const getCashFlow = async (symbol) => {
  if (global.__INTERCEPTORS__.getCashFlow) return global.__INTERCEPTORS__.getCashFlow(symbol);
  if (!symbol || typeof symbol !== 'string') return null;
  const normalizedSymbol = symbol.trim().toUpperCase();
  const key = `cashFlow:${normalizedSymbol}`;
  return getCachedOrFetch(key, () =>
    withProviderFallback(
      `getCashFlow(${normalizedSymbol})`,
      () => fmp.getCashFlow(normalizedSymbol),
      null,
      () => getMockByTicker(mockCashFlows, normalizedSymbol, 'Cash flow')
    )
  );
};
