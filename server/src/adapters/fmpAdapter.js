import fetch from 'node-fetch';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const FMP_BASE_URL = 'https://financialmodelingprep.com/stable';

/**
 * Helper to fetch data from FMP API.
 * Handles API errors and JSON parsing.
 */
const fetchFmp = async (path, params = {}) => {
  const apiKey = config.fmp.apiKey;
  if (!apiKey) {
    throw new Error('FMP_API_KEY is not configured. Invalid API KEY.');
  }

  const queryParams = new URLSearchParams({ ...params, apikey: apiKey });
  const url = `${FMP_BASE_URL}${path}?${queryParams.toString()}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`FMP API Request failed with status ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  if (data && data['Error Message']) {
    throw new Error(`FMP API Error: ${data['Error Message']}`);
  }

  return data;
};

/**
 * Determines if an error is a genuine FMP rate limit, network failure, or auth error.
 */
export const isFmpError = (err) => {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();

  if (msg.includes('invalid api key') || msg.includes('api key') || msg.includes('forbidden') ||
      msg.includes('401') || msg.includes('403') ||
      msg.includes('429') || msg.includes('too many requests') ||
      msg.includes('fetch') || msg.includes('network') || msg.includes('timeout') ||
      msg.includes('enotfound') || msg.includes('etimedout') || msg.includes('econnrefused') ||
      msg.includes('502') || msg.includes('503') || msg.includes('504')) {
    return true;
  }
  return false;
};

/**
 * Searches for a company on FMP by its name/keyword.
 */
export const searchCompany = async (companyName) => {
  if (!companyName || typeof companyName !== 'string' || companyName.trim() === '') {
    logger.warn('Search query is empty or invalid.');
    return [];
  }

  logger.info(`Searching company by name using FMP: "${companyName}"...`);
  const [symbolRes, nameRes] = await Promise.allSettled([
    fetchFmp('/search-symbol', { query: companyName }),
    fetchFmp('/search-name', { query: companyName })
  ]);

  if (symbolRes.status === 'rejected' && nameRes.status === 'rejected') {
    throw symbolRes.reason;
  }

  const symbolList = symbolRes.status === 'fulfilled' && Array.isArray(symbolRes.value) ? symbolRes.value : [];
  const nameList = nameRes.status === 'fulfilled' && Array.isArray(nameRes.value) ? nameRes.value : [];

  const merged = new Map();
  [...symbolList, ...nameList].forEach(item => {
    if (item && item.symbol) {
      merged.set(item.symbol, {
        symbol: item.symbol,
        name: item.name || '',
        exchange: item.exchange || '',
        type: 'EQUITY'
      });
    }
  });

  const results = Array.from(merged.values());

  results.sort((a, b) => {
    const aHasDot = a.symbol.includes('.');
    const bHasDot = b.symbol.includes('.');
    if (aHasDot && !bHasDot) return 1;
    if (!aHasDot && bHasDot) return -1;
    return 0;
  });

  logger.info(`Successfully retrieved ${results.length} search results from FMP API.`);
  return results;
};

/**
 * Resolves a company name to its primary stock ticker symbol.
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
 */
export const getCompanyProfile = async (ticker) => {
  logger.info(`Fetching company profile using FMP for: ${ticker}...`);
  const data = await fetchFmp('/profile', { symbol: ticker });
  const profile = Array.isArray(data) && data.length > 0 ? data[0] : null;
  if (!profile) {
    throw new Error('Profile details empty in FMP response');
  }

  return {
    ticker,
    name: profile.companyName || ticker,
    sector: profile.sector || '',
    industry: profile.industry || '',
    summary: profile.description || '',
    employees: profile.fullTimeEmployees ? Number(profile.fullTimeEmployees) : null,
    website: profile.website || ''
  };
};

/**
 * Fetches the current stock price and change details.
 */
export const getCurrentQuote = async (ticker) => {
  logger.info(`Fetching current quote using FMP for: ${ticker}...`);
  const [quoteRes, ratiosRes] = await Promise.allSettled([
    fetchFmp('/quote', { symbol: ticker }),
    fetchFmp('/ratios', { symbol: ticker, limit: 1 })
  ]);

  if (quoteRes.status === 'rejected') throw quoteRes.reason;

  const quoteList = quoteRes.value;
  const quote = Array.isArray(quoteList) && quoteList.length > 0 ? quoteList[0] : null;
  if (!quote) throw new Error('Empty response from FMP quote endpoint');

  const ratiosList = ratiosRes.status === 'fulfilled' ? ratiosRes.value : [];
  const ratio = Array.isArray(ratiosList) && ratiosList.length > 0 ? ratiosList[0] : {};

  return {
    ticker: quote.symbol || ticker,
    price: quote.price !== undefined ? quote.price : null,
    change: quote.change !== undefined ? quote.change : null,
    changePercent: quote.changePercentage !== undefined ? quote.changePercentage : null,
    volume: quote.volume !== undefined ? quote.volume : null,
    marketCap: quote.marketCap !== undefined ? quote.marketCap : null,
    peRatio: ratio.priceToEarningsRatio !== undefined ? ratio.priceToEarningsRatio : null
  };
};

/**
 * Fetches historical price data.
 */
export const getHistoricalData = async (ticker, period = '1mo', interval = '1d') => {
  logger.info(`Fetching historical prices using FMP for: ${ticker} (range: ${period}, interval: ${interval})...`);
  const data = await fetchFmp('/historical-price-eod/full', { symbol: ticker });
  const list = Array.isArray(data) ? data : [];

  let startDate = new Date();
  const periodLower = period.toLowerCase();
  if (periodLower === '1mo') startDate.setMonth(startDate.getMonth() - 1);
  else if (periodLower === '3mo') startDate.setMonth(startDate.getMonth() - 3);
  else if (periodLower === '6mo') startDate.setMonth(startDate.getMonth() - 6);
  else if (periodLower === '1y') startDate.setFullYear(startDate.getFullYear() - 1);
  else if (periodLower === '5y') startDate.setFullYear(startDate.getFullYear() - 5);
  else if (periodLower === '5d') startDate.setDate(startDate.getDate() - 5);
  else startDate.setMonth(startDate.getMonth() - 1);

  const filtered = list.filter(item => {
    if (!item.date) return false;
    return new Date(item.date) >= startDate;
  });

  filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (filtered.length === 0) {
    throw new Error('No historical data returned from FMP');
  }

  logger.info(`Successfully retrieved ${filtered.length} historical data points.`);
  return filtered.map(day => ({
    date: day.date,
    open: day.open !== undefined ? day.open : null,
    high: day.high !== undefined ? day.high : null,
    low: day.low !== undefined ? day.low : null,
    close: day.close !== undefined ? day.close : null,
    volume: day.volume !== undefined ? day.volume : null
  }));
};

/**
 * Fetches key financial statistics/valuation details.
 */
export const getFinancialStatistics = async (ticker) => {
  logger.info(`Fetching financial statistics using FMP for: ${ticker}...`);
  const [metricsData, profileData, ratiosData] = await Promise.allSettled([
    fetchFmp('/key-metrics', { symbol: ticker, limit: 1 }),
    fetchFmp('/profile', { symbol: ticker }),
    fetchFmp('/ratios', { symbol: ticker, limit: 1 })
  ]);

  if (metricsData.status === 'rejected') throw metricsData.reason;
  if (profileData.status === 'rejected') throw profileData.reason;
  if (ratiosData.status === 'rejected') throw ratiosData.reason;

  const metricsList = metricsData.value;
  const metrics = Array.isArray(metricsList) && metricsList.length > 0 ? metricsList[0] : {};

  const profileList = profileData.value;
  const profile = Array.isArray(profileList) && profileList.length > 0 ? profileList[0] : {};

  const ratiosList = ratiosData.value;
  const ratios = Array.isArray(ratiosList) && ratiosList.length > 0 ? ratiosList[0] : {};

  return {
    ticker,
    enterpriseValue: metrics.enterpriseValue !== undefined ? metrics.enterpriseValue : null,
    forwardPE: ratios.priceToEarningsRatio !== undefined ? ratios.priceToEarningsRatio : null,
    pegRatio: ratios.priceToEarningsGrowthRatio !== undefined ? ratios.priceToEarningsGrowthRatio : null,
    priceToBook: ratios.priceToBookRatio !== undefined ? ratios.priceToBookRatio : null,
    beta: profile.beta !== undefined ? profile.beta : null
  };
};

/**
 * Fetches company balance sheet statements.
 */
export const getBalanceSheet = async (ticker) => {
  logger.info(`Fetching balance sheet using FMP for: ${ticker}...`);
  const data = await fetchFmp('/balance-sheet-statement', { symbol: ticker, limit: 5 });
  const history = Array.isArray(data) ? data : [];

  if (history.length === 0) {
    throw new Error('Empty balance sheet response from FMP');
  }

  return {
    ticker,
    statements: history.map(s => ({
  date: s.date || '',

  totalAssets: s.totalAssets ?? null,
  totalLiabilities: s.totalLiabilities ?? null,
  totalEquity: s.totalStockholdersEquity ?? null,

  cash: s.cashAndCashEquivalents ?? null,
  longTermDebt: s.longTermDebt ?? null,

  totalCurrentAssets: s.totalCurrentAssets ?? null,
  totalCurrentLiabilities: s.totalCurrentLiabilities ?? null,
  totalDebt: s.totalDebt ?? s.longTermDebt ?? null,
  cashAndEquivalents: s.cashAndCashEquivalents ?? null
}))
  };
};

/**
 * Fetches company income statement statements.
 */
export const getIncomeStatement = async (ticker) => {
  logger.info(`Fetching income statement using FMP for: ${ticker}...`);
  const data = await fetchFmp('/income-statement', { symbol: ticker, limit: 5 });
  const history = Array.isArray(data) ? data : [];

  if (history.length === 0) {
    throw new Error('Empty income statement response from FMP');
  }

  return {
    ticker,
    statements: history.map(s => ({
      date: s.date || '',
      totalRevenue: s.revenue !== undefined ? s.revenue : null,
      netIncome: s.netIncome !== undefined ? s.netIncome : null,
      grossProfit: s.grossProfit !== undefined ? s.grossProfit : null,
      operatingIncome: s.operatingIncome !== undefined ? s.operatingIncome : null,
      eps: s.eps !== undefined ? s.eps : null
    }))
  };
};

/**
 * Fetches company cash flow statements.
 */
export const getCashFlow = async (ticker) => {
  logger.info(`Fetching cash flow using FMP for: ${ticker}...`);
  const data = await fetchFmp('/cash-flow-statement', { symbol: ticker, limit: 5 });
  const history = Array.isArray(data) ? data : [];

  if (history.length === 0) {
    throw new Error('Empty cash flow response from FMP');
  }

  return {
    ticker,
    statements: history.map(s => ({
      date: s.date || '',
      operatingCashFlow: s.netCashProvidedByOperatingActivities !== undefined ? s.netCashProvidedByOperatingActivities : null,
      capitalExpenditure: s.capitalExpenditure !== undefined ? s.capitalExpenditure : null,
      freeCashFlow: s.freeCashFlow !== undefined ? s.freeCashFlow : null
    }))
  };
};
