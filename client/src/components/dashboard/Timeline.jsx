import React from 'react';
import { CheckCircle2, AlertCircle, Clock, Info } from 'lucide-react';

export default function Timeline({ events }) {
  return (
    <div className="flex flex-col relative">
      {events.map((evt, idx) => (
        <div key={idx} className="relative pl-8 pb-6 last:pb-0 group">
          {/* Vertical Line connecting to next item */}
          {idx < events.length - 1 && (
            <div className="absolute top-6 left-[11px] w-[2px] h-[calc(100%-4px)] bg-[#334155] group-hover:bg-emerald-500/30 transition-colors"></div>
          )}
          
          {/* Dot/Icon */}
          <div className="absolute left-0 top-1.5 z-10">
            {evt.status === 'success' ? <CheckCircle2 className="h-6 w-6 text-emerald-500 bg-[#0F172A] rounded-full" /> :
             evt.status === 'warning' ? <AlertCircle className="h-6 w-6 text-amber-500 bg-[#0F172A] rounded-full" /> :
             evt.status === 'error' ? <AlertCircle className="h-6 w-6 text-red-500 bg-[#0F172A] rounded-full" /> :
             <Info className="h-6 w-6 text-cyan-500 bg-[#0F172A] rounded-full" />}
          </div>
          
          {/* Content */}
          <div className="bg-[#1E293B] border border-[#334155] rounded p-3 ml-2 group-hover:border-[#475569] transition-colors shadow-sm">
            <h4 className="text-[11px] font-bold uppercase tracking-widest text-white mb-2">{evt.step}</h4>
            
            <div className="flex flex-col gap-1.5">
              {evt.input && (
                <div className="flex text-[9px] font-mono">
                  <span className="text-slate-500 w-12 shrink-0">INPUT:</span>
                  <span className="text-slate-300">{evt.input}</span>
                </div>
              )}
              {evt.output && (
                <div className="flex text-[9px] font-mono">
                  <span className="text-slate-500 w-12 shrink-0">OUTPUT:</span>
                  <span className="text-slate-300">{evt.output}</span>
                </div>
              )}
              {evt.decision && (
                <div className="flex text-[9px] font-mono">
                  <span className="text-slate-500 w-12 shrink-0">DECISION:</span>
                  <span className="text-emerald-400">{evt.decision}</span>
                </div>
              )}
              {evt.reason && (
                <div className="flex text-[9px] font-mono">
                  <span className="text-slate-500 w-12 shrink-0">REASON:</span>
                  <span className="text-slate-400">{evt.reason}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
