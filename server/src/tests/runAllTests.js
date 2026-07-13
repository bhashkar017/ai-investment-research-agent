import { execSync } from 'child_process';
import { logger } from '../utils/logger.js';

const testFiles = [
  'src/tests/companyResolver.test.js',
  'src/tests/financialAnalyst.test.js',
  'src/tests/fmp.test.js',
  'src/tests/gemini.test.js',
  'src/tests/graph.test.js',
  'src/tests/groq.test.js',
  'src/tests/tavily.test.js',
  'src/tests/yahooFinance.test.js',
  'src/tests/cacheOptimization.test.js'
];

async function main() {
  logger.info('=== RUNNING ALL BACKEND UNIT TESTS ===');
  let anyFailed = false;

  for (const file of testFiles) {
    logger.info(`Running: node ${file}...`);
    try {
      execSync(`node ${file}`, { stdio: 'inherit' });
      logger.info(`[SUCCESS] ${file} passed.\n`);
    } catch (err) {
      logger.error(`[FAILURE] ${file} failed.\n`);
      anyFailed = true;
    }
  }

  if (anyFailed) {
    logger.error('=== SOME TESTS FAILED ===');
    process.exit(1);
  } else {
    logger.info('=== ALL TESTS PASSED SUCCESSFULLY ===');
  }
}

main();
