
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
  isProMode?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  isProMode = false, 
  className = "", 
  ...props 
}) => {
  // Base classes for structure
  const baseClasses = "py-3 px-6 focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
  
  // Dynamic styling based on mode and variant
  let variantClasses = "";
  let roundedClass = isProMode ? "rounded" : "rounded-md";
  let fontClass = isProMode ? "font-medium tracking-wide text-[15px]" : "font-bold";

  if (isProMode) {
      // Dark Mode Style
      if (variant === 'primary') {
          variantClasses = "bg-[#0A84FF] text-white hover:bg-[#2D72FE] focus:ring-[#0A84FF]";
      } else {
          variantClasses = "bg-transparent text-white border border-[#272B30] hover:border-[#3A3F45] focus:ring-gray-500";
      }
  } else {
      // Standard Style
      if (variant === 'primary') {
          variantClasses = "bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500";
      } else {
          variantClasses = "bg-slate-200 text-slate-700 hover:bg-slate-300 focus:ring-slate-400";
      }
  }
  
  const widthClass = fullWidth ? "w-full" : "";

  return (
    <button className={`${baseClasses} ${variantClasses} ${roundedClass} ${fontClass} ${widthClass} ${className}`} {...props}>
      {children}
    </button>
  );
};
