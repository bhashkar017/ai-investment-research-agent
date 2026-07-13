import React from 'react';
import { motion } from 'framer-motion';
import { Mail, Github, Linkedin, ExternalLink, MapPin } from 'lucide-react';

const ContactCard = ({ icon: Icon, title, value, link, delay }) => (
  <motion.a
    href={link}
    target="_blank"
    rel="noreferrer"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    className="bg-zinc-900/40 backdrop-blur-sm border border-zinc-800/80 rounded-3xl p-8 flex flex-col items-center justify-center text-center hover:border-blue-500/50 hover:bg-zinc-900/80 transition-all group shadow-xl"
  >
    <div className="h-16 w-16 bg-blue-500/10 border border-blue-500/20 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-blue-500/20 transition-all">
      <Icon className="h-8 w-8 text-blue-400 group-hover:text-blue-300 transition-colors" />
    </div>
    <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest mb-2">{title}</h3>
    <p className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{value}</p>
  </motion.a>
);

export default function Contact() {
  return (
    <div className="min-h-[80vh] w-full pt-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-16"
      >
        <h1 className="text-4xl md:text-5xl font-black text-white mb-6 tracking-tight">Get in Touch</h1>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          I am currently open to software engineering opportunities and collaborations. Feel free to reach out through any of the channels below.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        <ContactCard 
          icon={Mail} 
          title="Email" 
          value="anandbhashkar2005@gmail.com" 
          link="mailto:anandbhashkar2005@gmail.com" 
          delay={0.1} 
        />
        <ContactCard 
          icon={Linkedin} 
          title="LinkedIn" 
          value="in/bhashkar017" 
          link="https://www.linkedin.com/in/bhashkar017/" 
          delay={0.2} 
        />
        <ContactCard 
          icon={Github} 
          title="GitHub" 
          value="bhashkar017" 
          link="https://github.com/bhashkar017" 
          delay={0.3} 
        />
        <ContactCard 
          icon={ExternalLink} 
          title="Portfolio" 
          value="View Portfolio" 
          link="https://bhashkar017.github.io/personal_portfolio/" 
          delay={0.4} 
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="bg-zinc-900/40 backdrop-blur-sm border border-zinc-800/80 rounded-3xl p-8 flex items-center justify-center gap-4 text-zinc-400 shadow-xl"
      >
        <MapPin className="h-6 w-6 text-zinc-500" />
        <span className="text-lg font-medium text-zinc-300">Available for remote and on-site opportunities</span>
      </motion.div>
    </div>
  );
}
