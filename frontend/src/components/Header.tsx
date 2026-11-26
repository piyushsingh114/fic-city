import React, { useState } from "react";
import { Shield, Smartphone, Monitor, UserCheck, PhoneCall, Globe2, LogIn, LogOut } from "lucide-react";
import { UserRole } from "../types";
import mcdLogo from "../assets/mcd_logo.jpg";

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  isMobileFrame: boolean;
  onToggleFrame: () => void;
  language: "en" | "hi";
  onToggleLanguage: () => void;
  onOpenLogin?: () => void;
  userSession?: { name: string; role: string; id: string } | null;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  isMobileFrame,
  onToggleFrame,
  language,
  onToggleLanguage,
  onOpenLogin,
  userSession,
  onLogout
}) => {
  const [textScale, setTextScale] = useState<number>(1);

  const applyTextScale = (scale: number) => {
    setTextScale(scale);
    document.documentElement.style.setProperty("--text-scale", scale.toString());
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0072CE] text-white border-b border-[#005bb5] shadow-md transition-all">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand with Official MCD Emblem */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-white p-0.5 shadow-md flex items-center justify-center shrink-0 border border-amber-300">
            <img
              src={mcdLogo}
              alt="MCD Emblem"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-xl tracking-tight text-white flex items-center">
                MCD <span className="text-amber-300 ml-1">311</span>
              </span>
              <span className="text-[10px] uppercase font-black tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30">
                Fic City
              </span>
            </div>
            <p className="text-[10px] text-blue-100 hidden sm:block font-medium">
              {language === "hi"
                ? "दिल्ली नगर निगम • नागरिक सेवा पोर्टल"
                : "Municipal Corporation of Delhi • Civic 311"}
            </p>
          </div>
        </div>

        {/* Center: Role Switcher */}
        <div className="flex items-center bg-[#005bb5] p-1 rounded-xl border border-white/20 text-xs font-semibold">
          <button
            onClick={() => onRoleChange("CITIZEN")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentRole === "CITIZEN"
                ? "bg-white text-[#0072CE] shadow-sm font-black"
                : "text-blue-100 hover:text-white hover:bg-white/10"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
            <span>{language === "hi" ? "नागरिक ऐप" : "Citizen App"}</span>
          </button>

          <button
            onClick={() => onRoleChange("FIELD_OFFICER")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentRole === "FIELD_OFFICER"
                ? "bg-white text-[#0072CE] shadow-sm font-black"
                : "text-blue-100 hover:text-white hover:bg-white/10"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-sky-500" />
            <span>{language === "hi" ? "अधिकारी पोर्टल" : "Field Officer"}</span>
          </button>

          <button
            onClick={() => onRoleChange("SUPER_ADMIN")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentRole === "SUPER_ADMIN"
                ? "bg-white text-[#0072CE] shadow-sm font-black"
                : "text-blue-100 hover:text-white hover:bg-white/10"
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-indigo-500" />
            <span>{language === "hi" ? "एडमिन डैशबोर्ड" : "Admin Web"}</span>
          </button>
        </div>

        {/* Right controls: Font Resizer, Language, Login/Profile, Helpline */}
        <div className="flex items-center gap-2">
          {/* Font Sizer Controls */}
          <div className="hidden md:flex items-center bg-[#005bb5] rounded-lg p-0.5 border border-white/20 text-[11px] font-bold">
            <button
              onClick={() => applyTextScale(0.9)}
              title="Decrease Font Size"
              className={`px-1.5 py-0.5 rounded transition-colors ${textScale === 0.9 ? "bg-amber-300 text-slate-900" : "text-blue-100 hover:text-white"}`}
            >
              A-
            </button>
            <button
              onClick={() => applyTextScale(1.0)}
              title="Reset Font Size"
              className={`px-1.5 py-0.5 rounded transition-colors ${textScale === 1.0 ? "bg-amber-300 text-slate-900" : "text-blue-100 hover:text-white"}`}
            >
              A
            </button>
            <button
              onClick={() => applyTextScale(1.15)}
              title="Increase Font Size"
              className={`px-1.5 py-0.5 rounded transition-colors ${textScale === 1.15 ? "bg-amber-300 text-slate-900" : "text-blue-100 hover:text-white"}`}
            >
              A+
            </button>
          </div>

          {/* Language Toggle */}
          <button
            onClick={onToggleLanguage}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            title="Toggle English / हिन्दी"
          >
            <Globe2 className="w-3.5 h-3.5 text-amber-300" />
            <span>{language === "en" ? "हिन्दी" : "English"}</span>
          </button>

          {/* Mobile Frame Preview Toggle (for Citizen role) */}
          {currentRole === "CITIZEN" && (
            <button
              onClick={onToggleFrame}
              className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                isMobileFrame
                  ? "bg-amber-300 border-amber-400 text-slate-900 font-bold"
                  : "bg-white/10 border-white/20 text-blue-100 hover:bg-white/20"
              }`}
              title="Toggle mobile device frame"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isMobileFrame ? "Frame ON" : "Fullscreen"}</span>
            </button>
          )}

          {/* Login / Auth Button */}
          {userSession ? (
            <div className="flex items-center gap-2 bg-[#005bb5] px-2.5 py-1 rounded-xl border border-white/20">
              <span className="text-[11px] font-bold text-amber-300 max-w-[90px] truncate">
                {userSession.name}
              </span>
              <button
                onClick={onLogout}
                className="text-blue-100 hover:text-rose-300 p-1 rounded-md"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-sm active:scale-95 transition-all"
            >
              <LogIn className="w-3.5 h-3.5 text-slate-950" />
              <span>{language === "hi" ? "लॉगिन" : "Sign In"}</span>
            </button>
          )}

          {/* Emergency helpline pill */}
          <a
            href="tel:155304"
            className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 border border-rose-400 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-white animate-pulse" />
            <span>155304</span>
          </a>
        </div>
      </div>
    </header>
  );
};
