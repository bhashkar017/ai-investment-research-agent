import React from 'react';

export default function KPICard({ label, value, highlight, highlightBg, size = 'sm' }) {
  return (
    <div className={`bg-[#1E293B] border border-[#334155] p-3 rounded flex flex-col justify-center h-full hover:border-slate-500 hover:bg-slate-800/50 transition-all cursor-default ${highlightBg || ''}`}>
      <div className={`${size === 'lg' ? 'text-[11px]' : 'text-[9px]'} uppercase tracking-widest font-bold text-slate-400 mb-1`}>{label}</div>
      <div className={`font-mono font-bold ${size === 'lg' ? 'text-2xl' : 'text-sm'} ${highlight ? highlight : 'text-white'}`}>{value}</div>
    </div>
  );
}
