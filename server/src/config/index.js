import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load variables from workspace root .env file
dotenv.config({
  path: path.resolve(__dirname, '../../.env'),
});
const envSchema = z.object({
  PORT: z.string().transform((val) => parseInt(val, 10)).default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LLM_PROVIDER: z.string().default('google'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  FINANCIAL_PROVIDER: z.enum(['yahoo', 'fmp']).default('fmp'),
});

const envParse = envSchema.safeParse(process.env);

if (!envParse.success) {
  console.error('❌ Invalid environment configuration:', JSON.stringify(envParse.error.format(), null, 2));
  process.exit(1);
}

export const config = {
  port: envParse.data.PORT,
  nodeEnv: envParse.data.NODE_ENV,
  clientUrl: envParse.data.CLIENT_URL,
  financialProvider: envParse.data.FINANCIAL_PROVIDER,
  llm: {
    provider: envParse.data.LLM_PROVIDER,
    apiKey: process.env.GOOGLE_API_KEY,
    groqApiKey: process.env.GROQ_API_KEY,
  },
  tavily: {
    apiKey: process.env.TAVILY_API_KEY,
  },
  fmp: {
    apiKey: process.env.FMP_API_KEY,
  },
  finnhub: {
    apiKey: process.env.FINNHUB_API_KEY,
  },
  db: {
    uri: envParse.data.MONGODB_URI,
  },
};
