import { config } from '../config/index.js';

// Force groq provider for this test
config.llm.provider = 'groq';

import {
  invoke,
  invokeJSON,
  stream,
  repairJSON,
  executeWithRetry
} from '../providers/geminiProvider.js';
import { logger } from '../utils/logger.js';

async function runTests() {
  logger.info('=== STARTING GROQ PROVIDER UNIT TESTS ===');
  let passCount = 0;
  let failCount = 0;

  const assert = (condition, message) => {
    if (condition) {
      logger.info(`[PASS] ${message}`);
      passCount++;
    } else {
      logger.error(`[FAIL] ${message}`);
      failCount++;
    }
  };

  try {
    // 1. Test invoke()
    logger.info('--- 1. Testing invoke() ---');
    const res = await invoke('Hello, respond with a short phrase containing the word "Antigravity".');
    assert(res.success === true, 'invoke should return success: true');
    assert(typeof res.content === 'string' && res.content.length > 0, 'invoke should return content string');
    assert(res.content.toLowerCase().includes('antigravity'), `content should contain "antigravity", got: "${res.content}"`);
    assert(res.model.includes('llama'), `model should be a llama model, got: ${res.model}`);
    assert(res.finishReason === 'STOP', 'finishReason should be STOP');
    assert(res.error === null, 'error should be null');

    // 2. Test token usage extraction and metrics collection
    logger.info('--- 2. Testing token usage and metrics extraction ---');
    assert(res.usage && typeof res.usage.promptTokens === 'number', 'should extract promptTokens');
    assert(res.usage && typeof res.usage.completionTokens === 'number', 'should extract completionTokens');
    assert(res.usage && typeof res.usage.totalTokens === 'number', 'should extract totalTokens');
    assert(res.metrics && typeof res.metrics.latency === 'number' && res.metrics.latency > 0, 'should record positive latency metric');
    console.log('[INFO] Extracted Tokens Usage:', JSON.stringify(res.usage, null, 2));
    console.log('[INFO] Latency Metric:', res.metrics.latency, 'ms');

    // 3. Test invokeJSON()
    logger.info('--- 3. Testing invokeJSON() ---');
    const jsonRes = await invokeJSON('Respond with a JSON object containing key "ticker" with value "AAPL" and key "price" with value 180.25. Do not include markdown formatting or backticks outside of valid JSON.');
    assert(jsonRes.success === true, 'invokeJSON should return success: true');
    assert(jsonRes.error === null, 'invokeJSON error should be null');
    try {
      const parsed = JSON.parse(jsonRes.content);
      assert(parsed.ticker === 'AAPL', 'parsed JSON should contain correct ticker');
      assert(parsed.price === 180.25, 'parsed JSON should contain correct price');
      console.log('[INFO] Parsed JSON Response:', JSON.stringify(parsed, null, 2));
    } catch (parseErr) {
      assert(false, `invokeJSON content was not valid JSON: ${parseErr.message}. Content was: ${jsonRes.content}`);
    }

    // 4. Test stream()
    logger.info('--- 4. Testing stream() ---');
    const chunks = [];
    let streamDone = false;
    let streamStop = false;

    for await (const chunk of stream('Count from 1 to 5.')) {
      if (chunk.content) {
        chunks.push(chunk.content);
      }
      if (chunk.done) {
        streamDone = true;
      }
      if (chunk.finishReason === 'STOP') {
        streamStop = true;
      }
    }
    const combinedStreamContent = chunks.join('');
    assert(chunks.length > 0, 'stream should yield chunks');
    assert(streamDone, 'stream final chunk should have done: true');
    assert(streamStop, 'stream final chunk should have finishReason: STOP');
    assert(combinedStreamContent.length > 0, 'stream should return concatenated text content');
    console.log('[INFO] Streamed content output:', combinedStreamContent.replace(/\n/g, ' '));

    // 5. Test invalid JSON repair helper
    logger.info('--- 5. Testing invalid JSON repair helper ---');
    const rawFenced = '```json\n{\n  "status": "active"\n}\n```';
    const repairedFenced = repairJSON(rawFenced);
    assert(repairedFenced === '{\n  "status": "active"\n}', 'repairJSON should clean markdown fences');

    const rawGarbage = 'Garbage text here {"score": 95} additional trash';
    const repairedGarbage = repairJSON(rawGarbage);
    assert(repairedGarbage === '{"score": 95}', 'repairJSON should extract balanced braces');

    // 6. Test timeout abort logic
    logger.info('--- 6. Testing timeout abort logic ---');
    const timeoutRes = await invoke('Short message.', { timeout: 1 }); // Extremely low timeout (1ms) to force abort
    assert(timeoutRes.success === false, 'invoke with low timeout should return success: false');
    assert(timeoutRes.error !== null, 'invoke with low timeout should populate error property');
    assert(timeoutRes.finishReason === 'ERROR', 'invoke with low timeout should return finishReason: ERROR');
    console.log('[INFO] Timeout abort error message:', timeoutRes.error);

    // 7. Test retry handling warning logs
    logger.info('--- 7. Testing retry handling ---');
    let triggerCount = 0;
    try {
      await executeWithRetry(async () => {
        triggerCount++;
        throw new Error('Transient error');
      }, 1, 100); // 1 retry, 100ms delay
    } catch (err) {
      assert(err.message === 'Transient error', 'executeWithRetry should propagate error after retries fail');
    }
    assert(triggerCount === 2, `executeWithRetry should trigger function exactly 2 times (1 call + 1 retry), triggered: ${triggerCount}`);

    logger.info(`=== GROQ PROVIDER UNIT TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error('Groq unit tests encountered an unhandled exception:', error);
    process.exit(1);
  }
}

runTests();
