import React from 'react';

export function Card({ className = '', children, ...props }) {
  return (
    <div 
      className={`bg-[#111827] border border-zinc-800/80 rounded-2xl p-6 shadow-sm ${className}`} 
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className = '', children, ...props }) {
  return (
    <div className={`mb-4 pb-4 border-b border-zinc-800/50 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className = '', children, ...props }) {
  return (
    <h3 className={`text-sm font-bold tracking-tight text-white ${className}`} {...props}>
      {children}
    </h3>
  );
}

export function CardContent({ className = '', children, ...props }) {
  return (
    <div className={`${className}`} {...props}>
      {children}
    </div>
  );
}
