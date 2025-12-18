
import React from 'react';

interface HeaderProps {
    isDarkMode?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ isDarkMode = false }) => {
  return (
    <header className="text-center mb-8 pt-2">
      <div className="flex justify-center items-center gap-3">
        <div className={`font-bold tracking-tighter flex items-center gap-1 ${isDarkMode ? 'text-white text-[24px]' : 'text-slate-700 text-2xl'}`}>
             <span className={isDarkMode ? "text-[24px] mr-2" : "text-3xl mr-1"}>📐</span> 
             <span>Maths</span>
             <span className="flex items-baseline">
                {isDarkMode ? (
                    <span className="text-[#0A84FF]">678</span>
                ) : (
                    <>
                        <span className="text-pink-400">6</span>
                        <span className="text-purple-400">7</span>
                        <span className="text-blue-400">8</span>
                    </>
                )}
             </span>
        </div>
      </div>
      <p className={`text-[14px] mt-1 tracking-wide ${isDarkMode ? 'text-[#6C7A89] font-normal' : 'text-slate-500'}`}>
          {isDarkMode ? 'Advanced Learning Interface' : 'Standard School Curriculum'}
      </p>
    </header>
  );
};
