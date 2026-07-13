import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Cpu, Code2, Database } from 'lucide-react';

export default function About() {
  return (
    <div className="min-h-[80vh] w-full pt-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-zinc-300">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-16"
      >
        <h1 className="text-4xl md:text-5xl font-black text-white mb-6 tracking-tight">About the Platform</h1>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          The AI Investment Research Platform is a state-of-the-art institutional-grade analysis engine built on the MVIA architecture.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-6"
        >
          <h2 className="text-2xl font-bold text-white border-b border-zinc-800 pb-3">The Developer</h2>
          <div className="bg-zinc-900/40 p-6 rounded-2xl border border-zinc-800/80 backdrop-blur-sm shadow-xl">
            <h3 className="text-xl font-bold text-blue-400 mb-2">Bhashkar Anand</h3>
            <p className="text-sm text-zinc-400 font-semibold mb-4">Final Year B.Tech CSE • AI & Full Stack Developer</p>
            <p className="text-sm leading-relaxed mb-6">
              Passionate about building scalable AI products and pushing the boundaries of what is possible in Fintech. This project was developed as a capstone demonstration of full-stack engineering, multi-agent LLM orchestration, and deterministic financial modeling.
            </p>
            <div className="flex gap-4">
              <a href="https://www.linkedin.com/in/bhashkar017/" target="_blank" rel="noreferrer" className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg transition-colors">LinkedIn</a>
              <a href="https://github.com/bhashkar017" target="_blank" rel="noreferrer" className="text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-lg transition-colors">GitHub</a>
              <a href="https://bhashkar017.github.io/personal_portfolio/" target="_blank" rel="noreferrer" className="text-xs font-bold text-zinc-900 bg-white hover:bg-zinc-200 px-4 py-2 rounded-lg transition-colors">Portfolio</a>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="space-y-6"
        >
          <h2 className="text-2xl font-bold text-white border-b border-zinc-800 pb-3">Architecture</h2>
          <div className="space-y-4">
            <div className="flex gap-4 bg-zinc-900/40 p-5 rounded-2xl border border-zinc-800/80 backdrop-blur-sm">
              <div className="mt-1 h-8 w-8 rounded bg-blue-500/10 flex items-center justify-center shrink-0 border border-blue-500/20">
                <Cpu className="h-4 w-4 text-blue-400" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white mb-1">MVIA (Minimum Viable Institutional Architecture)</h4>
                <p className="text-xs leading-relaxed text-zinc-400">A strict pipeline ensuring generative AI never hallucinates financial math. The LLM only translates deterministic rule engine outputs into human-readable theses.</p>
              </div>
            </div>
            <div className="flex gap-4 bg-zinc-900/40 p-5 rounded-2xl border border-zinc-800/80 backdrop-blur-sm">
              <div className="mt-1 h-8 w-8 rounded bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
                <Code2 className="h-4 w-4 text-emerald-400" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white mb-1">Technology Stack</h4>
                <p className="text-xs leading-relaxed text-zinc-400">Built with React, Vite, TailwindCSS, Framer Motion, Recharts on the frontend, and Node.js, Express, LangGraph, and Gemini LLMs on the backend.</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-gradient-to-br from-blue-900/20 to-zinc-900/40 border border-blue-500/20 rounded-3xl p-8 md:p-12 text-center relative overflow-hidden mb-20 backdrop-blur-sm"
      >
        <ShieldCheck className="h-32 w-32 text-blue-500/10 absolute -right-4 -top-4" />
        <Database className="h-32 w-32 text-blue-500/10 absolute -left-4 -bottom-4" />
        <h2 className="text-3xl font-black text-white mb-6 relative z-10">Data Integrity First</h2>
        <p className="text-zinc-400 text-sm max-w-2xl mx-auto leading-relaxed relative z-10">
          This platform relies directly on Financial Modeling Prep (FMP) APIs to fetch SEC-filed raw financial statements, which are then passed through rigorous validation, normalization, and a deterministic Rule Engine. This ensures that every recommendation (BUY/HOLD/SELL) is entirely mathematically backed, preventing LLM hallucination and ensuring 100% explainability.
        </p>
      </motion.div>
    </div>
  );
}
