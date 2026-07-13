// Initial/empty state representation for the LangGraph agent workflow.

/**
 * @typedef {Object} AgentState
 * @property {string} companyName
 * @property {string} tickerSymbol
 * @property {string} peerCompanyName
 * @property {string} peerTickerSymbol
 * @property {Object|null} rawMarketData
 * @property {Object|null} rawPeerData
 * @property {Array<Object>|null} rawNewsData
 * @property {Object|null} financialReport
 * @property {Object|null} newsReport
 * @property {Object|null} riskReport
 * @property {Object|null} confidenceScorecard
 * @property {Object|null} explainabilityChain
 * @property {Object|null} sensitivityAnalysis
 * @property {Object|null} committeeVerdict
 * @property {string|null} reviewerFeedback
 * @property {number} reviewAttempts
 * @property {boolean} isApproved
 * @property {string[]} errors
 * @property {string[]} logs
 */

export const initialAgentState = {
  companyName: '',
  tickerSymbol: '',
  peerCompanyName: '',
  peerTickerSymbol: '',
  rawMarketData: null,
  rawPeerData: null,
  rawNewsData: null,
  
  financialReport: null,
  newsReport: null,
  riskReport: null,
  
  confidenceScorecard: null,
  explainabilityChain: null,
  sensitivityAnalysis: null,
  
  committeeVerdict: null,
  
  reviewerFeedback: null,
  reviewAttempts: 0,
  isApproved: false,

  errors: [],
  logs: [],
};
