import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, Activity, TrendingUp, ShieldAlert, Cpu, Network,
  BarChart4, PieChart, LineChart, Target, Zap, Clock
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-[#0F172A] pt-24 overflow-hidden">
      
      {/* SPLIT SCREEN HERO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex flex-col lg:flex-row gap-12 items-center">
          
          {/* Left: Text & CTA */}
          <div className="w-full lg:w-5/12 flex flex-col space-y-6">
            <div className="inline-flex items-center gap-1.5 border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-widest w-max">
              <Activity className="h-3 w-3" /> Research Workspace
            </div>
            
            <h1 className="text-5xl font-black text-white leading-[1.1] tracking-tight">
              Institutional Grade <br/>
              <span className="text-slate-400">Financial Intelligence.</span>
            </h1>
            
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              A high-density research terminal powered by deterministic mathematical models and isolated explainable AI. Validate equities instantly without hallucination risk.
            </p>
            
            <div className="flex items-center gap-4 pt-4">
              <Link to="/research" className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded transition-colors flex items-center gap-2">
                Start Research
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#architecture" className="text-xs font-bold text-slate-400 hover:text-white uppercase tracking-wider transition-colors px-4 py-3 border border-slate-700 hover:border-slate-500 rounded">
                View Architecture
              </a>
            </div>
          </div>

          {/* Right: Asymmetric Dashboard Preview */}
          <div className="w-full lg:w-7/12 relative">
            <div className="absolute inset-0 bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none" />
            
            <div className="relative z-10 rounded-xl overflow-hidden shadow-2xl border border-[#334155]">
              <img src="/dashboard-preview.png" alt="Terminal Dashboard Preview" className="w-full h-auto object-cover" />
            </div>
          </div>

        </div>
      </section>

      {/* ASYMMETRIC BENTO GRID (ARCHITECTURE) */}
      <section id="architecture" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-[#334155]">
        <div className="mb-12">
          <h2 className="text-2xl font-black text-white uppercase tracking-tight">Deterministic Architecture</h2>
          <p className="text-sm text-slate-400 mt-2">Zero hallucination. 100% mathematical validation.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <div className="md:col-span-2 bg-[#1E293B] border border-[#334155] p-6 rounded flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <Cpu className="h-5 w-5 text-emerald-500" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">The Rule Engine</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-6 max-w-lg">
              Financial data is fed into a strict validation pipeline. DCF models, Graham formulas, and Piotroski F-Scores are calculated deterministically before an LLM ever touches the data.
            </p>
            <div className="flex-1 bg-[#0F172A] border border-[#334155] rounded p-4 font-mono text-[10px] text-slate-300 overflow-hidden flex flex-col justify-end">
              <div className="text-emerald-500">{'>'} [SYS] Initializing valuation matrices...</div>
              <div>{'>'} [VAL] Processing FCF margin growth... [OK]</div>
              <div>{'>'} [VAL] Running DCF scenario analysis... [OK]</div>
              <div>{'>'} [RUL] Applying Graham defensive criteria... [WARN: High P/B]</div>
              <div className="text-cyan-500">{'>'} [OUT] Final Deterministic Score: 76.4/100</div>
            </div>
          </div>

          <div className="bg-[#1E293B] border border-[#334155] p-6 rounded flex flex-col">
             <div className="flex items-center gap-3 mb-4">
              <Network className="h-5 w-5 text-cyan-500" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Multi-Agent System</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed flex-1">
              Once scores are locked, isolated LangGraph agents step in. The Risk Agent reviews SEC filings, the News Agent analyzes sentiment, and the Synthesis Agent compiles the final report.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className="bg-[#0F172A] border border-[#334155] p-2 rounded text-center">
                <ShieldAlert className="h-4 w-4 text-amber-500 mx-auto mb-1" />
                <span className="text-[9px] font-bold text-slate-400">RISK AGENT</span>
              </div>
              <div className="bg-[#0F172A] border border-[#334155] p-2 rounded text-center">
                <Target className="h-4 w-4 text-emerald-500 mx-auto mb-1" />
                <span className="text-[9px] font-bold text-slate-400">SYNTHESIS</span>
              </div>
            </div>
          </div>

          <div className="bg-[#1E293B] border border-[#334155] p-6 rounded">
             <div className="flex items-center gap-3 mb-4">
              <BarChart4 className="h-5 w-5 text-orange-500" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Deep Analytics</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every report includes normalized income statements, balance sheets, cash flow timelines, and automated SWOT matrices.
            </p>
          </div>

          <div className="bg-[#1E293B] border border-[#334155] p-6 rounded">
             <div className="flex items-center gap-3 mb-4">
              <Zap className="h-5 w-5 text-emerald-500" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Real-Time Data</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Live market quotes, SEC 10-K/10-Q filings, and institutional-grade statistics piped directly from Financial Modeling Prep.
            </p>
          </div>

          <div className="bg-[#1E293B] border border-[#334155] p-6 rounded">
             <div className="flex items-center gap-3 mb-4">
              <Clock className="h-5 w-5 text-cyan-500" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Decision Audit</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Transparent timeline explaining exactly which metrics triggered the final recommendation.
            </p>
          </div>

        </div>
      </section>

    </div>
  );
}
