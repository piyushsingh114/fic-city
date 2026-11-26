import React, { useState } from "react";
import { Shield, Smartphone, Monitor, UserCheck, PhoneCall, Globe2, LogIn, LogOut, ZoomIn, ZoomOut, Type } from "lucide-react";
import { UserRole } from "../types";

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
    <header className="sticky top-0 z-40 bg-[#0B4F8A] text-white border-b border-[#083B68] shadow-md transition-all">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF9933] to-[#138808] p-0.5 flex items-center justify-center shadow-md">
            <div className="w-full h-full bg-[#0B4F8A] rounded-[10px] flex items-center justify-center">
              <Shield className="w-5 h-5 text-amber-300" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-xl tracking-tight text-white flex items-center">
                FIC <span className="text-amber-400 ml-1">CITY</span>
              </span>
              <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-amber-300 border border-white/20">
                Civic 311 Portal
              </span>
            </div>
            <p className="text-[10px] text-blue-200 hidden sm:block">
              {language === "hi" ? "दिल्ली नागरिक शिकायत निवारण प्रणाली" : "Delhi Municipal Grievance & Redressal"}
            </p>
          </div>
        </div>

        {/* Center: Role Switcher */}
        <div className="flex items-center bg-[#083B68] p-1 rounded-xl border border-blue-400/20 text-xs font-semibold">
          <button
            onClick={() => onRoleChange("CITIZEN")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentRole === "CITIZEN"
                ? "bg-white text-[#0B4F8A] shadow-sm font-extrabold"
                : "text-blue-100 hover:text-white hover:bg-white/10"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
            <span>{language === "hi" ? "नागरिक ऐप" : "Citizen"}</span>
          </button>

          <button
            onClick={() => onRoleChange("FIELD_OFFICER")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentRole === "FIELD_OFFICER"
                ? "bg-white text-[#0B4F8A] shadow-sm font-extrabold"
                : "text-blue-100 hover:text-white hover:bg-white/10"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>{language === "hi" ? "अधिकारी पोर्टल" : "Field Officer"}</span>
          </button>

          <button
            onClick={() => onRoleChange("SUPER_ADMIN")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentRole === "SUPER_ADMIN"
                ? "bg-white text-[#0B4F8A] shadow-sm font-extrabold"
                : "text-blue-100 hover:text-white hover:bg-white/10"
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-indigo-400" />
            <span>{language === "hi" ? "एडमिन डैशबोर्ड" : "Admin Web"}</span>
          </button>
        </div>

        {/* Right controls: Font Resizer, Language, Login/Profile, Helpline */}
        <div className="flex items-center gap-2">
          {/* Font Sizer Controls (Delhi Govt Accessibility standard) */}
          <div className="hidden md:flex items-center bg-[#083B68] rounded-lg p-0.5 border border-blue-400/20 text-[11px] font-bold">
            <button
              onClick={() => applyTextScale(0.9)}
              title="Decrease Font Size"
              className={`px-1.5 py-0.5 rounded transition-colors ${textScale === 0.9 ? "bg-amber-400 text-slate-900" : "text-blue-200 hover:text-white"}`}
            >
              A-
            </button>
            <button
              onClick={() => applyTextScale(1.0)}
              title="Reset Font Size"
              className={`px-1.5 py-0.5 rounded transition-colors ${textScale === 1.0 ? "bg-amber-400 text-slate-900" : "text-blue-200 hover:text-white"}`}
            >
              A
            </button>
            <button
              onClick={() => applyTextScale(1.15)}
              title="Increase Font Size"
              className={`px-1.5 py-0.5 rounded transition-colors ${textScale === 1.15 ? "bg-amber-400 text-slate-900" : "text-blue-200 hover:text-white"}`}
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
                  ? "bg-amber-400 border-amber-300 text-slate-900 font-bold"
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
            <div className="flex items-center gap-2 bg-[#083B68] px-2.5 py-1 rounded-xl border border-blue-400/20">
              <span className="text-[11px] font-bold text-amber-300 max-w-[90px] truncate">
                {userSession.name}
              </span>
              <button
                onClick={onLogout}
                className="text-blue-200 hover:text-rose-300 p-1 rounded-md"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-sm active:scale-95 transition-all"
            >
              <LogIn className="w-3.5 h-3.5 text-slate-900" />
              <span>{language === "hi" ? "लॉगिन" : "Sign In"}</span>
            </button>
          )}

          {/* Emergency helpline pill */}
          <a
            href="tel:155304"
            className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold hover:bg-rose-500/30 transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-rose-300 animate-pulse" />
            <span>155304</span>
          </a>
        </div>
      </div>
    </header>
  );
};
