/**
 * normalizationEngine.js
 * Maps raw validated metrics into 0-100 scores using JSON step-table interpolations.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load the default normalization config
const defaultConfigPath = path.resolve(__dirname, '../config/engine/normalization.json');
let defaultConfig = null;

try {
  const rawConfig = fs.readFileSync(defaultConfigPath, 'utf8');
  defaultConfig = JSON.parse(rawConfig);
} catch (err) {
  console.error(`[CRITICAL] Failed to load normalization.json: ${err.message}`);
}

/**
 * Maps a value to a discrete score using step-table bucket boundaries.
 */
export const normalizeValue = (value, configItem) => {
  if (value === null || value === undefined || isNaN(value)) return null;
  const { type, steps } = configItem;
  if (!steps || steps.length === 0) return null;

  if (type === 'inverse') {
    // For inverse (lower is better): steps must define 'max'. Iterate ascending.
    const sortedSteps = [...steps].sort((a, b) => a.max - b.max);
    for (const step of sortedSteps) {
      if (value <= step.max) {
        return step.score;
      }
    }
    return sortedSteps[sortedSteps.length - 1].score;
  } 
  
  if (type === 'direct') {
    // For direct (higher is better): steps must define 'min'. Iterate descending.
    const sortedSteps = [...steps].sort((a, b) => b.min - a.min);
    for (const step of sortedSteps) {
      if (value >= step.min) {
        return step.score;
      }
    }
    return sortedSteps[sortedSteps.length - 1].score;
  }

  return 0; // Fallback for unknown type
};

/**
 * Normalizes all available validated metrics.
 */
export const normalizeMetrics = (validatedMetrics, customConfig = null) => {
  const configToUse = customConfig || defaultConfig;
  if (!configToUse || !configToUse.metrics) {
    throw new Error('Normalization configuration is missing.');
  }

  const normalizedScores = {};

  for (const [metricKey, configItem] of Object.entries(configToUse.metrics)) {
    const rawVal = validatedMetrics[metricKey];
    const score = normalizeValue(rawVal, configItem);
    
    normalizedScores[metricKey] = score !== null ? Math.round(score * 100) / 100 : null;
  }

  return normalizedScores;
};
