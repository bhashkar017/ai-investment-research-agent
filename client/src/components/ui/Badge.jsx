import React from 'react';

export function Badge({ children, variant = 'default', className = '' }) {
  const baseClasses = 'inline-flex items-center px-2 py-0.5 rounded text-xs font-bold tracking-wider';
  
  const variants = {
    default: 'bg-zinc-800 text-zinc-300',
    primary: 'bg-blue-600/20 text-blue-400 border border-blue-500/30',
    success: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    destructive: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
  };

  return (
    <span className={`${baseClasses} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
