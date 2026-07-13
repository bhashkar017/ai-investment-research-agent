import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { compileGraph } from './services/graphService.js';
import { searchCompany } from './adapters/financialDataProvider.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Compile LangGraph once at startup
logger.info('Compiling LangGraph workflow...');
const graphInstance = compileGraph();
logger.info('LangGraph workflow compiled successfully.');

// Configure CORS using client URL from env config
app.use(cors({
  origin: config.clientUrl,
  credentials: true,
}));

app.use(express.json());

// Base health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'ai-investment-research-server',
  });
});

// Endpoint to search companies
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  if (!q || typeof q !== 'string' || !q.trim()) {
    return res.status(400).json({ error: 'Query parameter q is required' });
  }
  
  try {
    const results = await searchCompany(q.trim());
    res.json(results || []);
  } catch (error) {
    logger.error(`Search error for query "${q}":`, error);
    res.status(500).json({ error: 'Failed to search companies' });
  }
});

// Endpoint to execute the investment research LangGraph workflow
app.post('/api/research', async (req, res) => {
  const { companyName, researchGoal } = req.body;
  if (!companyName || typeof companyName !== 'string' || !companyName.trim()) {
    return res.status(400).json({ error: 'companyName is required and must be a valid string.' });
  }

  logger.info(`Received research request for companyName: "${companyName}"`);

  try {
    const stateInput = {
      companyName: companyName.trim(),
      researchGoal: researchGoal && researchGoal.trim() ? researchGoal.trim() : undefined
    };

    // Wrap graph execution with a request-level timeout to prevent indefinite hangs.
    // The graph may take long due to LLM retries + committee reevaluation loops.
    const GRAPH_TIMEOUT_MS = 120000; // 2 minutes
    let timeoutId;
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error(`Research workflow timed out after ${GRAPH_TIMEOUT_MS / 1000}s`));
      }, GRAPH_TIMEOUT_MS);
    });

    let finalState;
    try {
      finalState = await Promise.race([
        graphInstance.invoke(stateInput),
        timeoutPromise
      ]);
    } finally {
      clearTimeout(timeoutId);
    }

    // Check for critical failures. The stub final_report_generator always sets finalReport,
    // so we check financialAnalysis — the only LLM-dependent field — to detect real failures.
    if (finalState.errors && finalState.errors.length > 0 && !finalState.financialAnalysis) {
      logger.warn(`Research execution completed with errors for "${companyName}":`, finalState.errors);
      return res.status(400).json({
        success: false,
        error: finalState.errors[0],
        details: finalState
      });
    }

    logger.info(`Research execution successfully completed for "${companyName}"`);
    res.json(finalState);
  } catch (error) {
    logger.error(`Unhandled error during research execution for "${companyName}":`, error);
    res.status(500).json({
      error: 'An internal error occurred during graph execution.',
      details: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
