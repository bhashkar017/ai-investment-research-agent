import React, { useState, useEffect, useRef } from 'react';
import ReportView from '../components/ReportView';
import SkeletonLoader from '../components/dashboard/SkeletonLoader';
import { useResearch } from '../hooks/useResearch';
import { Search, AlertCircle, RefreshCw, Loader2, Terminal, Briefcase, Activity } from 'lucide-react';
import { researchService } from '../services/api';

const searchCache = new Map();

export default function Research() {
  const { activeReport, loading, error, analyzeCompany, resetResearch } = useResearch();
  
  const reportTicker = activeReport?.ticker;

  const [searchTerm, setSearchTerm] = useState('');
  const [researchGoal, setResearchGoal] = useState('');
  
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searchError, setSearchError] = useState(null);
  const [validationError, setValidationError] = useState('');

  const [recentSearches, setRecentSearches] = useState(() => {
    const saved = localStorage.getItem('recent_searches');
    return saved ? JSON.parse(saved) : ['AAPL', 'MSFT', 'TSLA', 'JPM', 'NVDA'];
  });

  const dropdownRef = useRef(null);
  const debounceTimer = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addRecentSearch = (ticker) => {
    setRecentSearches(prev => {
      const updated = [ticker, ...prev.filter(t => t !== ticker)].slice(0, 5);
      localStorage.setItem('recent_searches', JSON.stringify(updated));
      return updated;
    });
  };

  const performSearch = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    if (searchCache.has(query.toLowerCase())) {
      setSearchResults(searchCache.get(query.toLowerCase()));
      setIsSearching(false);
      return;
    }

    try {
      setSearchError(null);
      const results = await researchService.search(query);
      
      // Deduplicate by symbol and prefer major exchanges
      const deduped = [];
      const seen = new Set();
      
      const sorted = [...results].sort((a, b) => {
        const isAMajor = ['NASDAQ', 'NYSE'].includes(a.exchange);
        const isBMajor = ['NASDAQ', 'NYSE'].includes(b.exchange);
        if (isAMajor && !isBMajor) return -1;
        if (!isAMajor && isBMajor) return 1;
        return 0;
      });

      for (const item of sorted) {
        if (!seen.has(item.symbol)) {
          seen.add(item.symbol);
          deduped.push(item);
        }
      }

      searchCache.set(query.toLowerCase(), deduped);
      setSearchResults(deduped);
    } catch (err) {
      setSearchError('Failed to fetch companies');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    setSelectedCompany(null);
    setValidationError('');
    setShowDropdown(true);
    setActiveIndex(-1);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (val.trim().length > 0) {
      setIsSearching(true);
      debounceTimer.current = setTimeout(() => {
        performSearch(val.trim());
      }, 300);
    } else {
      setIsSearching(false);
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  const handleSelectCompany = (company) => {
    setSelectedCompany(company);
    setSearchTerm(`${company.name} (${company.symbol})`);
    setShowDropdown(false);
    setActiveIndex(-1);
    setValidationError('');
  };

  const handleKeyDown = (e) => {
    if (!showDropdown) return;
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev < searchResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter' && activeIndex >= 0 && searchResults.length > 0) {
      e.preventDefault();
      handleSelectCompany(searchResults[activeIndex]);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');
    let queryTicker = '';
    
    if (selectedCompany) {
      queryTicker = selectedCompany.symbol;
    } else if (/^[A-Za-z]{1,5}(\.[A-Za-z]{1,2})?$/.test(searchTerm.trim())) {
      queryTicker = searchTerm.trim().toUpperCase();
    } else {
      setValidationError("Please select a company from the list.");
      return;
    }

    addRecentSearch(queryTicker);
    analyzeCompany(queryTicker, researchGoal);
  };

  const handleQuickSearch = (ticker) => {
    setSearchTerm(ticker);
    setSelectedCompany(null);
    setValidationError('');
    addRecentSearch(ticker);
    analyzeCompany(ticker, 'Perform thorough investment research and valuation analysis.');
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row w-full pt-[48px] bg-[#0F172A] min-h-screen text-slate-300 font-sans">
      
      {/* LEFT SIDEBAR: Search Workspace */}
      <div className="w-full lg:w-72 bg-[#1E293B] border-r border-[#334155] p-4 flex flex-col shrink-0 z-20">
        <div className="flex items-center gap-2 mb-6">
          <Terminal className="h-4 w-4 text-emerald-500" />
          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Workspace</span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="relative" ref={dropdownRef}>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Company / Ticker</div>
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="e.g. AAPL"
                value={searchTerm}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onFocus={() => { if (searchTerm.trim()) setShowDropdown(true); }}
                className="w-full h-8 bg-[#0F172A] border border-[#334155] rounded pl-8 pr-8 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                required
              />
              {isSearching && (
                <div className="absolute right-2.5 top-2">
                  <Loader2 className="h-3.5 w-3.5 text-slate-500 animate-spin" />
                </div>
              )}
            </div>

            {/* Dropdown */}
            {showDropdown && (searchTerm.trim().length > 0) && (
              <div className="absolute z-50 w-full mt-1 bg-[#1E293B] border border-[#334155] rounded shadow-2xl overflow-hidden max-h-60 overflow-y-auto scrollbar-thin">
                {isSearching && searchResults.length === 0 ? (
                  <div className="p-2 text-[10px] text-slate-500 text-center flex items-center justify-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" /> Fetching...
                  </div>
                ) : searchError ? (
                  <div className="p-2 text-[10px] text-red-500 text-center">{searchError}</div>
                ) : searchResults.length > 0 ? (
                  <ul className="py-1">
                    {searchResults.map((company, index) => (
                      <li 
                        key={`${company.symbol}-${index}`}
                        onClick={() => handleSelectCompany(company)}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`px-3 py-1.5 cursor-pointer flex flex-col gap-0.5 ${activeIndex === index ? 'bg-slate-800' : 'hover:bg-slate-800'}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-white truncate pr-2">{company.name}</span>
                          <span className="text-[9px] font-mono font-bold text-emerald-400 shrink-0">{company.symbol}</span>
                        </div>
                        <div className="text-[8px] text-slate-500 uppercase tracking-widest">{company.exchange || 'N/A'} • {company.type || 'EQ'}</div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-2 text-[10px] text-slate-500 text-center">No matches</div>
                )}
              </div>
            )}
          </div>

          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Objective</div>
            <textarea
              placeholder="Analysis parameters..."
              value={researchGoal}
              onChange={(e) => setResearchGoal(e.target.value)}
              className="w-full h-16 bg-[#0F172A] border border-[#334155] rounded p-2 text-[11px] text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 resize-none scrollbar-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-8 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-widest rounded transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />}
            Analyze Company
          </button>
          
          {(error || validationError) && (
            <div className="bg-red-500/10 border border-red-500/20 rounded p-2 flex gap-2 text-left items-start mt-2">
              <AlertCircle className="h-3 w-3 text-red-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-[9px] font-bold text-red-500 uppercase tracking-wider leading-tight">Error</h4>
                <p className="text-[9px] text-slate-300 mt-0.5 leading-tight">{error || validationError}</p>
              </div>
            </div>
          )}
        </form>

        <div className="mt-8">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 border-b border-[#334155] pb-2">Recent Searches</div>
          <div className="flex flex-col gap-1">
            {recentSearches.map(ticker => (
              <button
                key={ticker}
                onClick={() => handleQuickSearch(ticker)}
                className={`w-full text-left px-2 py-1.5 rounded transition-colors flex items-center justify-between group ${
                  activeReport && reportTicker === ticker ? 'bg-slate-800 border border-slate-700' : 'hover:bg-slate-800 border border-transparent'
                }`}
              >
                <span className={`text-[11px] font-mono font-bold ${activeReport && reportTicker === ticker ? 'text-emerald-400' : 'text-slate-300 group-hover:text-emerald-400'}`}>{ticker}</span>
                <span className="text-[8px] text-slate-500 uppercase opacity-0 group-hover:opacity-100 transition-opacity">Run</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 overflow-x-hidden flex flex-col relative min-h-[calc(100vh-48px)]">
        
        {loading && (
          <div className="p-4 sm:p-6 lg:p-8 w-full max-w-[1600px] mx-auto">
            <div className="flex items-center gap-2 text-[10px] text-emerald-500 font-mono font-bold uppercase mb-4 animate-pulse">
              <Loader2 className="h-3 w-3 animate-spin" /> Compiling Terminal Data...
            </div>
            <SkeletonLoader />
          </div>
        )}

        {!loading && !activeReport && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9IiMzMzQxNTUiLz48L3N2Zz4=')]">
            <div className="bg-[#1E293B] border border-[#334155] p-6 rounded-xl shadow-2xl flex flex-col items-center max-w-sm w-full backdrop-blur-sm">
              <div className="h-12 w-12 bg-slate-800 border border-[#334155] rounded-full flex items-center justify-center mb-4">
                <Briefcase className="h-5 w-5 text-emerald-500" />
              </div>
              <h2 className="text-sm font-bold text-white mb-2 uppercase tracking-widest">Terminal Ready</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Search a company to begin deterministic investment analysis.
              </p>
            </div>
          </div>
        )}

        {!loading && activeReport && (
          <div className="flex flex-col w-full">
            <div className="bg-[#1E293B] border-b border-[#334155] py-2 sticky top-0 z-30">
              <div className="px-4 sm:px-6 lg:px-8 flex justify-between items-center w-full max-w-[1600px] mx-auto">
                <div className="flex items-center gap-2 text-[10px] text-emerald-500 font-mono font-bold uppercase">
                  <Activity className="h-3 w-3" /> Report Compiled
                </div>
                <button
                  onClick={resetResearch}
                  className="flex items-center gap-1.5 text-[10px] text-slate-400 hover:text-white font-bold uppercase transition bg-slate-800 border border-slate-700 hover:border-slate-500 px-2 py-1 rounded"
                >
                  <RefreshCw className="h-3 w-3" />
                  Clear Workspace
                </button>
              </div>
            </div>
            <div className="w-full px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] mx-auto">
              <ReportView report={activeReport} />
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
