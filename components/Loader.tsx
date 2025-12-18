
import React from 'react';

interface LoaderProps {
    isProMode?: boolean;
}

export const Loader: React.FC<LoaderProps> = ({ isProMode = false }) => {
  const borderColor = isProMode ? "border-[#272B30] border-t-[#0A84FF]" : "border-slate-200 border-t-indigo-600";
  
  return (
    <div className="flex justify-center items-center p-10">
      <div className={`w-12 h-12 border-4 rounded-full animate-spin ${borderColor}`}></div>
    </div>
  );
};
