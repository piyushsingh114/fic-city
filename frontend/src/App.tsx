import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { CitizenView } from "./views/CitizenView";
import { OfficerView } from "./views/OfficerView";
import { AdminView } from "./views/AdminView";
import { AiChatbot } from "./components/AiChatbot";
import { LoginModal } from "./components/LoginModal";
import { UserRole, Complaint } from "./types";
import { io } from "socket.io-client";
import { PhoneCall, ShieldCheck, Heart } from "lucide-react";

export const App: React.FC = () => {
  const [currentRole, setCurrentRole] = useState<UserRole>("CITIZEN");
  const [isMobileFrame, setIsMobileFrame] = useState(false);
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);

  // Authentication State
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [userSession, setUserSession] = useState<{
    id: string;
    name: string;
    role: string;
    token?: string;
  } | null>(null);

  useEffect(() => {
    // Check saved session in localStorage
    const saved = localStorage.getItem("fc_session");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUserSession(parsed);
      } catch (e) {
        console.warn("Failed to parse saved session:", e);
      }
    }

    // Connect to backend socket
    const socket = io("http://localhost:5000", { autoConnect: false });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleLoginSuccess = (session: { id: string; name: string; role: string; token: string }) => {
    setUserSession(session);
    localStorage.setItem("fc_session", JSON.stringify(session));

    // Automatically route to appropriate role portal
    if (session.role === "FIELD_OFFICER") {
      setCurrentRole("FIELD_OFFICER");
    } else if (session.role === "SUPER_ADMIN" || session.role === "MUNICIPAL_ADMIN") {
      setCurrentRole("SUPER_ADMIN");
    } else {
      setCurrentRole("CITIZEN");
    }
  };

  const handleLogout = () => {
    setUserSession(null);
    localStorage.removeItem("fc_session");
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans selection:bg-[#0B4F8A] selection:text-white">
      {/* Top Header & Role Switcher */}
      <Header
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        isMobileFrame={isMobileFrame}
        onToggleFrame={() => setIsMobileFrame(!isMobileFrame)}
        language={language}
        onToggleLanguage={() => setLanguage((l) => (l === "en" ? "hi" : "en"))}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        userSession={userSession}
        onLogout={handleLogout}
      />

      {/* Main View Area */}
      <main className="flex-1 flex flex-col items-center justify-center">
        {currentRole === "CITIZEN" ? (
          isMobileFrame ? (
            /* Smartphone device frame preview */
            <div className="py-6 px-4 w-full flex items-center justify-center">
              <div className="w-[400px] h-[820px] bg-slate-900 rounded-[50px] p-3 shadow-2xl border-4 border-slate-800 relative flex flex-col overflow-hidden ring-1 ring-slate-900/10">
                {/* Simulated Phone Notch & Dynamic Island */}
                <div className="absolute top-5 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-50 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-900 ring-1 ring-slate-800 mr-2" />
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-950" />
                </div>

                {/* Inner Mobile Screen */}
                <div className="w-full h-full bg-[#F1F5F9] rounded-[40px] overflow-y-auto overflow-x-hidden flex flex-col relative pt-8">
                  <CitizenView
                    language={language}
                    selectedComplaintId={selectedComplaintId}
                    onClearSelectedComplaint={() => setSelectedComplaintId(null)}
                  />
                  {/* Embedded Chatbot inside mobile screen */}
                  <AiChatbot
                    language={language}
                    onOpenComplaint={(id) => setSelectedComplaintId(id)}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Fullscreen Citizen View */
            <div className="w-full">
              <CitizenView
                language={language}
                selectedComplaintId={selectedComplaintId}
                onClearSelectedComplaint={() => setSelectedComplaintId(null)}
              />
              <AiChatbot
                language={language}
                onOpenComplaint={(id) => setSelectedComplaintId(id)}
              />
            </div>
          )
        ) : currentRole === "FIELD_OFFICER" ? (
          /* Field Officer Portal */
          <div className="w-full">
            <OfficerView language={language} />
          </div>
        ) : (
          /* Municipal Administrator Dashboard */
          <div className="w-full">
            <AdminView />
          </div>
        )}
      </main>

      {/* Universal 3-Role Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        language={language}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Delhi Government-Service Compliant Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-4 text-xs text-slate-600 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2 font-bold text-slate-900">
              <span className="w-2 h-2 rounded-full bg-[#0B4F8A]" />
              <span>Fic City — Delhi Municipal Grievance & Redressal Platform</span>
            </div>
            <p className="text-[11px] text-slate-500 max-w-xl">
              ⚖️ <strong>Legal Notice:</strong> Independent project, not affiliated with MCD or the Government of Delhi.
              Built for civic innovation and public transparency.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 font-medium">
            <a href="tel:155304" className="hover:text-[#0B4F8A] flex items-center gap-1 font-bold text-[#0B4F8A]">
              <PhoneCall className="w-3 h-3 text-rose-500" />
              <span>Helpline: 155304</span>
            </a>
            <span>•</span>
            <button onClick={() => alert("Privacy Policy: All citizen phone numbers and names are kept strictly confidential and masked in public feeds.")} className="hover:underline">
              Privacy Policy
            </button>
            <span>•</span>
            <button onClick={() => alert("Accessibility Statement: Adheres to WCAG 2.1 AA with scalable fonts and high contrast standards.")} className="hover:underline">
              Accessibility
            </button>
            <span>•</span>
            <span>Last Updated: 26-Nov-2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
