
import React from 'react';

interface LogoProps {
    className?: string;
    lightMode?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className = "", lightMode = false }) => (
  <div className={`flex flex-col items-center ${className}`}>
    <div className="flex items-baseline font-black tracking-tighter leading-none mb-2">
        <span className={`text-6xl ${lightMode ? 'text-indigo-400' : 'text-pink-400'}`}>6</span>
        <span className={`text-7xl ${lightMode ? 'text-indigo-500' : 'text-purple-400'} -ml-1`}>7</span>
        <span className={`text-8xl ${lightMode ? 'text-indigo-600' : 'text-blue-400'} -ml-1`}>8</span>
    </div>
    <h1 className={`text-2xl font-bold tracking-wide uppercase ${lightMode ? 'text-slate-800' : 'text-white'}`}>
      Maths
    </h1>
  </div>
);
