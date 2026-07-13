// Mock data fallback when both FMP and Finnhub fail

const COMPANY_DEFINITIONS = {
  // Technology
  AAPL: { name: 'Apple Inc.', sector: 'Technology', industry: 'Consumer Electronics', employees: 164000, website: 'https://www.apple.com', exchange: 'NASDAQ', price: 180.25, marketCap: 2800000000000, peRatio: 28.5, beta: 1.28 },
  MSFT: { name: 'Microsoft Corporation', sector: 'Technology', industry: 'Software - Infrastructure', employees: 221000, website: 'https://www.microsoft.com', exchange: 'NASDAQ', price: 375.50, marketCap: 2790000000000, peRatio: 35.2, beta: 0.90 },
  GOOG: { name: 'Alphabet Inc.', sector: 'Technology', industry: 'Internet Content & Information', employees: 182000, website: 'https://www.google.com', exchange: 'NASDAQ', price: 175.20, marketCap: 2190000000000, peRatio: 25.5, beta: 1.10 },
  NVDA: { name: 'NVIDIA Corporation', sector: 'Technology', industry: 'Semiconductors', employees: 29600, website: 'https://www.nvidia.com', exchange: 'NASDAQ', price: 128.50, marketCap: 3150000000000, peRatio: 65.0, beta: 1.72 },
  TSLA: { name: 'Tesla, Inc.', sector: 'Technology', industry: 'Auto Manufacturers', employees: 140000, website: 'https://www.tesla.com', exchange: 'NASDAQ', price: 245.80, marketCap: 780000000000, peRatio: 62.3, beta: 2.05 },
  AMZN: { name: 'Amazon.com, Inc.', sector: 'Technology', industry: 'Internet Retail', employees: 1525000, website: 'https://www.amazon.com', exchange: 'NASDAQ', price: 198.40, marketCap: 2060000000000, peRatio: 42.1, beta: 1.15 },
  META: { name: 'Meta Platforms, Inc.', sector: 'Technology', industry: 'Internet Content & Information', employees: 67317, website: 'https://www.meta.com', exchange: 'NASDAQ', price: 512.30, marketCap: 1300000000000, peRatio: 26.8, beta: 1.22 },
  NFLX: { name: 'Netflix, Inc.', sector: 'Technology', industry: 'Entertainment', employees: 13000, website: 'https://www.netflix.com', exchange: 'NASDAQ', price: 685.20, marketCap: 295000000000, peRatio: 38.5, beta: 1.35 },
  AMD: { name: 'Advanced Micro Devices, Inc.', sector: 'Technology', industry: 'Semiconductors', employees: 26000, website: 'https://www.amd.com', exchange: 'NASDAQ', price: 162.75, marketCap: 263000000000, peRatio: 48.2, beta: 1.68 },
  INTC: { name: 'Intel Corporation', sector: 'Technology', industry: 'Semiconductors', employees: 124800, website: 'https://www.intel.com', exchange: 'NASDAQ', price: 22.15, marketCap: 95000000000, peRatio: 18.5, beta: 0.98 },
  // Finance
  JPM: { name: 'JPMorgan Chase & Co.', sector: 'Financial Services', industry: 'Banks - Diversified', employees: 309926, website: 'https://www.jpmorganchase.com', exchange: 'NYSE', price: 205.40, marketCap: 590000000000, peRatio: 11.8, beta: 1.12 },
  GS: { name: 'The Goldman Sachs Group, Inc.', sector: 'Financial Services', industry: 'Capital Markets', employees: 46500, website: 'https://www.goldmansachs.com', exchange: 'NYSE', price: 485.60, marketCap: 158000000000, peRatio: 14.2, beta: 1.35 },
  V: { name: 'Visa Inc.', sector: 'Financial Services', industry: 'Credit Services', employees: 28000, website: 'https://www.visa.com', exchange: 'NYSE', price: 285.30, marketCap: 580000000000, peRatio: 28.4, beta: 0.95 },
  MA: { name: 'Mastercard Incorporated', sector: 'Financial Services', industry: 'Credit Services', employees: 33400, website: 'https://www.mastercard.com', exchange: 'NYSE', price: 498.75, marketCap: 465000000000, peRatio: 32.1, beta: 1.05 },
  // Healthcare
  JNJ: { name: 'Johnson & Johnson', sector: 'Healthcare', industry: 'Drug Manufacturers - General', employees: 131000, website: 'https://www.jnj.com', exchange: 'NYSE', price: 155.80, marketCap: 375000000000, peRatio: 15.6, beta: 0.62 },
  PFE: { name: 'Pfizer Inc.', sector: 'Healthcare', industry: 'Drug Manufacturers - General', employees: 81000, website: 'https://www.pfizer.com', exchange: 'NYSE', price: 28.45, marketCap: 161000000000, peRatio: 12.3, beta: 0.65 },
  // Consumer
  WMT: { name: 'Walmart Inc.', sector: 'Consumer Defensive', industry: 'Discount Stores', employees: 2100000, website: 'https://www.walmart.com', exchange: 'NYSE', price: 92.50, marketCap: 745000000000, peRatio: 28.9, beta: 0.52 },
  KO: { name: 'The Coca-Cola Company', sector: 'Consumer Defensive', industry: 'Beverages - Non-Alcoholic', employees: 79000, website: 'https://www.coca-cola.com', exchange: 'NYSE', price: 68.20, marketCap: 294000000000, peRatio: 24.5, beta: 0.58 },
  MCD: { name: "McDonald's Corporation", sector: 'Consumer Cyclical', industry: 'Restaurants', employees: 150000, website: 'https://www.mcdonalds.com', exchange: 'NYSE', price: 295.40, marketCap: 212000000000, peRatio: 24.8, beta: 0.68 },
  // Energy
  XOM: { name: 'Exxon Mobil Corporation', sector: 'Energy', industry: 'Oil & Gas Integrated', employees: 62000, website: 'https://corporate.exxonmobil.com', exchange: 'NYSE', price: 105.20, marketCap: 418000000000, peRatio: 11.5, beta: 1.10 },
  // Indian Companies
  TCS: { name: 'Tata Consultancy Services Limited', sector: 'Technology', industry: 'Information Technology Services', employees: 601546, website: 'https://www.tcs.com', exchange: 'NSE', price: 3850.00, marketCap: 14000000000000, peRatio: 28.0, beta: 0.85 },
  INFY: { name: 'Infosys Limited', sector: 'Technology', industry: 'Information Technology Services', employees: 317000, website: 'https://www.infosys.com', exchange: 'NYSE', price: 18.75, marketCap: 78000000000, peRatio: 24.2, beta: 0.92 },
  RELIANCE: { name: 'Reliance Industries Limited', sector: 'Energy', industry: 'Oil & Gas Refining & Marketing', employees: 389000, website: 'https://www.ril.com', exchange: 'NSE', price: 1420.00, marketCap: 19200000000000, peRatio: 26.5, beta: 1.05 },
  SBIN: { name: 'State Bank of India', sector: 'Financial Services', industry: 'Banks - Regional', employees: 236000, website: 'https://www.sbi.co.in', exchange: 'NSE', price: 820.00, marketCap: 730000000000000, peRatio: 10.5, beta: 1.18 },
  IBN: { name: 'ICICI Bank Limited', sector: 'Financial Services', industry: 'Banks - Regional', employees: 130000, website: 'https://www.icicibank.com', exchange: 'NYSE', price: 32.40, marketCap: 58000000000, peRatio: 18.2, beta: 0.88 },
  TTM: { name: 'Tata Motors Limited', sector: 'Consumer Cyclical', industry: 'Auto Manufacturers', employees: 91000, website: 'https://www.tatamotors.com', exchange: 'NYSE', price: 4.85, marketCap: 18000000000, peRatio: 8.5, beta: 1.45 },
  WIT: { name: 'Wipro Limited', sector: 'Technology', industry: 'Information Technology Services', employees: 234000, website: 'https://www.wipro.com', exchange: 'NYSE', price: 2.95, marketCap: 16000000000, peRatio: 19.8, beta: 0.78 }
};

const FINANCIAL_PROFILES = {
  TSLA: { // High PE, High Growth, Medium FCF
    totalAssets: 106000, totalLiabilities: 43000, totalEquity: 63000,
    cash: 29000, longTermDebt: 5000, currentAssets: 49000, currentLiabilities: 28000,
    totalRevenue: 96000, netIncome: 14000, grossProfit: 17500, operatingIncome: 8800, eps: 4.30,
    operatingCashFlow: 13000, capitalExpenditure: -8900, freeCashFlow: 4100
  },
  AAPL: { // Strong FCF, High Margin, Moderate Growth
    totalAssets: 352000, totalLiabilities: 290000, totalEquity: 62000,
    cash: 61000, longTermDebt: 95000, currentAssets: 143000, currentLiabilities: 145000,
    totalRevenue: 383000, netIncome: 96000, grossProfit: 169000, operatingIncome: 114000, eps: 6.16,
    operatingCashFlow: 110000, capitalExpenditure: -10000, freeCashFlow: 100000
  },
  MSFT: { // Excellent FCF, Excellent Margin, Moderate Valuation
    totalAssets: 411000, totalLiabilities: 205000, totalEquity: 206000,
    cash: 143000, longTermDebt: 41000, currentAssets: 184000, currentLiabilities: 104000,
    totalRevenue: 211000, netIncome: 72000, grossProfit: 145000, operatingIncome: 88000, eps: 9.68,
    operatingCashFlow: 87000, capitalExpenditure: -28000, freeCashFlow: 59000
  },
  NVDA: { // Very High Growth, Very High Margin, Expensive Valuation (Golden Triangle candidate)
    totalAssets: 65000, totalLiabilities: 22000, totalEquity: 43000,
    cash: 25000, longTermDebt: 8000, currentAssets: 43000, currentLiabilities: 10000,
    totalRevenue: 60000, netIncome: 29000, grossProfit: 43000, operatingIncome: 32000, eps: 11.93,
    operatingCashFlow: 28000, capitalExpenditure: -1000, freeCashFlow: 27000
  },
  INTC: { // Weak Growth, Weak Margins, Weak FCF (Value Trap candidate)
    totalAssets: 191000, totalLiabilities: 83000, totalEquity: 108000,
    cash: 25000, longTermDebt: 49000, currentAssets: 43000, currentLiabilities: 28000,
    totalRevenue: 54000, netIncome: 1600, grossProfit: 21000, operatingIncome: 90, eps: 0.40,
    operatingCashFlow: 11000, capitalExpenditure: -25000, freeCashFlow: -14000
  },
  JPM: { // Banking Profile
    totalAssets: 3875000, totalLiabilities: 3547000, totalEquity: 328000,
    cash: 524000, longTermDebt: 285000, currentAssets: 1050000, currentLiabilities: 950000,
    totalRevenue: 158000, netIncome: 49000, grossProfit: 158000, operatingIncome: 55000, eps: 16.23,
    operatingCashFlow: 60000, capitalExpenditure: -5000, freeCashFlow: 55000
  },
  KO: { // Defensive, Stable
    totalAssets: 97000, totalLiabilities: 70000, totalEquity: 27000,
    cash: 13000, longTermDebt: 35000, currentAssets: 26000, currentLiabilities: 23000,
    totalRevenue: 45000, netIncome: 10000, grossProfit: 26000, operatingIncome: 13000, eps: 2.47,
    operatingCashFlow: 11000, capitalExpenditure: -1900, freeCashFlow: 9100
  },
  XOM: { // Cyclical Commodity
    totalAssets: 376000, totalLiabilities: 164000, totalEquity: 212000,
    cash: 31000, longTermDebt: 37000, currentAssets: 96000, currentLiabilities: 69000,
    totalRevenue: 344000, netIncome: 36000, grossProfit: 86000, operatingIncome: 52000, eps: 8.89,
    operatingCashFlow: 55000, capitalExpenditure: -23000, freeCashFlow: 32000
  }
};

const buildSummary = (name, sector, industry) =>
  `${name} operates in the ${industry} industry within the ${sector} sector, providing products and services to customers worldwide.`;

const scaleFinancials = (ticker, multiplier = 1) => {
  const base = FINANCIAL_PROFILES[ticker] || FINANCIAL_PROFILES['AAPL']; // Default fallback
  return {
    totalAssets: Math.round(base.totalAssets * multiplier * 1000000),
    totalLiabilities: Math.round(base.totalLiabilities * multiplier * 1000000),
    totalEquity: Math.round(base.totalEquity * multiplier * 1000000),
    cash: Math.round(base.cash * multiplier * 1000000),
    longTermDebt: Math.round(base.longTermDebt * multiplier * 1000000),
    currentAssets: Math.round(base.currentAssets * multiplier * 1000000),
    currentLiabilities: Math.round(base.currentLiabilities * multiplier * 1000000),
    totalRevenue: Math.round(base.totalRevenue * multiplier * 1000000),
    netIncome: Math.round(base.netIncome * multiplier * 1000000),
    grossProfit: Math.round(base.grossProfit * multiplier * 1000000),
    operatingIncome: Math.round(base.operatingIncome * multiplier * 1000000),
    eps: Math.round(base.eps * multiplier * 100) / 100,
    operatingCashFlow: Math.round(base.operatingCashFlow * multiplier * 1000000),
    capitalExpenditure: Math.round(base.capitalExpenditure * multiplier * 1000000),
    freeCashFlow: Math.round(base.freeCashFlow * multiplier * 1000000)
  };
};

const buildHistorical = (price) => {
  const day1Close = Math.round(price * 0.992 * 100) / 100;
  const day2Close = Math.round(price * 100) / 100;
  return [
    {
      date: '2026-07-01',
      open: Math.round(day1Close * 0.998 * 100) / 100,
      high: Math.round(day1Close * 1.012 * 100) / 100,
      low: Math.round(day1Close * 0.985 * 100) / 100,
      close: day1Close,
      volume: Math.round(15000000 + price * 100000)
    },
    {
      date: '2026-07-02',
      open: Math.round(day1Close * 1.002 * 100) / 100,
      high: Math.round(day2Close * 1.008 * 100) / 100,
      low: Math.round(day2Close * 0.992 * 100) / 100,
      close: day2Close,
      volume: Math.round(16000000 + price * 100000)
    }
  ];
};

export const mockProfiles = {};
export const mockQuotes = {};
export const mockHistorical = {};
export const mockStatistics = {};
export const mockBalanceSheets = {};
export const mockIncomeStatements = {};
export const mockCashFlows = {};

for (const [ticker, def] of Object.entries(COMPANY_DEFINITIONS)) {
  mockProfiles[ticker] = {
    ticker,
    name: def.name,
    sector: def.sector,
    industry: def.industry,
    summary: buildSummary(def.name, def.sector, def.industry),
    employees: def.employees,
    website: def.website,
    exchange: def.exchange
  };

  const change = Math.round((def.price * 0.008) * 100) / 100;
  mockQuotes[ticker] = {
    ticker,
    price: def.price,
    change,
    changePercent: Math.round((change / def.price) * 10000) / 100,
    volume: Math.round(12000000 + def.price * 50000),
    marketCap: def.marketCap,
    peRatio: def.peRatio
  };

  mockHistorical[ticker] = buildHistorical(def.price);

  mockStatistics[ticker] = {
    ticker,
    enterpriseValue: Math.round(def.marketCap * 1.02),
    forwardPE: Math.round(def.peRatio * 0.92 * 10) / 10,
    pegRatio: Math.round(def.peRatio * 0.08 * 10) / 10,
    priceToBook: Math.round(def.peRatio * 0.35 * 10) / 10,
    beta: def.beta
  };

  const fin2025 = scaleFinancials(ticker, 1.05);
  const fin2024 = scaleFinancials(ticker, 1.0);

  mockBalanceSheets[ticker] = {
    ticker,
    statements: [
      {
        date: '2025-12-31',
        totalAssets: fin2025.totalAssets,
        totalLiabilities: fin2025.totalLiabilities,
        totalEquity: fin2025.totalEquity,
        cash: fin2025.cash,
        longTermDebt: fin2025.longTermDebt,
        currentAssets: fin2025.currentAssets,
        currentLiabilities: fin2025.currentLiabilities
      },
      {
        date: '2024-12-31',
        totalAssets: fin2024.totalAssets,
        totalLiabilities: fin2024.totalLiabilities,
        totalEquity: fin2024.totalEquity,
        cash: fin2024.cash,
        longTermDebt: fin2024.longTermDebt,
        currentAssets: fin2024.currentAssets,
        currentLiabilities: fin2024.currentLiabilities
      }
    ]
  };

  mockIncomeStatements[ticker] = {
    ticker,
    statements: [
      {
        date: '2025-12-31',
        totalRevenue: fin2025.totalRevenue,
        netIncome: fin2025.netIncome,
        grossProfit: fin2025.grossProfit,
        operatingIncome: fin2025.operatingIncome,
        eps: fin2025.eps
      },
      {
        date: '2024-12-31',
        totalRevenue: fin2024.totalRevenue,
        netIncome: fin2024.netIncome,
        grossProfit: fin2024.grossProfit,
        operatingIncome: fin2024.operatingIncome,
        eps: fin2024.eps
      }
    ]
  };

  mockCashFlows[ticker] = {
    ticker,
    statements: [
      {
        date: '2025-12-31',
        operatingCashFlow: fin2025.operatingCashFlow,
        capitalExpenditure: fin2025.capitalExpenditure,
        freeCashFlow: fin2025.freeCashFlow
      },
      {
        date: '2024-12-31',
        operatingCashFlow: fin2024.operatingCashFlow,
        capitalExpenditure: fin2024.capitalExpenditure,
        freeCashFlow: fin2024.freeCashFlow
      }
    ]
  };
}
