import React from 'react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

export default function ChartCard({ title, icon: Icon, type = 'area', data, dataKeys, xDataKey = 'date', height = "h-64", colors = ['#10B981', '#06B6D4', '#F59E0B'] }) {
  const [timeRange, setTimeRange] = React.useState('ALL');
  
  if (!data || data.length === 0) {
    return (
      <div className={`bg-[#1E293B] border border-[#334155] rounded p-4 ${height} flex flex-col`}>
        <div className="flex items-center justify-between mb-4 border-b border-[#334155] pb-2">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-1.5">
            {Icon && <Icon className="h-3 w-3 text-cyan-500" />} {title}
          </h3>
        </div>
        <div className="flex-1 flex items-center justify-center text-[10px] text-slate-500 font-mono">NO CHART DATA</div>
      </div>
    );
  }

  // Filter data based on timeRange
  const filteredData = React.useMemo(() => {
    if (timeRange === 'ALL' || !data || data.length === 0) return data;
    
    const latestDateStr = data[data.length - 1][xDataKey];
    if (!latestDateStr) return data;
    
    const latestDate = new Date(latestDateStr);
    const cutoffDate = new Date(latestDate);
    
    if (timeRange === '1M') cutoffDate.setMonth(cutoffDate.getMonth() - 1);
    else if (timeRange === '3M') cutoffDate.setMonth(cutoffDate.getMonth() - 3);
    else if (timeRange === '6M') cutoffDate.setMonth(cutoffDate.getMonth() - 6);
    else if (timeRange === '1Y') cutoffDate.setFullYear(cutoffDate.getFullYear() - 1);
    
    return data.filter(item => {
      const itemDate = new Date(item[xDataKey]);
      return itemDate >= cutoffDate;
    });
  }, [data, timeRange, xDataKey]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0F172A] border border-[#334155] p-2 rounded shadow-xl">
          <p className="text-[10px] font-bold text-slate-300 mb-1">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-[10px] font-mono" style={{ color: entry.color }}>
              {entry.name}: {typeof entry.value === 'number' ? entry.value.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`bg-[#1E293B] border border-[#334155] rounded p-4 ${height} flex flex-col hover:border-[#475569] transition-colors`}>
      <div className="flex items-center justify-between mb-4 border-b border-[#334155] pb-2">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-1.5">
          {Icon && <Icon className="h-3 w-3 text-cyan-500" />} {title}
        </h3>
        <div className="flex gap-1">
          {['1M', '3M', '6M', '1Y', 'ALL'].map(t => (
            <button 
              key={t} 
              onClick={() => setTimeRange(t)}
              className={`px-1.5 py-0.5 text-[8px] font-bold rounded transition-colors ${timeRange === t ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-white hover:bg-slate-700'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          {type === 'area' ? (
            <AreaChart data={filteredData}>
              <defs>
                {dataKeys.map((k, i) => (
                  <linearGradient key={k.key} id={`color-${k.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={colors[i % colors.length]} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={colors[i % colors.length]} stopOpacity={0}/>
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey={xDataKey} stroke="#64748B" tick={{fontSize: 9}} tickMargin={8} minTickGap={30} />
              <YAxis stroke="#64748B" tick={{fontSize: 9}} width={35} orientation="right" domain={['auto', 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '9px', paddingTop: '10px' }} />
              {dataKeys.map((k, i) => (
                <Area key={k.key} type="monotone" name={k.name} dataKey={k.key} stroke={colors[i % colors.length]} fillOpacity={1} fill={`url(#color-${k.key})`} strokeWidth={1.5} />
              ))}
            </AreaChart>
          ) : (
            <BarChart data={filteredData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey={xDataKey} stroke="#64748B" tick={{fontSize: 9}} tickMargin={8} />
              <YAxis stroke="#64748B" tick={{fontSize: 9}} width={35} orientation="right" />
              <Tooltip content={<CustomTooltip />} cursor={{fill: '#334155', opacity: 0.2}} />
              <Legend wrapperStyle={{ fontSize: '9px', paddingTop: '10px' }} />
              {dataKeys.map((k, i) => (
                <Bar key={k.key} name={k.name} dataKey={k.key} fill={colors[i % colors.length]} radius={[2, 2, 0, 0]} />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
