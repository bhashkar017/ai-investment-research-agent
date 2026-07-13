// Mock data fallback for Tavily Search Adapter when API key is missing, rate-limited, or network fails

export const mockCompanyNews = {
  AAPL: [
    {
      title: 'Apple announces new iPhone with advanced AI features',
      url: 'https://techcrunch.com/apple-announces-iphone-ai',
      content: 'Apple Inc. unveiled its latest iPhone lineup featuring a custom Apple Silicon chip optimized for local AI processing and generative features.',
      publishedDate: '2026-07-01',
      source: 'TechCrunch'
    },
    {
      title: 'Apple Services revenue reaches all-time high in Q3 report',
      url: 'https://bloomberg.com/apple-services-revenue-high',
      content: 'Apples services business segment, including Apple Music, iCloud, and Apple Pay, reported record-breaking revenue of $24 billion this quarter.',
      publishedDate: '2026-06-28',
      source: 'Bloomberg'
    }
  ],
  MSFT: [
    {
      title: 'Microsoft launches next-generation Azure Copilot services',
      url: 'https://venturebeat.com/microsoft-azure-copilot-launch',
      content: 'Microsoft announced new cloud-based AI tools for developers at its annual Ignite conference, expanding its Azure Copilot integration.',
      publishedDate: '2026-07-02',
      source: 'VentureBeat'
    },
    {
      title: 'Microsoft reports strong corporate demand for Office 365 Copilot',
      url: 'https://cnbc.com/microsoft-office-365-copilot-adoption',
      content: 'Corporate adoption of Microsofts Office 365 Copilot has increased by 40% quarter-over-quarter, boosting commercial cloud revenues.',
      publishedDate: '2026-06-30',
      source: 'CNBC'
    }
  ]
};

export const mockMarketNews = [
  {
    title: 'Nasdaq surges as tech stocks lead market recovery',
    url: 'https://reuters.com/nasdaq-surges-tech-stocks-recovery',
    content: 'US markets closed higher today with the Nasdaq Composite leading the gains, driven by strong quarterly performances from major technology enterprises.',
    publishedDate: '2026-07-08',
    source: 'Reuters'
  },
  {
    title: 'Federal Reserve hints at interest rate stability in upcoming months',
    url: 'https://wsj.com/fed-hints-interest-rate-stability',
    content: 'The Federal Open Market Committee indicated that inflation indicators are stabilizing, signaling no immediate plan for interest rate hikes.',
    publishedDate: '2026-07-05',
    source: 'Wall Street Journal'
  }
];

export const mockRiskFactors = {
  AAPL: [
    {
      title: 'Antitrust regulators target Apple App Store policies globally',
      url: 'https://wsj.com/apple-appstore-antitrust-probe',
      content: 'Apple faces multiple antitrust investigations in the European Union and United States regarding its 30% App Store commission fees and anti-steering practices.',
      publishedDate: '2026-07-03',
      source: 'Wall Street Journal'
    },
    {
      title: 'Supply chain disruptions threaten electronics production timelines',
      url: 'https://reuters.com/supply-chain-disruptions-electronics',
      content: 'Ongoing global logistics bottlenecks and component shortages pose risk to Apples hardware shipping schedules for the holiday quarter.',
      publishedDate: '2026-06-25',
      source: 'Reuters'
    }
  ],
  MSFT: [
    {
      title: 'Cybersecurity breaches flag vulnerabilities in enterprise products',
      url: 'https://wired.com/microsoft-security-vulnerabilities',
      content: 'A recent zero-day exploit targeting Microsoft Exchange servers has raised concerns among IT professionals regarding corporate data security.',
      publishedDate: '2026-07-04',
      source: 'Wired'
    },
    {
      title: 'Regulators scrutinize Microsoft OpenAI multi-billion partnership',
      url: 'https://bloomberg.com/ftc-probe-microsoft-openai',
      content: 'The Federal Trade Commission is investigating whether Microsofts investments in OpenAI constitute a merger, posing regulatory compliance risks.',
      publishedDate: '2026-06-29',
      source: 'Bloomberg'
    }
  ]
};

export const mockCompetitorNews = {
  AAPL: [
    {
      title: 'Samsung unveils competitive generative AI features for Galaxy devices',
      url: 'https://androidcentral.com/samsung-galaxy-generative-ai',
      content: 'Samsung Electronics announced Galaxy AI, a suite of native real-time translation and photo editing tools directly rivaling Apples iOS capabilities.',
      publishedDate: '2026-07-05',
      source: 'Android Central'
    }
  ],
  MSFT: [
    {
      title: 'Google Cloud enhances Gemini models for enterprise developers',
      url: 'https://techcrunch.com/google-cloud-gemini-enterprise',
      content: 'Google announced pricing cuts and longer context windows for its Gemini API models on Vertex AI, intensifying competition with Microsoft Azure.',
      publishedDate: '2026-07-06',
      source: 'TechCrunch'
    }
  ]
};
