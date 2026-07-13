import fetch from 'node-fetch';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

/**
 * Determines if an error is a Finnhub rate limit, network failure, or auth error.
 */
export const isFinnhubError = (err) => {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return msg.includes('api key') || msg.includes('401') || msg.includes('403') ||
    msg.includes('429') || msg.includes('too many') ||
    msg.includes('fetch') || msg.includes('network') || msg.includes('timeout') ||
    msg.includes('enotfound') || msg.includes('etimedout') || msg.includes('econnrefused') ||
    msg.includes('502') || msg.includes('503') || msg.includes('504') ||
    msg.includes('empty') || msg.includes('not configured');
};

/**
 * Helper to fetch data from Finnhub API.
 */
const fetchFinnhub = async (path, params = {}) => {
  const apiKey = config.finnhub?.apiKey;
  if (!apiKey) {
    throw new Error('FINNHUB_API_KEY is not configured.');
  }

  const queryParams = new URLSearchParams({ ...params, token: apiKey });
  const url = `${FINNHUB_BASE_URL}${path}?${queryParams.toString()}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Finnhub API Request failed with status ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  if (data && (data.error || data.message)) {
    throw new Error(`Finnhub API Error: ${data.error || data.message}`);
  }

  return data;
};

/**
 * Searches for a company on Finnhub by its name/keyword.
 */
export const searchCompany = async (companyName) => {
  if (!companyName || typeof companyName !== 'string' || companyName.trim() === '') {
    return [];
  }

  logger.info(`Searching company by name using Finnhub: "${companyName}"...`);
  const data = await fetchFinnhub('/search', { q: companyName });
  const results = Array.isArray(data.result) ? data.result : [];
  const mapped = results.map(item => ({
    symbol: item.symbol || item.displaySymbol || '',
    name: item.description || '',
    exchange: item.type || 'US',
    type: 'EQUITY'
  }));

  mapped.sort((a, b) => {
    const aHasDot = a.symbol.includes('.');
    const bHasDot = b.symbol.includes('.');
    if (aHasDot && !bHasDot) return 1;
    if (!aHasDot && bHasDot) return -1;
    return 0;
  });

  return mapped;
};

/**
 * Resolves a company name to its primary stock ticker symbol.
 */
export const resolveTicker = async (companyName) => {
  const results = await searchCompany(companyName);
  const equity = results.find(r => r.type === 'EQUITY') || results[0];
  const ticker = equity ? equity.symbol : null;
  logger.info(`Resolved ticker for "${companyName}" via Finnhub to: ${ticker}`);
  return ticker;
};

/**
 * Fetches the company profile/description.
 */
export const getCompanyProfile = async (ticker) => {
  logger.info(`Fetching company profile using Finnhub for: ${ticker}...`);
  const profile = await fetchFinnhub('/stock/profile2', { symbol: ticker });
  if (!profile || !profile.ticker) {
    throw new Error('Profile empty in Finnhub response');
  }
  return {
    ticker,
    name: profile.name || ticker,
    sector: profile.finnhubIndustry || '',
    industry: profile.finnhubIndustry || '',
    summary: profile.description || `${profile.name || ticker} company profile from Finnhub.`,
    employees: profile.employeeTotal ? Number(profile.employeeTotal) : null,
    website: profile.weburl || ''
  };
};

/**
 * Fetches the current stock price and change details.
 */
export const getCurrentQuote = async (ticker) => {
  logger.info(`Fetching current quote using Finnhub for: ${ticker}...`);
  const quote = await fetchFinnhub('/quote', { symbol: ticker });
  if (!quote || quote.c === 0 || quote.c === null || quote.c === undefined) {
    throw new Error('Empty response from Finnhub quote endpoint');
  }

  let marketCap = null;
  let peRatio = null;
  try {
    const metrics = await fetchFinnhub('/stock/metric', { symbol: ticker, metric: 'all' });
    const m = metrics.metric || {};
    marketCap = m.marketCapitalization ? m.marketCapitalization * 1000000 : null;
    peRatio = m.peNormalizedTTM !== undefined ? m.peNormalizedTTM : null;
  } catch {
    // Metrics are optional enrichment for quote
  }

  return {
    ticker,
    price: quote.c !== undefined ? quote.c : null,
    change: quote.d !== undefined ? quote.d : null,
    changePercent: quote.dp !== undefined ? quote.dp : null,
    volume: null,
    marketCap,
    peRatio
  };
};

/**
 * Fetches historical price data.
 */
export const getHistoricalData = async (ticker, period = '1mo', interval = '1d') => {
  logger.info(`Fetching historical prices using Finnhub for: ${ticker} (range: ${period}, interval: ${interval})...`);
  const to = Math.floor(Date.now() / 1000);
  let from = to;
  const periodLower = period.toLowerCase();
  const day = 24 * 60 * 60;

  if (periodLower === '5d') from = to - 5 * day;
  else if (periodLower === '1mo') from = to - 30 * day;
  else if (periodLower === '3mo') from = to - 90 * day;
  else if (periodLower === '6mo') from = to - 180 * day;
  else if (periodLower === '1y') from = to - 365 * day;
  else if (periodLower === '5y') from = to - 5 * 365 * day;
  else from = to - 30 * day;

  const data = await fetchFinnhub('/stock/candle', {
    symbol: ticker,
    resolution: 'D',
    from,
    to
  });

  if (data.s !== 'ok' || !Array.isArray(data.c) || data.c.length === 0) {
    throw new Error(`Finnhub candle data status: ${data.s}`);
  }

  return data.c.map((closePrice, index) => ({
    date: new Date(data.t[index] * 1000).toISOString().split('T')[0],
    open: data.o[index] !== undefined ? data.o[index] : null,
    high: data.h[index] !== undefined ? data.h[index] : null,
    low: data.l[index] !== undefined ? data.l[index] : null,
    close: closePrice !== undefined ? closePrice : null,
    volume: data.v[index] !== undefined ? data.v[index] : null
  }));
};

/**
 * Fetches key financial statistics/valuation details.
 */
export const getFinancialStatistics = async (ticker) => {
  logger.info(`Fetching financial statistics using Finnhub for: ${ticker}...`);
  const data = await fetchFinnhub('/stock/metric', { symbol: ticker, metric: 'all' });
  const metrics = data.metric || {};
  if (Object.keys(metrics).length === 0) {
    throw new Error('Empty Finnhub metrics response');
  }
  return {
    ticker,
    enterpriseValue: metrics.enterpriseValue !== undefined ? metrics.enterpriseValue : (metrics.ev !== undefined ? metrics.ev : null),
    forwardPE: metrics.peNormalizedTTM !== undefined ? metrics.peNormalizedTTM : null,
    pegRatio: metrics.pegTTM !== undefined ? metrics.pegTTM : null,
    priceToBook: metrics.pbAnnual !== undefined ? metrics.pbAnnual : (metrics.priceToBookValuShare !== undefined ? metrics.priceToBookValuShare : null),
    beta: metrics.beta !== undefined ? metrics.beta : null
  };
};
