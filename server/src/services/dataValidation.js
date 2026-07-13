/**
 * dataValidation.js
 * Validates raw financial data, calculates safe ratios, and flags anomalies.
 */

const safeDivide = (numerator, denominator) => {
  if (denominator === 0 || denominator === null || denominator === undefined || isNaN(denominator)) {
    return null;
  }
  if (numerator === null || numerator === undefined || isNaN(numerator)) {
    return null;
  }
  return numerator / denominator;
};

export const validateFinancialData = (rawData) => {
  const anomalies = [];
  let isValid = true;
  let missingCount = 0;

  // Helper to extract and sanitize
  const getVal = (key) => {
    const val = rawData[key];
    if (val === null || val === undefined || isNaN(val)) {
      missingCount++;
      return null;
    }
    return Number(val);
  };

  const metrics = {
    revenue: getVal('revenue'),
    grossProfit: getVal('grossProfit'),
    operatingIncome: getVal('operatingIncome'),
    netIncome: getVal('netIncome'),
    ebitda: getVal('ebitda'),
    
    totalAssets: getVal('totalAssets'),
    totalLiabilities: getVal('totalLiabilities'),
    totalDebt: getVal('totalDebt'),
    totalEquity: getVal('totalEquity'),
    cashAndEquivalents: getVal('cashAndEquivalents'),
    currentAssets: getVal('currentAssets'),
    currentLiabilities: getVal('currentLiabilities'),

    operatingCashFlow: getVal('operatingCashFlow'),
    capitalExpenditure: getVal('capitalExpenditure'),
    freeCashFlow: getVal('freeCashFlow'),

    marketCap: getVal('marketCap'),
    currentPrice: getVal('currentPrice'),
    beta: getVal('beta'),
    
    revenueCagr3Y: getVal('revenueCagr3Y'),
    epsCagr3Y: getVal('epsCagr3Y')
  };

  // 1. Inconsistent Statements
  if (metrics.currentAssets !== null && metrics.totalAssets !== null && metrics.currentAssets > metrics.totalAssets) {
    anomalies.push('INCONSISTENT_STATEMENTS: Current Assets > Total Assets');
    isValid = false;
  }
  if (metrics.grossProfit !== null && metrics.revenue !== null && metrics.grossProfit > metrics.revenue) {
    if (metrics.revenue > 0) { // Some pre-revenue companies might have weird gross profit accounting, but usually invalid
      anomalies.push('INCONSISTENT_STATEMENTS: Gross Profit > Revenue');
      isValid = false;
    }
  }

  // 2. Negative Equity
  if (metrics.totalEquity !== null && metrics.totalEquity < 0) {
    if (metrics.freeCashFlow !== null && metrics.freeCashFlow > 0) {
      anomalies.push('NEGATIVE_EQUITY: Distorted by buybacks (Positive FCF)');
    } else {
      anomalies.push('NEGATIVE_EQUITY: Distressed (Negative/Missing FCF)');
    }
  }

  // 3. Calculate safe ratios (avoiding zero denominators)
  metrics.currentRatio = safeDivide(metrics.currentAssets, metrics.currentLiabilities);
  metrics.debtToEquity = safeDivide(metrics.totalDebt, metrics.totalEquity);
  
  // Gross margin
  metrics.grossMargin = safeDivide(metrics.grossProfit, metrics.revenue);
  if (metrics.grossMargin !== null) metrics.grossMargin *= 100;

  // FCF Margin
  metrics.fcfMargin = safeDivide(metrics.freeCashFlow, metrics.revenue);
  if (metrics.fcfMargin !== null) metrics.fcfMargin *= 100;

  // OCF to Current Liabilities
  metrics.ocfToCurrentLiabilities = safeDivide(metrics.operatingCashFlow, metrics.currentLiabilities);

  // Valuation
  // If net income < 0, P/E is effectively negative (treated as null or negative in scoring)
  metrics.priceToEarnings = safeDivide(metrics.marketCap, metrics.netIncome);
  metrics.priceToBook = safeDivide(metrics.marketCap, metrics.totalEquity);
  metrics.priceToFcf = safeDivide(metrics.marketCap, metrics.freeCashFlow);
  
  // EV = Market Cap + Total Debt - Cash
  let ev = null;
  if (metrics.marketCap !== null && metrics.totalDebt !== null && metrics.cashAndEquivalents !== null) {
    ev = metrics.marketCap + metrics.totalDebt - metrics.cashAndEquivalents;
  }
  metrics.evToEbitda = safeDivide(ev, metrics.ebitda);

  const mandatoryMetrics = ['revenue', 'totalAssets', 'totalEquity', 'operatingCashFlow', 'freeCashFlow', 'currentAssets', 'currentLiabilities'];
  const hasMinimumData = mandatoryMetrics.every(key => metrics[key] !== null && metrics[key] !== undefined && !isNaN(metrics[key]));

  return {
    isValid,
    hasMinimumData,
    missingCount,
    anomalies,
    metrics
  };
};
