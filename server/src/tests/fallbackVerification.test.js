/**
 * Verification script for FMP -> Finnhub -> Mock fallback chain.
 * Run: node src/tests/fallbackVerification.test.js
 */
import { config } from '../config/index.js';
import {
  getCompanyProfile,
  getCurrentQuote,
  resolveTicker
} from '../adapters/financialDataProvider.js';
import { logger } from '../utils/logger.js';

const VERIFY_TICKERS = ['AAPL', 'MSFT', 'TSLA', 'NVDA', 'AMZN', 'META'];

async function verifyTicker(ticker) {
  logger.info(`\n========== Verifying ${ticker} ==========`);
  const profile = await getCompanyProfile(ticker);
  const quote = await getCurrentQuote(ticker);
  logger.info(`Profile: ${profile.name} | Sector: ${profile.sector}`);
  logger.info(`Quote: $${quote.price} (${quote.changePercent}%)`);
  return { profile, quote };
}

async function verifyFallbackToFinnhub() {
  logger.info('\n========== TEST: FMP FAILED -> FINNHUB ==========');
  const originalFmpKey = config.fmp.apiKey;
  config.fmp.apiKey = 'invalid-key-for-fallback-test';

  try {
    // Use INTC (not cached in prior verification) to force live fallback
    const profile = await getCompanyProfile('INTC');
    logger.info(`Finnhub fallback profile received: ${profile.name}`);
    return profile;
  } finally {
    config.fmp.apiKey = originalFmpKey;
  }
}

async function verifyFallbackToMock() {
  logger.info('\n========== TEST: FMP + FINNHUB FAILED -> MOCK ==========');
  const originalFmpKey = config.fmp.apiKey;
  const originalFinnhubKey = config.finnhub.apiKey;
  config.fmp.apiKey = 'invalid-key-for-fallback-test';
  config.finnhub.apiKey = 'invalid-key-for-fallback-test';

  try {
    // Use AMD (not cached) to force mock fallback path
    const profile = await getCompanyProfile('AMD');
    logger.info(`Mock fallback profile received: ${profile.name} @ ${profile.sector}`);
    return profile;
  } finally {
    config.fmp.apiKey = originalFmpKey;
    config.finnhub.apiKey = originalFinnhubKey;
  }
}

async function main() {
  logger.info('=== FINANCIAL DATA FALLBACK VERIFICATION ===');

  for (const ticker of VERIFY_TICKERS) {
    await verifyTicker(ticker);
  }

  const resolved = await resolveTicker('Apple');
  logger.info(`\nResolved "Apple" -> ${resolved}`);

  await verifyFallbackToFinnhub();
  await verifyFallbackToMock();

  logger.info('\n=== VERIFICATION COMPLETE ===');
}

main().catch(err => {
  logger.error('Verification failed:', err);
  process.exit(1);
});
