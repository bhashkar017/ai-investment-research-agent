// Shared enums for agent status, verdicts, and server configs

export const InvestmentVerdict = {
  INVEST: 'INVEST',
  PASS: 'PASS',
};

export const ResearchStatus = {
  IDLE: 'idle',
  SEARCHING: 'searching',
  ANALYZING: 'analyzing',
  REVIEWING: 'reviewing',
  COMPLETED: 'completed',
  FAILED: 'failed',
};

export const RiskSeverity = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

export const LLMProviderName = {
  GOOGLE: 'google',
  OPENAI: 'openai',
  ANTHROPIC: 'anthropic',
};
