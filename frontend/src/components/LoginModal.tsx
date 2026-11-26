import React, { useState } from "react";
import { Shield, Smartphone, UserCheck, Lock, ArrowRight, X, Phone, Key, AlertCircle, CheckCircle2, RotateCw, Search } from "lucide-react";
import { UserRole, User } from "../types";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (role: UserRole, user: Partial<User>) => void;
  language: "en" | "hi";
  onTrackComplaint?: (id: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  language,
  onTrackComplaint
}) => {
  const [activeTab, setActiveTab] = useState<"CITIZEN" | "FIELD_OFFICER" | "SUPER_ADMIN">("CITIZEN");

  // Citizen State
  const [citizenPhone, setCitizenPhone] = useState("");
  const [citizenOtp, setCitizenOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [citizenName, setCitizenName] = useState("");
  const [guestComplaintId, setGuestComplaintId] = useState("");

  // Officer State
  const [officerEmpId, setOfficerEmpId] = useState("");
  const [officerPassword, setOfficerPassword] = useState("");
  const [officerFailedAttempts, setOfficerFailedAttempts] = useState(0);
  const [officerLocked, setOfficerLocked] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  // Admin State
  const [adminEmpId, setAdminEmpId] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminOtp, setAdminOtp] = useState("");
  const [adminOtpSent, setAdminOtpSent] = useState(false);

  // Common UI State
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(30);

  if (!isOpen) return null;

  // --- CITIZEN HANDLERS ---
  const handleSendCitizenOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanPhone = citizenPhone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setErrorMsg(language === "hi" ? "कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें" : "Please enter a valid 10-digit mobile number");
      return;
    }
    setOtpSent(true);
    setSuccessMsg(language === "hi" ? "ओटीपी भेजा गया: 123456 (डेमो मोड)" : "OTP sent: 123456 (Mock OTP for development)");
    setResendTimer(30);
  };

  const handleVerifyCitizenOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (citizenOtp !== "123456" && citizenOtp !== "000000") {
      setErrorMsg(language === "hi" ? "गलत ओटीपी। डेमो के लिए 123456 का उपयोग करें" : "Invalid OTP. Use 123456 for testing");
      return;
    }

    onLoginSuccess("CITIZEN", {
      id: "user-cit-1",
      phone_number: citizenPhone,
      full_name: citizenName || (language === "hi" ? "नागरिक उपयोगकर्ता" : "Citizen User"),
      role: "CITIZEN",
      preferred_language: language
    });
    onClose();
  };

  const handleGuestTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestComplaintId.trim()) return;
    if (onTrackComplaint) {
      onTrackComplaint(guestComplaintId.trim());
      onClose();
    }
  };

  // --- OFFICER HANDLERS ---
  const handleOfficerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (officerLocked) {
      setErrorMsg("Account locked due to 5 consecutive failed attempts. Contact Super Admin.");
      return;
    }

    const cleanId = officerEmpId.trim().toUpperCase();
    if ((cleanId === "FC-SAN-1044" || cleanId === "FC-PWD-0892" || cleanId === "MCD-SAN-1044") && officerPassword === "Officer@123") {
      setOfficerFailedAttempts(0);
      onLoginSuccess("FIELD_OFFICER", {
        id: "user-off-1",
        employee_id: "FC-SAN-1044",
        full_name: "Rajesh Verma",
        designation: "Junior Engineer - Sanitation",
        role: "FIELD_OFFICER"
      });
      onClose();
    } else {
      const attempts = officerFailedAttempts + 1;
      setOfficerFailedAttempts(attempts);
      if (attempts >= 5) {
        setOfficerLocked(true);
        setErrorMsg("⚠️ Account locked after 5 failed login attempts. Contact Super Admin.");
      } else {
        setErrorMsg(`Invalid Employee ID or password. Attempt ${attempts} of 5 before account lock.`);
      }
    }
  };

  // --- ADMIN HANDLERS ---
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanId = adminEmpId.trim().toUpperCase();
    if (!adminOtpSent) {
      if ((cleanId === "FC-ADMIN-001" || cleanId === "MCD-ADMIN-001") && adminPassword === "Admin@123") {
        setAdminOtpSent(true);
        setSuccessMsg("2FA OTP sent to registered Commissioner device: 123456");
      } else {
        setErrorMsg("Invalid Administrator ID or password.");
      }
    } else {
      if (adminOtp === "123456" || adminOtp === "000000") {
        onLoginSuccess("SUPER_ADMIN", {
          id: "user-admin-1",
          employee_id: "FC-ADMIN-001",
          full_name: "Dr. Priya Malhotra, IAS",
          designation: "Zonal Municipal Commissioner",
          role: "SUPER_ADMIN"
        });
        onClose();
      } else {
        setErrorMsg("Invalid 2FA OTP. Use 123456 for demo.");
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-[#0B4F8A] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 backdrop-blur-xs flex items-center justify-center text-white border border-white/20">
              <Shield className="w-5 h-5 text-[#FF9933]" />
            </div>
            <div>
              <h3 className="font-extrabold text-base leading-tight">Fic City Portal Sign In</h3>
              <p className="text-[11px] text-sky-200">Civic Grievance & Municipal Operations</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Role Tabs */}
        <div className="grid grid-cols-3 bg-slate-100 border-b border-slate-200 text-xs font-bold text-center">
          <button
            onClick={() => { setActiveTab("CITIZEN"); setErrorMsg(null); setSuccessMsg(null); }}
            className={`py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-all ${
              activeTab === "CITIZEN"
                ? "border-[#0B4F8A] bg-white text-[#0B4F8A]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{language === "hi" ? "नागरिक" : "Citizen"}</span>
          </button>

          <button
            onClick={() => { setActiveTab("FIELD_OFFICER"); setErrorMsg(null); setSuccessMsg(null); }}
            className={`py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-all ${
              activeTab === "FIELD_OFFICER"
                ? "border-[#0B4F8A] bg-white text-[#0B4F8A]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{language === "hi" ? "फील्ड ऑफिसर" : "Field JE"}</span>
          </button>

          <button
            onClick={() => { setActiveTab("SUPER_ADMIN"); setErrorMsg(null); setSuccessMsg(null); }}
            className={`py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-all ${
              activeTab === "SUPER_ADMIN"
                ? "border-[#0B4F8A] bg-white text-[#0B4F8A]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{language === "hi" ? "प्रशासक" : "Admin Web"}</span>
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Status Alerts */}
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ================= TAB 1: CITIZEN ================= */}
          {activeTab === "CITIZEN" && (
            <div className="space-y-4">
              {!otpSent ? (
                <form onSubmit={handleSendCitizenOtp} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      {language === "hi" ? "मोबाइल नंबर दर्ज करें *" : "Mobile Number *"}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="tel"
                        required
                        value={citizenPhone}
                        onChange={(e) => setCitizenPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        className="w-full text-xs pl-10 pr-3 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {isRegistering && (
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {language === "hi" ? "पूरा नाम *" : "Full Name *"}
                      </label>
                      <input
                        type="text"
                        required
                        value={citizenName}
                        onChange={(e) => setCitizenName(e.target.value)}
                        placeholder="e.g. Amit Sharma"
                        className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0B4F8A] hover:bg-[#083B68] text-white font-extrabold text-xs shadow-md shadow-[#0B4F8A]/20 transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>{language === "hi" ? "ओटीपी प्राप्त करें" : "Send OTP"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setIsRegistering(!isRegistering)}
                      className="text-[11px] font-bold text-[#0B4F8A] hover:underline"
                    >
                      {isRegistering ? "Existing citizen? Just enter phone" : "New user? Add your name"}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setCitizenPhone("9876543210"); setCitizenName("Amit Sharma"); }}
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      Auto-fill demo
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyCitizenOtp} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      {language === "hi" ? "ओटीपी दर्ज करें *" : "Enter OTP *"}
                    </label>
                    <div className="relative">
                      <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        required
                        value={citizenOtp}
                        onChange={(e) => setCitizenOtp(e.target.value)}
                        placeholder="Enter 123456"
                        maxLength={6}
                        className="w-full text-xs pl-10 pr-3 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden tracking-widest font-mono text-center text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0B4F8A] hover:bg-[#083B68] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>{language === "hi" ? "सत्यापित करें व प्रवेश करें" : "Verify & Sign In"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Sent to +91 {citizenPhone}</span>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="font-bold text-[#0B4F8A] hover:underline"
                    >
                      Change Phone
                    </button>
                  </div>
                </form>
              )}

              {/* Guest Tracking Divider */}
              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Or Track Without Login:
                </span>
                <form onSubmit={handleGuestTrack} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={guestComplaintId}
                      onChange={(e) => setGuestComplaintId(e.target.value)}
                      placeholder="FC-2026-000101"
                      className="w-full text-xs pl-9 pr-2 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden uppercase font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors shrink-0"
                  >
                    Track
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ================= TAB 2: FIELD OFFICER / JE ================= */}
          {activeTab === "FIELD_OFFICER" && (
            <form onSubmit={handleOfficerLogin} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Employee ID (JE / Officer) *
                </label>
                <input
                  type="text"
                  required
                  value={officerEmpId}
                  onChange={(e) => setOfficerEmpId(e.target.value)}
                  placeholder="e.g. FC-SAN-1044"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden uppercase font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={officerPassword}
                  onChange={(e) => setOfficerPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden"
                />
              </div>

              <button
                type="submit"
                disabled={officerLocked}
                className="w-full py-3 rounded-xl bg-[#0B4F8A] hover:bg-[#083B68] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <span>Sign In to Field Tasks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="text-slate-400">Lockout after 5 wrong attempts</span>
                <button
                  type="button"
                  onClick={() => { setOfficerEmpId("FC-SAN-1044"); setOfficerPassword("Officer@123"); }}
                  className="font-bold text-emerald-700 hover:underline"
                >
                  Auto-fill demo JE
                </button>
              </div>
            </form>
          )}

          {/* ================= TAB 3: ADMIN WEB ================= */}
          {activeTab === "SUPER_ADMIN" && (
            <form onSubmit={handleAdminLogin} className="space-y-3">
              {!adminOtpSent ? (
                <>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Administrator / Commissioner ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={adminEmpId}
                      onChange={(e) => setAdminEmpId(e.target.value)}
                      placeholder="e.g. FC-ADMIN-001"
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Secure Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0B4F8A] hover:bg-[#083B68] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Verify Credentials & Send 2FA</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => { setAdminEmpId("FC-ADMIN-001"); setAdminPassword("Admin@123"); }}
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      Auto-fill demo Admin
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Two-Factor Authentication (2FA OTP) *
                    </label>
                    <input
                      type="text"
                      required
                      value={adminOtp}
                      onChange={(e) => setAdminOtp(e.target.value)}
                      placeholder="123456"
                      maxLength={6}
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#0B4F8A] focus:outline-hidden tracking-widest font-mono text-center text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0B4F8A] hover:bg-[#083B68] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Authenticate Command Center</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                    <span>Officer ID: {adminEmpId}</span>
                    <button
                      type="button"
                      onClick={() => setAdminOtpSent(false)}
                      className="font-bold text-[#0B4F8A] hover:underline"
                    >
                      Back
                    </button>
                  </div>
                </>
              )}
            </form>
          )}

          {/* Legal / Non-Government Disclaimer */}
          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 font-medium">
              ⚖️ Independent civic resolution project, not affiliated with MCD or the Government of Delhi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
