import React from 'react';

export default function DataTable({ columns, data }) {
  if (!data || data.length === 0) {
    return <div className="text-[10px] text-slate-500 font-mono p-4">NO DATA AVAILABLE</div>;
  }

  return (
    <div className="w-full overflow-x-auto border border-[#334155] rounded bg-[#0F172A] scrollbar-thin">
      <table className="w-full text-left border-collapse min-w-max">
        <thead className="bg-slate-800/80 sticky top-0 z-10 backdrop-blur-sm">
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} className="p-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 border-b border-[#334155] whitespace-nowrap">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#334155]">
          {data.map((row, rowIdx) => (
            <tr key={rowIdx} className="hover:bg-slate-800/30 transition-colors">
              {columns.map((col, colIdx) => (
                <td key={colIdx} className={`p-3 text-[11px] font-mono text-slate-300 ${col.align === 'right' ? 'text-right' : ''}`}>
                  {col.format ? col.format(row ? row[col.key] : null) : row ? row[col.key] : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
