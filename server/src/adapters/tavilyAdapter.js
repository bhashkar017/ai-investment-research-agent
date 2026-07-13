import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { trustedSourceWeights, seoDomainPenalties } from '../config/tavilyWeights.js';
import { tavilySettings } from '../config/tavilyConfig.js';
import {
  mockCompanyNews,
  mockMarketNews,
  mockRiskFactors,
  mockCompetitorNews
} from './tavilyMockData.js';

// Cache store
const cacheStore = new Map();

// Active concurrent requests (request coalescing / single flight)
const activeRequests = new Map();

/**
 * Prunes expired entries from the in-memory cache to prevent memory leaks.
 * This is executed inline during write operations.
 */
export const pruneExpiredCache = () => {
  const now = Date.now();
  for (const [key, value] of cacheStore.entries()) {
    if (now >= value.expiresAt) {
      cacheStore.delete(key);
    }
  }
};

/* ==========================================
   1. QUERY BUILDER HELPERS
   ========================================== */

/**
 * Builds a search query tailored for company general news.
 * @param {string} companyName - The name of the target company.
 * @returns {string} - Combined query string.
 */
export const buildCompanyNewsQuery = (companyName) => {
  return `"${companyName}" company news corporate updates financial performance`;
};

/**
 * Builds a search query tailored for company risk factor assessments.
 * @param {string} companyName - The name of the target company.
 * @returns {string} - Combined query string.
 */
export const buildRiskQuery = (companyName) => {
  return `"${companyName}" stock risk factors regulatory concerns litigation threats`;
};

/**
 * Builds a search query tailored for company competitor market share and rivalries.
 * @param {string} companyName - The name of the target company.
 * @returns {string} - Combined query string.
 */
export const buildCompetitorQuery = (companyName) => {
  return `"${companyName}" key business competitors market share rivalry products`;
};

/**
 * Builds a search query tailored for broad financial market summaries.
 * @returns {string} - Combined query string.
 */
export const buildMarketQuery = () => {
  return 'financial market news stock market today Nasdaq S&P 500 Dow Jones';
};

/**
 * Selects query-specific mock datasets for testing or credentials fallback.
 * @param {string} query - Query string to match against.
 * @returns {Array<Object>} - Matching mock data array.
 */
export const getMockDataByQuery = (query = '') => {
  const term = query.toLowerCase();
  if (term.includes('competitor') || term.includes('competition')) {
    if (term.includes('apple') || term.includes('aapl')) return mockCompetitorNews.AAPL;
    if (term.includes('microsoft') || term.includes('msft')) return mockCompetitorNews.MSFT;
  }
  if (term.includes('risk') || term.includes('regulatory') || term.includes('threat')) {
    if (term.includes('apple') || term.includes('aapl')) return mockRiskFactors.AAPL;
    if (term.includes('microsoft') || term.includes('msft')) return mockRiskFactors.MSFT;
  }
  if (term.includes('apple') || term.includes('aapl')) return mockCompanyNews.AAPL;
  if (term.includes('microsoft') || term.includes('msft')) return mockCompanyNews.MSFT;
  return mockMarketNews;
};

/* ==========================================
   2. SCORING & QUALITY FILTERING HELPERS
   ========================================== */

/**
 * Assigns a domain authority score based on configurable source weights.
 * @param {string} domain - Domain name to score.
 * @returns {number} - Authority score between 0.0 and 1.0.
 */
export const calculateSourceAuthority = (domain = '') => {
  const cleanDomain = domain.toLowerCase().trim();
  
  for (const [trustedDomain, weight] of Object.entries(trustedSourceWeights)) {
    if (cleanDomain.includes(trustedDomain)) {
      return weight;
    }
  }

  for (const [seoDomain, penalty] of Object.entries(seoDomainPenalties)) {
    if (cleanDomain.includes(seoDomain)) {
      return penalty;
    }
  }

  return 0.6;
};

/**
 * Assigns a freshness score relative to the current timestamp.
 * @param {string} dateStr - Published date string.
 * @returns {number} - Freshness score between 0.0 and 1.0.
 */
export const calculateFreshness = (dateStr) => {
  try {
    const published = new Date(dateStr);
    if (isNaN(published.getTime())) return 0.5;
    
    const diffTime = Math.abs(new Date() - published);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 1) return 1.0;
    if (diffDays <= 7) return 0.8;
    if (diffDays <= 30) return 0.5;
    return 0.2;
  } catch {
    return 0.5;
  }
};

/**
 * Assigns a relevance score based on query word occurrences.
 * @param {string} title - Article title.
 * @param {string} content - Article content body.
 * @param {string} query - Target query string.
 * @returns {number} - Relevance score between 0.0 and 1.0.
 */
export const calculateRelevance = (title = '', content = '', query = '') => {
  const queryWords = query.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length > 2);
  if (queryWords.length === 0) return 0.5;

  const cleanTitle = title.toLowerCase();
  const cleanContent = content.toLowerCase();

  let matches = 0;
  for (const word of queryWords) {
    if (cleanTitle.includes(word)) matches += 2;
    if (cleanContent.includes(word)) matches += 1;
  }

  const maxPossibleScore = queryWords.length * 3;
  return Math.min(1.0, matches / maxPossibleScore || 0.5);
};

/**
 * Classifies the confidence level corresponding to an overall quality score.
 * @param {number} overallScore - Consolidated quality score.
 * @returns {string} - Confidence tier (LOW, MEDIUM, HIGH).
 */
export const getConfidenceLevel = (overallScore) => {
  if (overallScore >= 0.8) return 'HIGH';
  if (overallScore >= 0.5) return 'MEDIUM';
  return 'LOW';
};

/**
 * Scores and attaches quality metadata metrics to an article.
 * @param {Object} article - The normalized article.
 * @param {string} query - Target query string.
 * @returns {Object} - Article with score metadata properties.
 */
export const scoreArticle = (article, query) => {
  const sourceAuthority = calculateSourceAuthority(article.source);
  const freshness = calculateFreshness(article.publishedDate);
  const relevance = calculateRelevance(article.title, article.content, query);
  const overallScore = parseFloat((0.4 * sourceAuthority + 0.3 * freshness + 0.3 * relevance).toFixed(2));
  const confidenceLevel = getConfidenceLevel(overallScore);

  return {
    ...article,
    metadata: {
      sourceAuthority,
      freshness,
      relevance,
      overallScore,
      confidenceLevel
    }
  };
};

/* ==========================================
   3. DEDUPLICATION HELPERS
   ========================================== */

/**
 * Deduplicates raw article responses.
 * @param {Array<Object>} rawArticles - Input raw article list.
 * @returns {Object} - Unique articles and duplicates removed count.
 */
export const deduplicateArticles = (rawArticles) => {
  const seenUrls = new Set();
  const seenTitles = new Set();
  const seenContentPrefixes = new Set();
  const uniqueArticles = [];

  let duplicatesRemoved = 0;

  for (const item of rawArticles) {
    const urlKey = (item.url || '').trim().toLowerCase().replace(/\/$/, '');
    if (!urlKey) {
      duplicatesRemoved++;
      continue;
    }
    if (seenUrls.has(urlKey)) {
      duplicatesRemoved++;
      continue;
    }

    const titleKey = (item.title || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();
    if (titleKey && seenTitles.has(titleKey)) {
      duplicatesRemoved++;
      continue;
    }

    const contentPrefix = (item.content || item.snippet || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 50);
    if (contentPrefix && seenContentPrefixes.has(contentPrefix)) {
      duplicatesRemoved++;
      continue;
    }

    seenUrls.add(urlKey);
    if (titleKey) seenTitles.add(titleKey);
    if (contentPrefix) seenContentPrefixes.add(contentPrefix);

    uniqueArticles.push(item);
  }

  return { uniqueArticles, duplicatesRemoved };
};

/* ==========================================
   4. NORMALIZATION HELPERS
   ========================================== */

/**
 * Standardizes raw article properties.
 * @param {Object} item - Raw article input.
 * @returns {Object} - Normalized article.
 */
export const normalizeArticle = (item) => {
  let parsedSource = 'Web';
  try {
    if (item.source) {
      parsedSource = item.source;
    } else {
      const urlObj = new URL(item.url);
      parsedSource = urlObj.hostname.replace('www.', '');
    }
  } catch {
    // Return standard fallback
  }

  return {
    title: item.title || '',
    url: item.url || '',
    content: item.content || item.snippet || '',
    publishedDate: item.publishedDate || new Date().toISOString().split('T')[0],
    source: parsedSource
  };
};

/* ==========================================
   5. API REQUEST WITH TIMEOUT & RETRY
   ========================================== */

/**
 * Wrapper enabling AbortController timeout bounds on fetch queries.
 * @param {string} url - Request target URL.
 * @param {Object} options - Request options.
 * @param {number} timeoutMs - Timeout threshold in milliseconds.
 * @returns {Promise<Response>} - Resolving response.
 */
export const fetchWithTimeout = async (url, options, timeoutMs = 15000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
};

/**
 * Handles communication with Tavily API supporting exponential retry backoffs.
 * @param {Object} body - Post request body.
 * @param {number} retriesLeft - Retries threshold remaining.
 * @param {number} delay - Base exponential backoff wait in milliseconds.
 * @returns {Promise<Object>} - Decoded JSON response.
 */
export const executeTavilyRequest = async (body, retriesLeft = 1, delay = 1000) => {
  try {
    const response = await fetchWithTimeout('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    }, tavilySettings.timeout);

    if (!response.ok) {
      throw new Error(`Tavily API responded with status ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (err) {
    if (retriesLeft > 0) {
      logger.warn(`Tavily Request failed: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return executeTavilyRequest(body, retriesLeft - 1, delay * 2);
    }
    throw err;
  }
};

/* ==========================================
   6. CORE ADAPTER PROCESSOR
   ========================================== */

/**
 * Handles core query assembly, request deduplication, cache validation, API querying,
 * article grading, sorting, and metrics recording.
 * @param {string} query - Target search query.
 * @param {number} limit - Max articles to return.
 * @param {Object} options - Option parameters (searchDepth, timeRange, cacheTTL).
 * @returns {Promise<Object>} - Normalized response object.
 */
export const processSearchRequest = async (query, limit, options = {}) => {
  const startTime = Date.now();
  const apiKey = config.tavily.apiKey;
  const searchDepth = options.searchDepth || tavilySettings.defaultSearchDepth;
  const timeRange = options.timeRange || null;

  // Generate cache key
  const cacheKey = `${query}_${searchDepth}_${timeRange || 'all'}_${limit}`;

  // 1. Check cache first
  const cachedEntry = cacheStore.get(cacheKey);
  if (cachedEntry && Date.now() < cachedEntry.expiresAt) {
    logger.info(`Cache hit for key: ${cacheKey}`);
    const timeElapsed = Date.now() - startTime;
    
    const cachedResponse = JSON.parse(JSON.stringify(cachedEntry.response));
    cachedResponse.metadata.metrics.totalExecutionTime = timeElapsed;
    cachedResponse.metadata.executionTime = timeElapsed;
    return cachedResponse;
  }

  // 2. Request Coalescing (Single Flight)
  if (activeRequests.has(cacheKey)) {
    logger.info(`Coalescing active request for key: ${cacheKey}`);
    return activeRequests.get(cacheKey);
  }

  // Define actual request execution promise
  const executeQueryPromise = (async () => {
    let apiLatency = 0;
    let normalizationTime = 0;
    let scoringTime = 0;
    let deduplicationTime = 0;
    
    const trackTime = (sinceTime) => Date.now() - sinceTime;

    const makeResponse = (success, source, data, duplicatesCount, rawCount, err = null) => {
      const totalExecutionTime = trackTime(startTime);
      const resObj = {
        success,
        source,
        data,
        metadata: {
          totalFetched: rawCount,
          totalReturned: data.length,
          duplicatesRemoved: duplicatesCount,
          executionTime: totalExecutionTime,
          metrics: {
            apiLatency,
            normalizationTime,
            scoringTime,
            deduplicationTime,
            totalExecutionTime
          }
        },
        error: err
      };

      // Only cache successful live or mock responses
      if (success && !err) {
        // Inline Pruning of expired entries to prevent memory leaks
        pruneExpiredCache();

        cacheStore.set(cacheKey, {
          response: resObj,
          expiresAt: Date.now() + (options.cacheTTL || tavilySettings.cacheTTL)
        });
      }

      logger.info(`Tavily Request Processed. Source: ${source}, Total Fetched: ${rawCount}, Returned: ${data.length}, Duplicates Removed: ${duplicatesCount}, Total Time: ${totalExecutionTime}ms`);
      return resObj;
    };

    if (!query || typeof query !== 'string' || query.trim() === '') {
      return makeResponse(false, 'tavily', [], 0, 0, 'Query is empty or invalid');
    }

    if (!apiKey) {
      logger.warn('Tavily API key is missing. Using mock data fallback...');
      
      const normStart = Date.now();
      const rawMock = getMockDataByQuery(query);
      const normalizedMock = rawMock.map(normalizeArticle);
      normalizationTime = trackTime(normStart);

      const dedupStart = Date.now();
      const { uniqueArticles, duplicatesRemoved } = deduplicateArticles(normalizedMock);
      deduplicationTime = trackTime(dedupStart);

      const scoreStart = Date.now();
      const scored = uniqueArticles
        .map(art => scoreArticle(art, query))
        .sort((a, b) => b.metadata.overallScore - a.metadata.overallScore)
        .slice(0, limit);
      scoringTime = trackTime(scoreStart);

      return makeResponse(true, 'mock', scored, duplicatesRemoved, rawMock.length);
    }

    try {
      const requestBody = {
        api_key: apiKey,
        query: query,
        search_depth: searchDepth,
        include_images: false,
        include_answer: false,
        max_results: Math.min(20, limit * 2)
      };

      if (timeRange) {
        if (timeRange === '24h') requestBody.days = 1;
        else if (timeRange === '7d') requestBody.days = 7;
        else if (timeRange === '30d') requestBody.days = 30;
      }

      const apiStart = Date.now();
      const resData = await executeTavilyRequest(requestBody, tavilySettings.retryCount, 1000);
      apiLatency = trackTime(apiStart);

      const normStart = Date.now();
      const rawResults = resData.results || [];
      const normalizedResults = rawResults.map(normalizeArticle);
      normalizationTime = trackTime(normStart);

      const dedupStart = Date.now();
      const { uniqueArticles, duplicatesRemoved } = deduplicateArticles(normalizedResults);
      deduplicationTime = trackTime(dedupStart);

      const scoreStart = Date.now();
      const scored = uniqueArticles
        .map(art => scoreArticle(art, query))
        .sort((a, b) => b.metadata.overallScore - a.metadata.overallScore)
        .slice(0, limit);
      scoringTime = trackTime(scoreStart);

      return makeResponse(true, 'tavily', scored, duplicatesRemoved, rawResults.length);
    } catch (err) {
      logger.error(`Tavily Request Exception: ${err.message}. Falling back to mock data...`);
      
      const normStart = Date.now();
      const rawMock = getMockDataByQuery(query);
      const normalizedMock = rawMock.map(normalizeArticle);
      normalizationTime = trackTime(normStart);

      const dedupStart = Date.now();
      const { uniqueArticles, duplicatesRemoved } = deduplicateArticles(normalizedMock);
      deduplicationTime = trackTime(dedupStart);

      const scoreStart = Date.now();
      const scored = uniqueArticles
        .map(art => scoreArticle(art, query))
        .sort((a, b) => b.metadata.overallScore - a.metadata.overallScore)
        .slice(0, limit);
      scoringTime = trackTime(scoreStart);

      return makeResponse(true, 'mock', scored, duplicatesRemoved, rawMock.length);
    }
  })();

  // Store active promise to coalesce identical calls
  activeRequests.set(cacheKey, executeQueryPromise);

  try {
    return await executeQueryPromise;
  } finally {
    // Clear out coalesced active request tracking upon completion
    activeRequests.delete(cacheKey);
  }
};

/* ==========================================
   7. PUBLIC ADAPTER METHODS (THIN WRAPPERS)
   ========================================== */

/**
 * Searches general news databases using Tavily.
 * @param {string} query - The news search keywords.
 * @param {number} [limit=5] - Maximum returned article count.
 * @param {Object} [options={}] - Configurable search depths, recency filters, and custom cache bounds.
 * @returns {Promise<Object>} - Standard normalized envelope containing success status, source type, metrics, and scored articles.
 */
export const searchNews = async (query, limit = tavilySettings.defaultLimit, options = {}) => {
  return processSearchRequest(query, limit, { searchDepth: 'basic', ...options });
};

/**
 * Queries news and general corporate announcements for a specific company name.
 * @param {string} companyName - The target company name.
 * @param {number} [limit=5] - Maximum returned article count.
 * @param {Object} [options={}] - Options overrides.
 * @returns {Promise<Object>} - Standard normalized envelope containing success status, source type, metrics, and scored articles.
 */
export const searchCompanyNews = async (companyName, limit = tavilySettings.defaultLimit, options = {}) => {
  const query = buildCompanyNewsQuery(companyName);
  return processSearchRequest(query, limit, { searchDepth: 'basic', ...options });
};

/**
 * Queries broad financial indices headlines, commodities fluctuations, and macro news.
 * @param {number} [limit=5] - Maximum returned article count.
 * @param {Object} [options={}] - Options overrides.
 * @returns {Promise<Object>} - Standard normalized envelope containing success status, source type, metrics, and scored articles.
 */
export const searchMarketNews = async (limit = tavilySettings.defaultLimit, options = {}) => {
  const query = buildMarketQuery();
  return processSearchRequest(query, limit, { searchDepth: 'basic', ...options });
};

/**
 * Queries litigation disputes, antitrust investigations, or vulnerabilities for a company.
 * @param {string} companyName - The target company name.
 * @param {number} [limit=5] - Maximum returned article count.
 * @param {Object} [options={}] - Options overrides.
 * @returns {Promise<Object>} - Standard normalized envelope containing success status, source type, metrics, and scored articles.
 */
export const searchRiskFactors = async (companyName, limit = tavilySettings.defaultLimit, options = {}) => {
  const query = buildRiskQuery(companyName);
  return processSearchRequest(query, limit, { searchDepth: 'advanced', ...options });
};

/**
 * Queries market share battles, pricing changes, or competitive products for a company.
 * @param {string} companyName - The target company name.
 * @param {number} [limit=5] - Maximum returned article count.
 * @param {Object} [options={}] - Options overrides.
 * @returns {Promise<Object>} - Standard normalized envelope containing success status, source type, metrics, and scored articles.
 */
export const searchCompetitorNews = async (companyName, limit = tavilySettings.defaultLimit, options = {}) => {
  const query = buildCompetitorQuery(companyName);
  return processSearchRequest(query, limit, { searchDepth: 'advanced', ...options });
};
