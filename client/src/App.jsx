import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Lazy Loaded Pages
const Home = lazy(() => import('./pages/Home'));
const Research = lazy(() => import('./pages/Research'));
const About = lazy(() => import('./pages/About'));
const Feedback = lazy(() => import('./pages/Feedback'));
const Contact = lazy(() => import('./pages/Contact'));

function App() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0F172A] text-slate-100 font-sans selection:bg-emerald-600/30 selection:text-emerald-200 antialiased overflow-x-hidden">
      {/* Background decoration elements */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(37,99,235,0.06),transparent_40%)] pointer-events-none" />
      <div className="absolute inset-x-0 top-32 h-[1px] bg-gradient-to-r from-transparent via-zinc-800/80 to-transparent pointer-events-none" />

      <Navbar />

      <main className="flex-1 flex flex-col relative z-10 w-full">
        <Suspense fallback={
          <div className="flex-1 flex items-center justify-center min-h-[50vh]">
            <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full"></div>
          </div>
        }>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/research" element={<Research />} />
            <Route path="/about" element={<About />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}

export default App;
