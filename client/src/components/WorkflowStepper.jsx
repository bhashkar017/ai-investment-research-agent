import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, Play } from 'lucide-react';

const LOG_MESSAGES = {
  0: [
    'Connecting Yahoo Finance API...',
    'Resolving company name to market ticker...',
    'Ticker found: AAPL / Exchange: NASDAQ.',
  ],
  1: [
    'Fetching income statements, balance sheets, cash flows...',
    'Running LangChain financial analyst module...',
    'Parsing growth trends and margin ratios...',
    'Executing Dupont DuPont ROE analysis...',
  ],
  2: [
    'Querying Tavily search agent for recent market events...',
    'Ingesting public filings and earnings transcripts...',
    'Extracting news articles and executive quotes...',
    'Computing text sentiment index...',
  ],
  3: [
    'Analyzing balance sheet risks & debt coverage ratios...',
    'Generating risk factor matrix...',
    'Drafting risk descriptions and potential mitigants...',
  ],
  4: [
    'Modeling macroeconomic stress scenarios...',
    'Calculating Bull, Bear, and AI Boom NPV adjustments...',
    'Drafting scenario-specific recommendations...',
  ],
  5: [
    'Initiating multi-agent debate (Analysts vs. Devil\'s Advocate)...',
    'Registering votes: Analyst (BUY), Risk (HOLD), Devil\'s Advocate (SELL)...',
    'Synthesizing consensus recommendation...',
  ],
  6: [
    'Compiling findings into investment memo...',
    'Formatting markdown metrics tables...',
    'Generating confidence score weights...',
    'Analysis complete. Launching report viewer.',
  ]
};

export default function WorkflowStepper({ currentStepIndex, steps }) {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    // Generate streaming logs based on the current step
    setLogs([]);
    const stepLogs = LOG_MESSAGES[currentStepIndex] || [];
    let logIndex = 0;
    
    // Add first log immediately
    if (stepLogs[0]) {
      setLogs([`[INFO] ${stepLogs[0]}`]);
      logIndex = 1;
    }

    const logTimer = setInterval(() => {
      if (logIndex < stepLogs.length) {
        setLogs(prev => [...prev, `[INFO] ${stepLogs[logIndex]}`]);
        logIndex++;
      } else {
        clearInterval(logTimer);
      }
    }, 1500);

    return () => clearInterval(logTimer);
  }, [currentStepIndex]);

  return (
    <div className="flex flex-col lg:flex-row gap-8 w-full max-w-5xl mx-auto px-4 py-8">
      {/* Workflow Stepper */}
      <div className="flex-1 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-6 backdrop-blur">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 mb-6">Workflow Stages</h2>
        <div className="space-y-6">
          {steps.map((step, idx) => {
            const isCompleted = idx < currentStepIndex;
            const isActive = idx === currentStepIndex;
            const isPending = idx > currentStepIndex;

            return (
              <div key={step.id} className="flex items-start gap-4">
                {/* Visual Connector */}
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold transition-all duration-300 ${
                      isCompleted
                        ? 'bg-blue-600 border-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]'
                        : isActive
                        ? 'bg-zinc-950 border-blue-400 text-blue-400 shadow-[0_0_15px_rgba(96,165,250,0.25)]'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-600'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4 stroke-[2.5]" />
                    ) : isActive ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>
                  {idx < steps.length - 1 && (
                    <div
                      className={`w-0.5 h-10 mt-1 transition-colors duration-300 ${
                        idx < currentStepIndex ? 'bg-blue-600' : 'bg-zinc-800'
                      }`}
                    />
                  )}
                </div>

                <div className="pt-1">
                  <h3
                    className={`text-sm font-medium transition-colors duration-300 ${
                      isActive ? 'text-blue-400' : isCompleted ? 'text-zinc-200' : 'text-zinc-500'
                    }`}
                  >
                    {step.name}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {isCompleted ? 'Completed' : isActive ? 'Active Node running...' : 'Pending'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-time Agent Logs Output */}
      <div className="w-full lg:w-96 bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 flex flex-col h-[480px]">
        <div className="flex items-center justify-between mb-4 border-b border-zinc-800/60 pb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Agent Logs Terminal</span>
          <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-ping" />
        </div>
        <div className="flex-1 overflow-y-auto font-mono text-[11px] text-zinc-400 space-y-2.5 scrollbar-thin">
          {logs.map((log, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="leading-relaxed border-l-2 border-zinc-800 pl-2 text-zinc-300"
            >
              <span className="text-zinc-600 mr-1">[{new Date().toLocaleTimeString()}]</span>
              {log}
            </motion.div>
          ))}
          <div className="flex items-center gap-1.5 text-blue-500 text-xs italic pt-1 animate-pulse">
            <Play className="h-3.5 w-3.5 fill-blue-500/20" />
            <span>Analyzing node metrics...</span>
          </div>
        </div>
      </div>
    </div>
  );
}
