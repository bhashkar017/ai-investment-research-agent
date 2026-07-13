import React from 'react';
import { Github, Linkedin, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="w-full border-t border-[#334155] bg-[#0F172A] py-8 mt-auto relative z-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <h3 className="text-sm font-bold text-white tracking-tight">BHASHKAR ANAND</h3>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">AI Product Developer</p>
            <p className="text-[10px] text-slate-500 tracking-wider">anandbhashkar2005@gmail.com | 6299215502</p>
          </div>
          
          <div className="flex items-center gap-6 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {/* Nav links moved to Navbar */}
          </div>

          <div className="flex items-center gap-4">
            <a href="https://github.com/bhashkar017" target="_blank" rel="noreferrer" className="text-slate-500 hover:text-white transition-colors">
              <Github className="h-4 w-4" />
            </a>
            <a href="https://www.linkedin.com/in/bhashkar017/" target="_blank" rel="noreferrer" className="text-slate-500 hover:text-white transition-colors">
              <Linkedin className="h-4 w-4" />
            </a>
            <a href="https://bhashkar017.github.io/personal_portfolio/" target="_blank" rel="noreferrer" className="text-slate-500 hover:text-white transition-colors">
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
        
        <div className="mt-8 pt-6 border-t border-[#334155] flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] uppercase font-bold text-slate-600 tracking-wider">
          <span>© {new Date().getFullYear()} Bhashkar Anand. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span>Deterministic MVIA Architecture</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
