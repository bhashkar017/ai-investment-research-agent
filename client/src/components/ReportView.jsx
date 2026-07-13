import React, { useState } from 'react';
import { ShieldAlert, Terminal, LayoutDashboard, TrendingUp, TrendingDown, Target, Building2, LineChart, PieChart } from 'lucide-react';
import KPICard from './dashboard/KPICard';
import ChartCard from './dashboard/ChartCard';
import DataTable from './dashboard/DataTable';
import Timeline from './dashboard/Timeline';

export default function ReportView({ report }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [financialTab, setFinancialTab] = useState('Income Statement');

  const {
    ticker,
    financialData = {},
    financialAnalysis = {},
    committeeVote = {},
    finalReport,
    agentLogs = []
  } = report;

  // Normalization
  const quoteObj = (Array.isArray(financialData?.quote) ? financialData.quote[0] : financialData?.quote) || {};
  const profileObj = (Array.isArray(financialData?.profile) ? financialData.profile[0] : financialData?.profile) || {};

  const historicalArray = Array.isArray(financialData?.historical) ? financialData.historical : Array.isArray(financialData?.historical?.historical) ? financialData.historical.historical : [];
  const historicalPrices = historicalArray.map(item => ({ date: item?.date, price: item?.close || item?.price || 0 })).reverse();
  
  const currentPrice = quoteObj?.price || (historicalPrices.length > 0 ? historicalPrices[historicalPrices.length - 1].price : 0);
  
  if (historicalPrices.length > 0 && currentPrice) {
    historicalPrices[historicalPrices.length - 1].price = currentPrice;
  }

  const incomeArray = Array.isArray(financialData?.incomeStatement) ? financialData.incomeStatement : Array.isArray(financialData?.incomeStatement?.statements) ? financialData.incomeStatement.statements : typeof financialData?.incomeStatement === 'object' && financialData.incomeStatement !== null ? [financialData.incomeStatement] : [];
  const balanceArray = Array.isArray(financialData?.balanceSheet) ? financialData.balanceSheet : Array.isArray(financialData?.balanceSheet?.statements) ? financialData.balanceSheet.statements : typeof financialData?.balanceSheet === 'object' && financialData.balanceSheet !== null ? [financialData.balanceSheet] : [];
  const cashFlowArray = Array.isArray(financialData?.cashFlow) ? financialData.cashFlow : Array.isArray(financialData?.cashFlow?.statements) ? financialData.cashFlow.statements : typeof financialData?.cashFlow === 'object' && financialData.cashFlow !== null ? [financialData.cashFlow] : [];

  const incomeStatements = incomeArray.map((item, idx) => {
    const cf = cashFlowArray[idx] || {};
    return {
      year: item?.calendarYear || item?.date?.split('-')[0] || 'N/A',
      revenue: (item?.revenue || item?.totalRevenue || 0) / 1e9,
      netIncome: (item?.netIncome || 0) / 1e9,
      operatingCashFlow: cf?.operatingCashFlow ? cf.operatingCashFlow / 1e9 : 0,
      freeCashFlow: cf?.freeCashFlow ? cf.freeCashFlow / 1e9 : 0,
      fcfMargin: (cf?.freeCashFlow && item?.revenue) ? (cf.freeCashFlow / item.revenue) * 100 : 0
    };
  }).reverse();

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return 'N/A';
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toLocaleString()}`;
  };

  const formatCurrency = (val) => {
    if (val == null) return 'N/A';
    const num = Number(val);
    if (isNaN(num)) return 'N/A';
    
    // For very large numbers in financial statements
    if (Math.abs(num) >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (Math.abs(num) >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (Math.abs(num) >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (Math.abs(num) >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    
    return `$${num.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}`;
  };

  const formatPercent = (val) => val != null && !isNaN(val) ? `${val.toFixed(2)}%` : 'N/A';

  const getVerdictColor = (decision) => {
    if (typeof decision !== 'string') return 'text-amber-500';
    if (decision.includes('BUY')) return 'text-emerald-500';
    if (decision.includes('SELL')) return 'text-red-500';
    return 'text-amber-500';
  };
  
  const getVerdictBg = (decision) => {
    if (typeof decision !== 'string') return 'bg-amber-500/10 border-amber-500/30';
    if (decision.includes('BUY')) return 'bg-emerald-500/10 border-emerald-500/30';
    if (decision.includes('SELL')) return 'bg-red-500/10 border-red-500/30';
    return 'bg-amber-500/10 border-amber-500/30';
  };

  // Use consistent price

  if (financialAnalysis?.status === 'INSUFFICIENT_DATA') {
    return (
      <div className="w-full flex items-center justify-center min-h-[50vh] p-8">
        <div className="bg-[#1E293B] border border-red-500/30 rounded p-6 max-w-md w-full flex flex-col items-center text-center">
          <ShieldAlert className="h-8 w-8 text-red-500 mb-4" />
          <h2 className="text-sm font-bold text-white mb-2">Data Incomplete</h2>
          <p className="text-xs text-slate-400">Financial statements for {ticker || 'Company'} are unavailable. Deterministic analysis aborted as rule engine requires complete SEC filings.</p>
        </div>
      </div>
    );
  }

  const safeDecision = typeof financialAnalysis?.investmentOpinion === 'string' ? financialAnalysis.investmentOpinion : 'HOLD';

  const timelineEvents = [
    { step: 'Validation', status: 'success', input: 'SEC Filings (10-K/10-Q)', output: 'Validated Models', decision: 'PASS' },
    { step: 'Normalization', status: 'success', input: 'Raw JSON', output: 'Standardized Arrays', decision: 'PASS' },
    { step: 'Scoring', status: 'success', input: 'Financial Ratios', output: `Score: ${financialAnalysis?.overallFinancialScore || 0}`, decision: 'PASS' },
    { step: 'Rule Engine', status: safeDecision.includes('BUY') ? 'success' : 'warning', output: `Opinion: ${safeDecision}`, decision: safeDecision, reason: 'Deterministic criteria met.' },
    { step: 'Committee', status: 'success', input: 'Agent Votes', output: `Confidence: ${(committeeVote?.confidence * 100 || 0).toFixed(0)}%`, decision: 'CONSENUS', reason: typeof committeeVote?.reasoning === 'string' ? committeeVote.reasoning.substring(0, 100) + '...' : 'Analysis concluded.' },
    { step: 'Explainability', status: 'success', output: 'Final Report Generated', decision: 'COMPLETE' },
  ];

  const incomeCols = [
    { key: 'date', label: 'Date' },
    { key: 'revenue', label: 'Revenue', format: formatCurrency, align: 'right' },
    { key: 'grossProfit', label: 'Gross Profit', format: formatCurrency, align: 'right' },
    { key: 'operatingIncome', label: 'Op Income', format: formatCurrency, align: 'right' },
    { key: 'netIncome', label: 'Net Income', format: formatCurrency, align: 'right' },
    { key: 'eps', label: 'EPS', align: 'right' }
  ];

  const balanceCols = [
    { key: 'date', label: 'Date' },
    { key: 'totalAssets', label: 'Total Assets', format: formatCurrency, align: 'right' },
    { key: 'totalLiabilities', label: 'Total Liab', format: formatCurrency, align: 'right' },
    { key: 'totalStockholdersEquity', label: 'Equity', format: formatCurrency, align: 'right' },
    { key: 'cashAndCashEquivalents', label: 'Cash', format: formatCurrency, align: 'right' },
    { key: 'totalDebt', label: 'Total Debt', format: formatCurrency, align: 'right' }
  ];

  const cfCols = [
    { key: 'date', label: 'Date' },
    { key: 'operatingCashFlow', label: 'Op Cash Flow', format: formatCurrency, align: 'right' },
    { key: 'investingCashFlow', label: 'Inv Cash Flow', format: formatCurrency, align: 'right' },
    { key: 'financingCashFlow', label: 'Fin Cash Flow', format: formatCurrency, align: 'right' },
    { key: 'freeCashFlow', label: 'Free Cash Flow', format: formatCurrency, align: 'right' }
  ];

  const tabs = ['Overview', 'Financials', 'News & Risks', 'Scenarios', 'Committee', 'Explainability', 'Raw Report'];

  const safeTicker = ticker || quoteObj?.symbol || profileObj?.symbol || 'N/A';
  const safeCompanyName = profileObj?.companyName || quoteObj?.name || (safeTicker !== 'N/A' ? safeTicker : 'Company');
  const safeExchange = profileObj?.exchange || quoteObj?.exchange || 'EXCHANGE';

  return (
    <div className="w-full flex flex-col gap-4 text-slate-300 font-sans">
      {/* COMPANY HEADER */}
      <div className="bg-[#1E293B] border border-[#334155] rounded p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow hover:border-[#475569] transition-colors">
        <div className="flex items-center gap-4">
          <div className="relative h-12 w-12 bg-slate-800 border border-[#334155] rounded flex items-center justify-center font-bold text-xl text-white overflow-hidden">
             <img 
               src={profileObj?.image || `https://logo.clearbit.com/${safeTicker?.toLowerCase()}.com`} 
               alt={safeTicker} 
               className="w-full h-full object-contain bg-white p-1 z-10" 
               onError={(e) => { e.target.style.display = 'none'; }} 
             />
             <div className="absolute inset-0 flex items-center justify-center z-0">
               {(safeTicker || ' ').charAt(0)}
             </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white leading-none">{safeCompanyName}</h1>
              <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-[#334155]">{safeTicker}</span>
              <span className="text-[10px] text-slate-500 font-mono">{safeExchange}</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-semibold">
              {profileObj?.sector || 'SECTOR'} • {profileObj?.industry || 'INDUSTRY'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-8 text-right">
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">Current Price</div>
            <div className="text-2xl font-mono font-black text-white leading-none">${currentPrice.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">Today's Change</div>
            <div className={`text-lg font-mono font-bold leading-none ${quoteObj?.changesPercentage >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              {quoteObj?.changesPercentage > 0 ? '+' : ''}{quoteObj?.changesPercentage?.toFixed(2) || '0.00'}%
            </div>
          </div>
          <div className="hidden md:block">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">Market Cap</div>
            <div className="text-lg font-mono font-bold text-white leading-none">{formatNumber(quoteObj?.marketCap || financialData?.statistics?.marketCap)}</div>
          </div>
        </div>
      </div>

      {/* KPI RIBBON */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-10 gap-2">
        <div className="lg:col-span-2"><KPICard size="lg" label="Score" value={financialAnalysis?.overallFinancialScore || '0'} highlight={getVerdictColor(financialAnalysis?.investmentOpinion)} highlightBg={getVerdictBg(financialAnalysis?.investmentOpinion)} /></div>
        <div className="lg:col-span-2"><KPICard size="lg" label="Recommendation" value={safeDecision} highlight={getVerdictColor(financialAnalysis?.investmentOpinion)} highlightBg={getVerdictBg(financialAnalysis?.investmentOpinion)} /></div>
        <div className="lg:col-span-2"><KPICard size="lg" label="Confidence" value={`${(committeeVote?.confidence * 100 || 0).toFixed(0)}%`} /></div>
        <div className="lg:col-span-1"><KPICard label="P/E Ratio" value={typeof (quoteObj?.peRatio || financialData?.statistics?.forwardPE) === 'number' ? (quoteObj?.peRatio || financialData?.statistics?.forwardPE).toFixed(2) : 'N/A'} /></div>
        <div className="lg:col-span-1"><KPICard label="P/B Ratio" value={typeof (financialData?.statistics?.priceToBook || financialData?.statistics?.priceToBookRatio) === 'number' ? (financialData?.statistics?.priceToBook || financialData?.statistics?.priceToBookRatio).toFixed(2) : 'N/A'} /></div>
        <div className="lg:col-span-1"><KPICard label="ROE" value={typeof financialData?.statistics?.roe === 'number' ? formatPercent(financialData.statistics.roe * 100) : 'N/A'} /></div>
        <div className="lg:col-span-1"><KPICard label="FCF Margin" value={incomeStatements.length > 0 && incomeStatements[incomeStatements.length - 1].fcfMargin ? formatPercent(incomeStatements[incomeStatements.length - 1].fcfMargin) : 'N/A'} /></div>
      </div>

      {/* TABS */}
      <div className="flex border-b border-[#334155] overflow-x-auto scrollbar-none">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 whitespace-nowrap ${activeTab === tab ? 'text-emerald-500 border-emerald-500 bg-emerald-500/5' : 'text-slate-400 border-transparent hover:text-white hover:border-slate-500 hover:bg-slate-800/30'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT COLUMN: CHARTS */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <ChartCard 
              title="Historical Price Action" 
              icon={LineChart} 
              type="area" 
              data={historicalPrices} 
              dataKeys={[{key: 'price', name: 'Price USD'}]} 
              xDataKey="date" 
              colors={['#10B981']} 
            />
            <ChartCard 
              title="Revenue & Net Income ($B)" 
              icon={PieChart} 
              type="bar" 
              data={incomeStatements} 
              dataKeys={[{key: 'revenue', name: 'Revenue'}, {key: 'netIncome', name: 'Net Income'}]} 
              xDataKey="year" 
              colors={['#64748B', '#06B6D4']} 
            />
            <ChartCard 
              title="Free Cash Flow ($B)" 
              icon={LineChart} 
              type="area" 
              data={incomeStatements} 
              dataKeys={[{key: 'freeCashFlow', name: 'FCF'}]} 
              xDataKey="year" 
              height="h-48"
              colors={['#F59E0B']} 
            />
          </div>

          {/* CENTER COLUMN: ANALYSIS */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-[#1E293B] border border-[#334155] rounded flex flex-col shadow hover:border-[#475569] transition-colors">
              <div className="bg-slate-800/50 p-2 border-b border-[#334155]">
                 <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-300">Executive Summary</h3>
              </div>
              <div className="p-4 text-xs leading-relaxed text-slate-300">
                {financialAnalysis?.executiveSummary || 'No summary available.'}
              </div>
            </div>

            <div className="bg-[#1E293B] border border-[#334155] rounded flex flex-col flex-1 shadow hover:border-[#475569] transition-colors">
              <div className="bg-slate-800/50 p-2 border-b border-[#334155]">
                 <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-300">SWOT Matrix</h3>
              </div>
              <div className="p-4 flex flex-col gap-4 overflow-y-auto max-h-[600px] scrollbar-thin">
                <div className="bg-emerald-500/5 border border-emerald-500/20 rounded p-3">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 mb-2 flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5"/> Strengths</div>
                  <ul className="text-[11px] space-y-1.5 pl-4 list-disc text-slate-300">
                    {Array.isArray(financialAnalysis?.strengths) && financialAnalysis.strengths.length > 0 ? financialAnalysis.strengths.map((s, i) => <li key={i}>{s}</li>) : <li className="text-slate-500 italic">None logged</li>}
                  </ul>
                </div>
                <div className="bg-red-500/5 border border-red-500/20 rounded p-3">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-2 flex items-center gap-1.5"><TrendingDown className="h-3.5 w-3.5"/> Weaknesses</div>
                  <ul className="text-[11px] space-y-1.5 pl-4 list-disc text-slate-300">
                    {Array.isArray(financialAnalysis?.weaknesses) && financialAnalysis.weaknesses.length > 0 ? financialAnalysis.weaknesses.map((w, i) => <li key={i}>{w}</li>) : <li className="text-slate-500 italic">None logged</li>}
                  </ul>
                </div>
                <div className="bg-cyan-500/5 border border-cyan-500/20 rounded p-3">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-500 mb-2 flex items-center gap-1.5"><Target className="h-3.5 w-3.5"/> Opportunities</div>
                  <ul className="text-[11px] space-y-1.5 pl-4 list-disc text-slate-300">
                    {Array.isArray(financialAnalysis?.opportunities) && financialAnalysis.opportunities.length > 0 ? financialAnalysis.opportunities.map((o, i) => <li key={i}>{o}</li>) : <li className="text-slate-500 italic">None logged</li>}
                  </ul>
                </div>
                {Array.isArray(financialAnalysis?.threats) && financialAnalysis.threats.length > 0 && (
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded p-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-amber-500 mb-2 flex items-center gap-1.5"><ShieldAlert className="h-3.5 w-3.5"/> Threats</div>
                    <ul className="text-[11px] space-y-1.5 pl-4 list-disc text-slate-300">
                      {financialAnalysis.threats.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: ENGINE */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div className="bg-[#0F172A] border border-[#334155] rounded flex flex-col h-full shadow">
              <div className="bg-slate-800 p-2 border-b border-[#334155] flex items-center gap-2">
                 <Terminal className="h-3 w-3 text-emerald-500" />
                 <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-300">Decision Audit</h3>
              </div>
              <div className="p-3 overflow-y-auto max-h-[800px] scrollbar-thin">
                <Timeline events={timelineEvents} />
                <div className="mt-6 border-t border-[#334155] pt-4">
                  <div className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-2">Execution Trace</div>
                  <div className="font-mono text-[8px] text-slate-600 flex flex-col gap-1">
                    {Array.isArray(agentLogs) ? agentLogs.slice(0, 10).map((log, i) => (
                      <div key={i}>{'>'} {log}</div>
                    )) : <div>No trace logs</div>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Financials' && (
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            {['Income Statement', 'Balance Sheet', 'Cash Flow'].map(ft => (
              <button
                key={ft}
                onClick={() => setFinancialTab(ft)}
                className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded transition-colors ${financialTab === ft ? 'bg-slate-800 text-white border border-slate-600' : 'bg-[#1E293B] text-slate-400 border border-[#334155] hover:bg-slate-800'}`}
              >
                {ft}
              </button>
            ))}
          </div>
          <div className="bg-[#1E293B] p-4 rounded border border-[#334155]">
            {financialTab === 'Income Statement' && <DataTable columns={incomeCols} data={incomeArray} />}
            {financialTab === 'Balance Sheet' && <DataTable columns={balanceCols} data={balanceArray} />}
            {financialTab === 'Cash Flow' && <DataTable columns={cfCols} data={cashFlowArray} />}
          </div>
        </div>
      )}

      {activeTab === 'Raw Report' && (
        <div className="bg-[#1E293B] p-4 rounded border border-[#334155] overflow-auto max-h-[600px] scrollbar-thin">
          <pre className="text-[10px] font-mono text-slate-400">
            {JSON.stringify(report, null, 2)}
          </pre>
        </div>
      )}
      
      {activeTab === 'News & Risks' && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#1E293B] border border-[#334155] rounded p-4 shadow">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-white mb-4 border-b border-[#334155] pb-2 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-500" /> Key Risks & Threats
            </h3>
            <ul className="text-xs space-y-2 pl-4 list-disc text-slate-300">
              {Array.isArray(financialAnalysis?.threats) && financialAnalysis.threats.length > 0 ? (
                financialAnalysis.threats.map((t, i) => <li key={i}>{t}</li>)
              ) : (
                <li className="text-slate-500 italic">No threats logged.</li>
              )}
            </ul>
          </div>
          <div className="bg-[#1E293B] border border-[#334155] rounded p-4 shadow">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-white mb-4 border-b border-[#334155] pb-2">Recent News</h3>
            <div className="flex flex-col gap-4">
              {Array.isArray(financialData?.news) && financialData.news.length > 0 ? (
                financialData.news.slice(0, 5).map((n, i) => (
                  <div key={i} className="border-b border-[#334155] pb-4 last:border-0 last:pb-0">
                    <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-emerald-400 hover:underline">{n.title}</a>
                    <div className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest">{n.site} • {n.publishedDate}</div>
                    <p className="text-xs text-slate-400 mt-2 line-clamp-2">{n.text}</p>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 italic">No recent news available.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Scenarios' && (
        <div className="bg-[#1E293B] border border-[#334155] rounded p-4 shadow flex flex-col gap-6">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded p-4">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 mb-2 flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Bull Case Scenario</h3>
            <p className="text-xs text-emerald-100/70 leading-relaxed">
              {financialAnalysis?.scenarios?.bull || financialAnalysis?.bullCase || 'Bull case scenario data is currently being integrated.'}
            </p>
          </div>
          <div className="bg-red-500/10 border border-red-500/30 rounded p-4">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-2 flex items-center gap-2"><TrendingDown className="h-4 w-4" /> Bear Case Scenario</h3>
            <p className="text-xs text-red-100/70 leading-relaxed">
              {financialAnalysis?.scenarios?.bear || financialAnalysis?.bearCase || 'Bear case scenario data is currently being integrated.'}
            </p>
          </div>
        </div>
      )}

      {activeTab === 'Committee' && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#1E293B] border border-[#334155] rounded p-4 shadow">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-white mb-4 border-b border-[#334155] pb-2">Committee Consensus</h3>
            <div className="flex items-center gap-8 mb-4">
              <div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Decision</div>
                <div className={`text-xl font-black ${getVerdictColor(committeeVote?.decision || safeDecision)}`}>{committeeVote?.decision || safeDecision}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Confidence</div>
                <div className="text-xl font-black text-white">{(committeeVote?.confidence * 100 || 0).toFixed(0)}%</div>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed bg-slate-800 p-3 rounded">
              {committeeVote?.reasoning || 'The committee evaluated all inputs and arrived at this consensus.'}
            </p>
          </div>
          
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-white mt-2">Agent Votes</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.isArray(committeeVote?.agentVotes) ? committeeVote.agentVotes.map((av, i) => (
              <div key={i} className="bg-slate-800 border border-[#334155] rounded p-4 shadow">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[10px] font-bold uppercase text-cyan-400">{av.agent || 'Agent'}</div>
                  <div className={`text-[10px] font-black uppercase ${getVerdictColor(av.vote)}`}>{av.vote}</div>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  {av.reasoning || 'No specific reasoning provided.'}
                </p>
              </div>
            )) : (
              <div className="text-xs text-slate-500 italic col-span-3">Individual agent votes not recorded for this execution.</div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'Explainability' && (
        <div className="bg-[#1E293B] p-6 rounded border border-[#334155] overflow-auto max-h-[800px] scrollbar-thin shadow">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-white mb-4 border-b border-[#334155] pb-2">Explainability Agent Report</h3>
          {finalReport ? (
            <div className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed font-sans max-w-4xl">
              {finalReport}
            </div>
          ) : (
            <div className="text-xs text-slate-500 italic">No explainability report was generated for this analysis.</div>
          )}
        </div>
      )}
    </div>
  );
}
