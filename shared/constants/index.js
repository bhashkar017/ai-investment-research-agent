// Shared constants for valuation boundaries, caches, and symbols

export const SUPPORTED_TICKERS = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA', 'META', 'AMD', 'INTC', 'QCOM'];

export const VALUATION_MULTIPLES = {
  PE_THRESHOLD_LOW: 15,
  PE_THRESHOLD_HIGH: 30,
  PEG_THRESHOLD: 1.5,
  DEBT_TO_EQUITY_LIMIT: 2.0,
};

export const CACHE_EXPIRATION = {
  FINANCIALS_HOURS: 12,
  NEWS_HOURS: 2,
};
