
import React, { useId } from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: string[];
  isDarkMode?: boolean;
}

export const Select: React.FC<SelectProps> = ({ label, options, isDarkMode = false, className = "", ...props }) => {
  const id = useId();
  
  const labelClass = isDarkMode ? "text-[#9AA4B2] text-[12px] font-bold uppercase tracking-widest" : "text-slate-700 text-sm font-medium";
  
  // Consistency: White for light mode, deep blue-charcoal for dark mode as requested
  const selectClass = isDarkMode 
    ? "bg-[#111315] border-[#272B30] text-white focus:ring-[#0A84FF] focus:border-[#0A84FF] rounded text-[16px] hover:border-[#0A84FF]/50" 
    : "bg-white border-slate-300 text-slate-900 focus:ring-indigo-500 focus:border-indigo-500 rounded-md hover:border-slate-400";

  return (
    <div className={className}>
      <label htmlFor={id} className={`block mb-2 ${labelClass}`}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          required
          className={`appearance-none block w-full px-4 py-3 pr-10 border shadow-sm focus:outline-none focus:ring-1 transition-all duration-200 ${selectClass}`}
          {...props}
        >
          <option value="" disabled>
            Select {label}...
          </option>
          {options.map((option) => (
            <option key={option} value={option} className={isDarkMode ? 'bg-[#111315]' : 'bg-white'}>
              {option}
            </option>
          ))}
        </select>
        <div className={`pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 ${isDarkMode ? 'text-[#0A84FF]' : 'text-slate-500'}`}>
          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
          </svg>
        </div>
      </div>
    </div>
  );
};
