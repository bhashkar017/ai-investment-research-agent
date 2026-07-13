import { create } from 'zustand';
import { researchService } from '../services/api';

const STEPS = [
  { id: 'resolver', name: 'Resolving Stock Ticker Symbol', node: 'company_resolver' },
  { id: 'financials', name: 'Analyzing Corporate Fundamentals', node: 'financial_analyst' },
  { id: 'news', name: 'Scanning Market News & Sentiment', node: 'news_analyst' },
  { id: 'risks', name: 'Assessing Risk Profiles & Mitigants', node: 'risk_analyst' },
  { id: 'scenarios', name: 'Running Macro Scenario Projections', node: 'scenario_analysis' },
  { id: 'committee', name: 'Convening Investment Committee Debate', node: 'investment_committee' },
  { id: 'report', name: 'Compiling Final Markdown Report', node: 'final_report_generator' },
];

export const useResearch = create((set, get) => {
  let stepInterval = null;

  return {
    activeReport: null,
    loading: false,
    error: null,
    currentStepIndex: 0,
    steps: STEPS,

    analyzeCompany: async (companyName, researchGoal) => {
      // Clear previous interval if any
      if (stepInterval) {
        clearInterval(stepInterval);
      }

      set({
        loading: true,
        error: null,
        activeReport: null,
        currentStepIndex: 0,
      });

      // Start simulated stepper progression
      stepInterval = setInterval(() => {
        const { currentStepIndex } = get();
        if (currentStepIndex < STEPS.length - 2) {
          set({ currentStepIndex: currentStepIndex + 1 });
        }
      }, 5000); // Progress to next step every 5 seconds, stopping before the last step (report generator)

      try {
        const data = await researchService.analyze(companyName, researchGoal);
        
        if (data && typeof data === 'object') {
          data.ticker = data.ticker || companyName;
        }

        // Fast-forward stepper and complete immediately
        if (stepInterval) {
          clearInterval(stepInterval);
        }

        // Guard against broken success responses: if the backend returned data with
        // errors and no financial analysis, treat it as a failure rather than rendering
        // a broken ReportView.
        if (!data.financialAnalysis && data.errors && data.errors.length > 0) {
          set({
            error: data.errors[0] || 'Analysis failed: no financial analysis was produced.',
            loading: false,
            activeReport: null,
          });
          return;
        }

        set({
          activeReport: data,
          currentStepIndex: STEPS.length - 1, // Move directly to final step
          loading: false,
        });
      } catch (err) {
        if (stepInterval) {
          clearInterval(stepInterval);
        }

        const errMsg = err.response?.data?.error || err.response?.data?.details || err.message || 'An error occurred during research execution.';
        set({
          error: errMsg,
          loading: false,
          activeReport: null,
        });
      }
    },

    resetResearch: () => {
      if (stepInterval) {
        clearInterval(stepInterval);
      }
      set({
        activeReport: null,
        loading: false,
        error: null,
        currentStepIndex: 0,
      });
    }
  };
});
