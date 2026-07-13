import React from 'react';

export default function SkeletonLoader() {
  return (
    <div className="w-full flex flex-col gap-4 animate-pulse">
      {/* Header Skeleton */}
      <div className="bg-[#1E293B] border border-[#334155] rounded p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-slate-800 rounded"></div>
          <div className="flex flex-col gap-2">
            <div className="h-4 w-32 bg-slate-800 rounded"></div>
            <div className="h-2 w-24 bg-slate-800 rounded"></div>
          </div>
        </div>
        <div className="flex items-center gap-8">
          <div className="flex flex-col gap-2 items-end">
            <div className="h-2 w-16 bg-slate-800 rounded"></div>
            <div className="h-6 w-24 bg-slate-800 rounded"></div>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <div className="h-2 w-16 bg-slate-800 rounded"></div>
            <div className="h-6 w-20 bg-slate-800 rounded"></div>
          </div>
        </div>
      </div>

      {/* KPI Ribbon Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-9 gap-2">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className={`bg-[#1E293B] border border-[#334155] h-16 rounded ${i < 2 ? 'col-span-2 lg:col-span-1' : ''}`}></div>
        ))}
      </div>

      {/* 3-Pane Layout Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Charts */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-[#1E293B] border border-[#334155] h-80 rounded"></div>
          <div className="bg-[#1E293B] border border-[#334155] h-64 rounded"></div>
        </div>
        {/* Analysis */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="bg-[#1E293B] border border-[#334155] h-32 rounded"></div>
          <div className="bg-[#1E293B] border border-[#334155] h-96 rounded"></div>
        </div>
        {/* Engine */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="bg-[#1E293B] border border-[#334155] h-[560px] rounded"></div>
        </div>
      </div>
    </div>
  );
}
