import { config } from '../config/index.js';
import * as gemini from './geminiProviderImpl.js';
import * as groq from './groqProvider.js';

const getProvider = () => config.llm.provider || 'google';

// Re-export common utility configurations and functions for compatibility
export const geminiSettings = gemini.geminiSettings;
export const sanitizePrompt = gemini.sanitizePrompt;
export const executeWithTimeout = gemini.executeWithTimeout;
export const executeWithRetry = gemini.executeWithRetry;
export const repairJSON = gemini.repairJSON;

export const getModelInstance = (options = {}) => {
  const provider = getProvider();
  if (provider === 'groq') {
    return groq.getModelInstance(options);
  }
  return gemini.getModelInstance(options);
};

export const invoke = async (prompt, options) => {
  const provider = getProvider();
  if (provider === 'groq') {
    return groq.invoke(prompt, options);
  }
  return gemini.invoke(prompt, options);
};

export const invokeJSON = async (prompt, options) => {
  const provider = getProvider();
  if (provider === 'groq') {
    return groq.invokeJSON(prompt, options);
  }
  return gemini.invokeJSON(prompt, options);
};

export const stream = async function* (prompt, options) {
  const provider = getProvider();
  if (provider === 'groq') {
    yield* groq.stream(prompt, options);
    return;
  }
  yield* gemini.stream(prompt, options);
};
