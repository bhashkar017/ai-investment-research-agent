/**
 * scoringEngine.js
 * Aggregates normalized metric scores into category scores, 
 * and computes the final weighted overall score dynamically.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load the default weights configuration
const defaultWeightsPath = path.resolve(__dirname, '../config/engine/weights.json');
let defaultWeightsConfig = null;

try {
  const rawConfig = fs.readFileSync(defaultWeightsPath, 'utf8');
  defaultWeightsConfig = JSON.parse(rawConfig);
} catch (err) {
  console.error(`[CRITICAL] Failed to load default weights.json: ${err.message}`);
}

/**
 * Loads sector-specific weight overrides if they exist.
 */
const getSectorWeights = (sectorName) => {
  if (!sectorName) return null;
  const sectorPath = path.resolve(__dirname, `../config/engine/sectors/${sectorName}/weights.json`);
  if (fs.existsSync(sectorPath)) {
    try {
      const raw = fs.readFileSync(sectorPath, 'utf8');
      return JSON.parse(raw);
    } catch (e) {
      console.warn(`[WARN] Failed to parse sector weights for ${sectorName}. Falling back to default.`);
    }
  }
  return null;
};

/**
 * Calculates category scores and the overall weighted score.
 */
export const calculateScores = (normalizedMetrics, sectorName = null, customWeights = null) => {
  // Merge default config with sector overrides
  let configToUse = customWeights;
  if (!configToUse) {
    configToUse = JSON.parse(JSON.stringify(defaultWeightsConfig)); // Deep clone
    const sectorConfig = getSectorWeights(sectorName);
    if (sectorConfig && sectorConfig.categories) {
      for (const [catName, override] of Object.entries(sectorConfig.categories)) {
        if (configToUse.categories[catName]) {
          Object.assign(configToUse.categories[catName], override);
        } else {
          configToUse.categories[catName] = override;
        }
      }
    }
  }

  if (!configToUse || !configToUse.categories) {
    throw new Error('Weights configuration is missing.');
  }

  const categoryScores = {};
  let totalValidWeight = 0;
  let weightedSum = 0;

  for (const [catName, config] of Object.entries(configToUse.categories)) {
    const metrics = config.metrics || [];
    let validMetricCount = 0;
    let categorySum = 0;

    for (const metricKey of metrics) {
      const val = normalizedMetrics[metricKey];
      if (val !== null && val !== undefined && !isNaN(val)) {
        categorySum += val;
        validMetricCount++;
      }
    }

    if (validMetricCount > 0) {
      const categoryAvg = categorySum / validMetricCount;
      categoryScores[catName] = Math.round(categoryAvg * 100) / 100;

      // Add to overall weighted sum
      const weight = config.weight || 0;
      weightedSum += (categoryAvg * weight);
      totalValidWeight += weight;
    } else {
      categoryScores[catName] = null;
    }
  }

  let overallScore = null;
  if (totalValidWeight > 0) {
    // Dynamically normalize to 100% even if a category was dropped entirely
    overallScore = Math.round((weightedSum / totalValidWeight) * 100) / 100;
  }

  return {
    categoryScores,
    overallScore
  };
};
