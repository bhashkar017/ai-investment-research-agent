import { ChatGroq } from '@langchain/groq';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export const groqSettings = {
  apiKey: config.llm.groqApiKey || process.env.GROQ_API_KEY,
  // model: 'llama-3.3-70b-versatile',
  model:'llama-3.1-8b-instant',
  fallbackModel: 'llama-3.1-70b-versatile',
  temperature: 0.7,
  topP: 0.95,
  maxTokens: 2048,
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
      logger.warn(`Groq API Call failed: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return executeWithRetry(fn, retriesLeft - 1, delay * 2);
    }
    throw err;
  }
};

export const getModelInstance = (options = {}, useFallback = false) => {
  const apiKey = options.apiKey || groqSettings.apiKey;
  if (!apiKey) {
    throw new Error('Groq API key is missing. Ensure GROQ_API_KEY is configured in your environment.');
  }

  const modelName = useFallback 
    ? (options.fallbackModel || groqSettings.fallbackModel)
    : (options.model || groqSettings.model);

  const temperature = options.temperature !== undefined ? options.temperature : groqSettings.temperature;
  const topP = options.topP !== undefined ? options.topP : groqSettings.topP;
  const maxTokens = options.maxTokens !== undefined ? options.maxTokens : groqSettings.maxTokens;
  const timeout = options.timeout !== undefined ? options.timeout : groqSettings.timeout;

  const configObj = {
    apiKey,
    model: modelName,
    temperature,
    topP,
    maxTokens,
    timeout,
  };

  if (options.jsonMode) {
    configObj.responseFormat = { type: "json_object" };
  }

  return new ChatGroq(configObj);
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
  const modelName = options.model || groqSettings.model;
  const retries = options.retryCount !== undefined ? options.retryCount : groqSettings.retryCount;
  const timeoutVal = options.timeout !== undefined ? options.timeout : groqSettings.timeout;

  logger.info(`Invoking Groq Model: ${modelName}...`);

  let useFallback = false;

  const performCall = async (currentRetries, currentModelName, usingFallback) => {
    try {
      const llm = getModelInstance(options, usingFallback);
      const response = await executeWithRetry(
        () => executeWithTimeout(llm.invoke(sanitized), timeoutVal),
        currentRetries,
        1000
      );
      const latency = Date.now() - startTime;
      const normalized = normalizeResponse(response, latency, currentModelName);
      logger.info(`Groq Call Succeeded. Latency: ${latency}ms, Usage: ${normalized.usage.totalTokens} tokens`);
      return normalized;
    } catch (err) {
      // If we haven't tried the fallback model yet and it's a model-level failure
      if (!usingFallback && (err.message.includes('not found') || err.message.includes('unavailable') || err.message.includes('model'))) {
        logger.warn(`Primary Groq model ${currentModelName} failed: ${err.message}. Retrying with fallback: ${groqSettings.fallbackModel}...`);
        useFallback = true;
        return performCall(retries, groqSettings.fallbackModel, true);
      }
      throw err;
    }
  };

  try {
    return await performCall(retries, modelName, false);
  } catch (err) {
    const latency = Date.now() - startTime;
    logger.error(`Groq Call Failed: ${err.message}`);
    return {
      success: false,
      content: '',
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      metrics: { latency },
      model: useFallback ? groqSettings.fallbackModel : modelName,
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
  const modelName = options.model || groqSettings.model;
  const retries = options.retryCount !== undefined ? options.retryCount : groqSettings.retryCount;
  const timeoutVal = options.timeout !== undefined ? options.timeout : groqSettings.timeout;

  const optionsWithJson = { ...options, jsonMode: true };
  logger.info(`Invoking Groq JSON Mode: ${modelName}...`);

  let useFallback = false;

  const performCall = async (currentRetries, currentModelName, usingFallback) => {
    try {
      const llm = getModelInstance(optionsWithJson, usingFallback);
      const response = await executeWithRetry(
        () => executeWithTimeout(llm.invoke(sanitized), timeoutVal),
        currentRetries,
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
      const normalized = normalizeResponse(response, latency, currentModelName);
      normalized.content = content;
      logger.info(`Groq JSON Call Succeeded. Latency: ${latency}ms, Usage: ${normalized.usage.totalTokens} tokens`);
      return normalized;
    } catch (err) {
      if (!usingFallback && (err.message.includes('not found') || err.message.includes('unavailable') || err.message.includes('model'))) {
        logger.warn(`Primary Groq model ${currentModelName} failed: ${err.message}. Retrying with fallback: ${groqSettings.fallbackModel}...`);
        useFallback = true;
        return performCall(retries, groqSettings.fallbackModel, true);
      }
      throw err;
    }
  };

  try {
    return await performCall(retries, modelName, false);
  } catch (err) {
    const latency = Date.now() - startTime;
    logger.error(`Groq JSON Call Failed: ${err.message}`);
    return {
      success: false,
      content: '',
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      metrics: { latency },
      model: useFallback ? groqSettings.fallbackModel : modelName,
      finishReason: 'ERROR',
      error: err.message
    };
  }
};

export async function* stream(prompt, options = {}) {
  const sanitized = sanitizePrompt(prompt);
  const modelName = options.model || groqSettings.model;
  const timeoutVal = options.timeout !== undefined ? options.timeout : groqSettings.timeout;

  logger.info(`Streaming Groq Model: ${modelName}...`);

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
    logger.error(`Groq Streaming Failed: ${err.message}`);
    yield {
      content: '',
      done: true,
      finishReason: 'ERROR',
    };
  }
}
