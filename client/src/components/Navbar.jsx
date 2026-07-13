import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Menu, X, ChevronRight } from 'lucide-react';

const MarketRibbon = () => {
  const indices = [
    { name: 'S&P 500', value: '5,123.41', change: '+1.2%', up: true },
    { name: 'NASDAQ', value: '16,234.12', change: '+1.5%', up: true },
    { name: 'DOW JONES', value: '38,714.22', change: '-0.2%', up: false },
    { name: 'GOLD', value: '2,150.10', change: '+0.8%', up: true },
    { name: 'OIL (WTI)', value: '78.45', change: '-1.1%', up: false },
    { name: 'BTC/USD', value: '68,230.00', change: '+4.2%', up: true },
    { name: 'USD/INR', value: '82.90', change: '+0.1%', up: true },
  ];

  return (
    <div className="w-full bg-[#0F172A] border-b border-[#334155] h-8 flex items-center overflow-hidden whitespace-nowrap">
      <div className="flex animate-[scroll_40s_linear_infinite] hover:[animation-play-state:paused] items-center text-[10px] font-mono tracking-wider">
        {[...indices, ...indices, ...indices].map((idx, i) => (
          <div key={i} className="flex items-center mx-4">
            <span className="text-slate-400 font-bold mr-2">{idx.name}</span>
            <span className="text-white mr-2">{idx.value}</span>
            <span className={idx.up ? 'text-emerald-500' : 'text-red-500'}>{idx.change}</span>
          </div>
        ))}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.33%); }
        }
      `}} />
    </div>
  );
};

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Research', path: '/research' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
    { name: 'Feedback', path: '/feedback' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="fixed top-0 inset-x-0 z-50 flex flex-col w-full">
      <MarketRibbon />
      <nav className="w-full bg-[#0F172A] border-b border-[#334155]">
        <div className="px-4 sm:px-6 lg:px-8 w-full">
          <div className="flex h-12 items-center justify-between">
            {/* Left side */}
            <div className="flex items-center gap-6">
              {/* Logo removed as requested */}
              
              <div className="hidden md:flex items-center gap-1 h-6">
                {navLinks.map((link) => (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${isActive(link.path) ? 'bg-[#1E293B] text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Side */}
            <div className="hidden md:flex items-center gap-4">
              <Link to="/research" className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600/10 text-emerald-500 border border-emerald-600/20 rounded hover:bg-emerald-600/20 text-xs font-bold uppercase tracking-wider transition-colors">
                Start Research
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="text-slate-400 hover:text-white p-1"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0F172A] border-b border-[#334155] w-full absolute left-0 top-full">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded text-sm font-semibold ${isActive(link.path) ? 'bg-[#1E293B] text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
