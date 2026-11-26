import React from "react";
import mcdLogo from "../assets/mcd_logo.jpg";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  textClassName?: string;
}

export const Logo: React.FC<LogoProps> = ({
  className = "",
  size = "md",
  showText = true,
  textClassName = ""
}) => {
  const sizeMap = {
    sm: "w-8 h-8",
    md: "w-11 h-11",
    lg: "w-16 h-16",
    xl: "w-24 h-24"
  };

  const textMap = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-4xl"
  };

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <img
        src={mcdLogo}
        alt="MCD 311 Official Logo"
        className={`${sizeMap[size]} object-contain drop-shadow-md rounded-full bg-white p-0.5 border border-amber-300 transition-transform hover:scale-105`}
      />
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 leading-none">
            <span
              className={`font-black tracking-tight text-[#0B4F8A] dark:text-white ${textMap[size]} ${textClassName}`}
            >
              MCD <span className="text-amber-500">311</span>
            </span>
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#0B4F8A] text-white border border-blue-400">
              FIC CITY
            </span>
          </div>
          <span className="text-[10px] text-slate-600 dark:text-slate-300 font-bold tracking-tight mt-0.5">
            दिल्ली नगर निगम • Municipal Corporation of Delhi
          </span>
        </div>
      )}
    </div>
  );
};
