import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export const geminiSettings = {
  apiKey: config.llm.apiKey || process.env.GOOGLE_API_KEY,
  model: 'gemini-2.5-flash',
  temperature: 0.7,
  topP: 0.95,
  topK: 40,
  maxOutputTokens: 2048,
  timeout: 30000, // 30 seconds
  retryCount: 2,
};

export const sanitizePrompt = (prompt) => {
  if (!prompt || typeof prompt !== 'string') return '';
  return prompt.replace(/\0/g, '').trim();
};

export const executeWithTimeout = async (promise, timeoutMs) => {
  if (!timeoutMs) return promise;
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`Request timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });
  
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }
};

export const executeWithRetry = async (fn, retriesLeft = 2, delay = 1000) => {
  try {
    return await fn();
  } catch (err) {
    if (retriesLeft > 0) {
      logger.warn(`Gemini API Call failed: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return executeWithRetry(fn, retriesLeft - 1, delay * 2);
    }
    throw err;
  }
};

export const getModelInstance = (options = {}) => {
  const apiKey = options.apiKey || geminiSettings.apiKey;
  if (!apiKey) {
    throw new Error('Google API key is missing. Ensure GOOGLE_API_KEY is configured in your environment.');
  }

  const modelName = options.model || geminiSettings.model;
  const temperature = options.temperature !== undefined ? options.temperature : geminiSettings.temperature;
  const topP = options.topP !== undefined ? options.topP : geminiSettings.topP;
  const topK = options.topK !== undefined ? options.topK : geminiSettings.topK;
  const maxOutputTokens = options.maxOutputTokens !== undefined ? options.maxOutputTokens : geminiSettings.maxOutputTokens;
  const timeout = options.timeout !== undefined ? options.timeout : geminiSettings.timeout;

  const configObj = {
    apiKey,
    model: modelName,
    temperature,
    topP,
    topK,
    maxOutputTokens,
    timeout
  };

  if (options.jsonMode) {
    configObj.responseMimeType = "application/json";
  }

  return new ChatGoogleGenerativeAI(configObj);
};

export const normalizeResponse = (response, latency, modelName) => {
  const content = response.content || '';
  const promptTokens = response.usage_metadata?.input_tokens || response.response_metadata?.tokenUsage?.promptTokens || 0;
  const completionTokens = response.usage_metadata?.output_tokens || response.response_metadata?.tokenUsage?.completionTokens || 0;
  const totalTokens = response.usage_metadata?.total_tokens || response.response_metadata?.tokenUsage?.totalTokens || (promptTokens + completionTokens);
  
  const finishReason = response.response_metadata?.finishReason || 'STOP';

  return {
    success: true,
    content,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens
    },
    metrics: {
      latency
    },
    model: modelName,
    finishReason,
    error: null
  };
};

export const invoke = async (prompt, options = {}) => {
  const startTime = Date.now();
  const sanitized = sanitizePrompt(prompt);
  const modelName = options.model || geminiSettings.model;
  const retries = options.retryCount !== undefined ? options.retryCount : geminiSettings.retryCount;
  const timeoutVal = options.timeout !== undefined ? options.timeout : geminiSettings.timeout;

  logger.info(`Invoking Gemini Model: ${modelName}...`);

  try {
    const llm = getModelInstance(options);
    
    const response = await executeWithRetry(
      () => executeWithTimeout(llm.invoke(sanitized), timeoutVal),
      retries,
      1000
    );

    const latency = Date.now() - startTime;
    const normalized = normalizeResponse(response, latency, modelName);
    
    logger.info(`Gemini Call Succeeded. Latency: ${latency}ms, Usage: ${normalized.usage.totalTokens} tokens, Finish Reason: ${normalized.finishReason}`);
    return normalized;
  } catch (err) {
    const latency = Date.now() - startTime;
    logger.error(`Gemini Call Failed: ${err.message}`);
    return {
      success: false,
      content: '',
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      metrics: { latency },
      model: modelName,
      finishReason: 'ERROR',
      error: err.message
    };
  }
};

export const repairJSON = (jsonStr) => {
  let cleaned = jsonStr.trim();
  
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  const braceIdx = cleaned.indexOf('{');
  const bracketIdx = cleaned.indexOf('[');
  
  if (braceIdx !== -1 && (bracketIdx === -1 || braceIdx < bracketIdx)) {
    const lastBraceIdx = cleaned.lastIndexOf('}');
    if (lastBraceIdx !== -1 && lastBraceIdx > braceIdx) {
      cleaned = cleaned.slice(braceIdx, lastBraceIdx + 1);
    }
  } else if (bracketIdx !== -1) {
    const lastBracketIdx = cleaned.lastIndexOf(']');
    if (lastBracketIdx !== -1 && lastBracketIdx > bracketIdx) {
      cleaned = cleaned.slice(bracketIdx, lastBracketIdx + 1);
    }
  }

  return cleaned;
};

export const invokeJSON = async (prompt, options = {}) => {
  const startTime = Date.now();
  const sanitized = sanitizePrompt(prompt);
  const modelName = options.model || geminiSettings.model;
  
  const optionsWithJson = { ...options, jsonMode: true };
  const retries = options.retryCount !== undefined ? options.retryCount : geminiSettings.retryCount;
  const timeoutVal = options.timeout !== undefined ? options.timeout : geminiSettings.timeout;

  logger.info(`Invoking Gemini JSON Mode: ${modelName}...`);

  try {
    const llm = getModelInstance(optionsWithJson);
    
    const response = await executeWithRetry(
      () => executeWithTimeout(llm.invoke(sanitized), timeoutVal),
      retries,
      1000
    );

    let content = response.content || '';
    let parsedData = null;
    let parseError = null;

    try {
      parsedData = JSON.parse(content);
    } catch (err) {
      logger.warn(`Initial JSON parsing failed: ${err.message}. Attempting content repair...`);
      const repaired = repairJSON(content);
      
      try {
        parsedData = JSON.parse(repaired);
        content = repaired;
      } catch (repairErr) {
        parseError = repairErr;
      }
    }

    if (parseError) {
      logger.warn(`JSON repair failed: ${parseError.message}. Initiating repair retry prompt...`);
      const repairPrompt = `The following string is not valid JSON. Please fix it and return ONLY valid JSON:
      ${content}`;
      
      const retryRes = await invoke(repairPrompt, options);
      if (!retryRes.success) {
        throw new Error(`JSON repair retry query failed: ${retryRes.error}`);
      }

      const retryRepaired = repairJSON(retryRes.content);
      try {
        parsedData = JSON.parse(retryRepaired);
        content = retryRepaired;
      } catch (retryParseErr) {
        throw new Error(`JSON parsing failed permanently: ${retryParseErr.message}. Content was: ${retryRes.content}`);
      }
    }

    const latency = Date.now() - startTime;
    const normalized = normalizeResponse(response, latency, modelName);
    normalized.content = content;
    
    logger.info(`Gemini JSON Call Succeeded. Latency: ${latency}ms, Usage: ${normalized.usage.totalTokens} tokens`);
    return normalized;
  } catch (err) {
    const latency = Date.now() - startTime;
    logger.error(`Gemini JSON Call Failed: ${err.message}`);
    return {
      success: false,
      content: '',
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      metrics: { latency },
      model: modelName,
      finishReason: 'ERROR',
      error: err.message
    };
  }
};

export async function* stream(prompt, options = {}) {
  const sanitized = sanitizePrompt(prompt);
  const modelName = options.model || geminiSettings.model;
  const timeoutVal = options.timeout !== undefined ? options.timeout : geminiSettings.timeout;

  logger.info(`Streaming Gemini Model: ${modelName}...`);

  try {
    const llm = getModelInstance(options);
    const chunkStream = await executeWithTimeout(llm.stream(sanitized), timeoutVal);

    for await (const chunk of chunkStream) {
      yield {
        content: chunk.content || '',
        done: false,
        finishReason: chunk.response_metadata?.finishReason || null,
      };
    }

    yield {
      content: '',
      done: true,
      finishReason: 'STOP',
    };
  } catch (err) {
    logger.error(`Gemini Streaming Failed: ${err.message}`);
    yield {
      content: '',
      done: true,
      finishReason: 'ERROR',
    };
  }
}
