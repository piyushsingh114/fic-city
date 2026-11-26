import React, { useState, useEffect } from "react";
import {
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Camera,
  Mic,
  ThumbsUp,
  Search,
  Filter,
  ArrowRight,
  Shield,
  ChevronRight,
  MessageSquare,
  Star,
  RefreshCw,
  PhoneCall,
  User,
  Sparkles,
  ChevronLeft,
  Trash2,
  Hammer,
  Lightbulb,
  Waves,
  CloudRain,
  Dog,
  ShieldAlert,
  Trees,
  Bath,
  Skull,
  HelpCircle,
  X,
  Navigation,
  Video,
  Wind,
  Bell,
  Building,
  School,
  Hospital,
  BookmarkCheck,
  Bookmark,
  Share2,
  Compass,
  CheckCheck,
  ShoppingBag,
  Dumbbell,
  Landmark,
  FileText,
  Truck,
  Layers,
  ArrowLeft,
  Zap,
  Car,
  Cloud,
  Thermometer,
  Flame,
  Radio,
  LifeBuoy,
  PhoneForwarded,
  Droplets,
  Gavel,
  GraduationCap,
  Menu
} from "lucide-react";
import {
  Category,
  Complaint,
  Ward,
  Announcement,
  ComplaintStatus,
  Facility,
  FacilityType,
  CivicNotification
} from "../types";
import {
  fetchCategories,
  fetchComplaints,
  fetchWards,
  fetchAnnouncements,
  createComplaint,
  upvoteComplaint,
  submitFeedback,
  reopenComplaint,
  escalateComplaint,
  addComment,
  fetchFacilities,
  fetchNotifications,
  markNotificationRead,
  toggleFollowComplaint,
  checkNearbyDuplicates
} from "../services/api";
import mcdLogo from "../assets/mcd_logo.jpg";
import delhiMonumentsBanner from "../assets/delhi_monuments_banner.jpg";

interface CitizenViewProps {
  language: "en" | "hi";
  onOpenBot?: () => void;
  selectedComplaintId?: string | null;
  onClearSelectedComplaint?: () => void;
}

export const CitizenView: React.FC<CitizenViewProps> = ({
  language,
  onOpenBot,
  selectedComplaintId,
  onClearSelectedComplaint
}) => {
  const [activeTab, setActiveTab] = useState<"home" | "report" | "my_tickets" | "near_me" | "notifications" | "ward" | "other">("home");
  const [categories, setCategories] = useState<Category[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [notifications, setNotifications] = useState<CivicNotification[]>([]);
  const [expandedFacilityCategory, setExpandedFacilityCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Detail Modal
  const [activeDetailTicket, setActiveDetailTicket] = useState<Complaint | null>(null);

  // New Complaint Form State
  const [selectedCatId, setSelectedCatId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("Karol Bagh, DB Gupta Road, Delhi");
  const [landmark, setLandmark] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [photos, setPhotos] = useState<{ url: string; isLive: boolean }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<Complaint | null>(null);

  // Duplicate Warning Modal
  const [duplicateWarning, setDuplicateWarning] = useState<Complaint | null>(null);

  // Live Location & Camera State
  const [latitude, setLatitude] = useState<number>(28.6514);
  const [longitude, setLongitude] = useState<number>(77.1907);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationSuccess, setLocationSuccess] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Live Camera Modal State
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = React.useRef<HTMLInputElement>(null);

  // Feedback State
  const [rating, setRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [commentInput, setCommentInput] = useState("");

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [cats, comps, wds, anns, facs, notifs] = await Promise.all([
        fetchCategories(),
        fetchComplaints(),
        fetchWards(),
        fetchAnnouncements(),
        fetchFacilities(),
        fetchNotifications()
      ]);
      setCategories(cats);
      setComplaints(comps);
      setWards(wds);
      setAnnouncements(anns);
      setFacilities(facs);
      setNotifications(notifs);

      if (selectedComplaintId) {
        const found = comps.find((c) => c.id === selectedComplaintId || c.complaint_number === selectedComplaintId);
        if (found) setActiveDetailTicket(found);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedComplaintId && complaints.length > 0) {
      const found = complaints.find(
        (c) => c.id === selectedComplaintId || c.complaint_number === selectedComplaintId
      );
      if (found) {
        setActiveDetailTicket(found);
      }
    }
  }, [selectedComplaintId, complaints]);

  // Gallery Upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).slice(0, 3 - photos.length).forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotos((prev) => [...prev, { url: reader.result as string, isLive: false }]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  // Live Camera
  const startLiveCamera = async () => {
    try {
      setLocationError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setCameraStream(stream);
      setIsCameraModalOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 150);
    } catch (err: any) {
      console.warn("Direct camera fallback:", err);
      if (nativeCameraInputRef.current) {
        nativeCameraInputRef.current.click();
      } else {
        alert("Camera permission not granted. You can select a photo from gallery.");
      }
    }
  };

  const stopLiveCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsCameraModalOpen(false);
  };

  const capturePhotoFromStream = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Official MCD Civic Geo-stamp & Timestamp Watermark
    ctx.fillStyle = "rgba(0, 85, 170, 0.88)";
    ctx.fillRect(0, canvas.height - 46, canvas.width, 46);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`📍 MCD 311 • Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`, 12, canvas.height - 26);
    ctx.font = "11px monospace";
    ctx.fillStyle = "#FDE047";
    ctx.fillText(`📅 Captured: ${new Date().toLocaleString()} (Verified Proof)`, 12, canvas.height - 10);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    setPhotos((prev) => (prev.length < 3 ? [...prev, { url: dataUrl, isLive: true }] : prev));
    stopLiveCamera();
  };

  // Live Geolocation
  const handleDetectLiveLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser.");
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    setLocationSuccess(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = Math.round(pos.coords.accuracy);

        setLatitude(lat);
        setLongitude(lng);
        setAccuracyMeters(acc);
        setIsLocating(false);
        setLocationSuccess(`Live GPS locked (Accuracy: ±${acc}m)!`);
        setTimeout(() => setLocationSuccess(null), 4000);

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
            { headers: { "Accept-Language": "en" } }
          );
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              setAddress(data.display_name);
            }
          }
        } catch (e) {
          console.warn("Reverse geocode fallback to coordinates:", e);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError("Location permission denied. Please allow in browser settings or choose a preset.");
        } else {
          setLocationError("Unable to fetch GPS. You can type address manually.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleRecordVoice = () => {
    setIsRecording(true);
    setTimeout(() => {
      setIsRecording(false);
      setDescription(
        language === "hi"
          ? "यहाँ मुख्य सड़क पर दो दिनों से कचरा फैला हुआ है और नाली जाम है।"
          : "Overflowing garbage dump outside market creating severe stench and blockage."
      );
    }, 1500);
  };

  const executeSubmission = async () => {
    setIsSubmitting(true);
    try {
      const selectedCategory = categories.find((c) => c.id === selectedCatId);
      const newTicket = await createComplaint({
        category_id: selectedCatId,
        title: title || `${selectedCategory?.name_en || 'Civic'} Issue`,
        description,
        address,
        landmark,
        latitude: latitude || 28.6514,
        longitude: longitude || 77.1907,
        is_anonymous: isAnonymous,
        media: photos.map((p, i) => ({
          id: `photo-${Date.now()}-${i}`,
          stage: "BEFORE",
          type: "PHOTO",
          url: p.url,
          uploaded_at: new Date().toISOString(),
          is_live_verified: p.isLive
        }))
      });

      setSubmittedTicket(newTicket);
      setComplaints((prev) => [newTicket, ...prev]);
      setSelectedCatId("");
      setTitle("");
      setDescription("");
      setPhotos([]);
      setLandmark("");
      setDuplicateWarning(null);
    } catch (err) {
      console.error(err);
      alert("Submission failed. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCatId) {
      alert(language === "hi" ? "कृपया एक श्रेणी चुनें" : "Please select a category");
      return;
    }

    try {
      const duplicates = await checkNearbyDuplicates(latitude, longitude, selectedCatId);
      if (duplicates && duplicates.length > 0) {
        setDuplicateWarning(duplicates[0]);
        return;
      }
    } catch (e) {
      console.warn("Duplicate check error:", e);
    }

    await executeSubmission();
  };

  const handleUpvote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await upvoteComplaint(id);
      setComplaints((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (activeDetailTicket?.id === id) setActiveDetailTicket(updated);
    } catch (e) {
      console.error(e);
    }
  };

  // Complaint stats for Donut Chart
  const totalComplaintsCount = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === "RESOLVED").length;
  const pendingCount = complaints.filter((c) => c.status !== "RESOLVED").length;
  const resolutionPct = totalComplaintsCount > 0 ? Math.round((resolvedCount / totalComplaintsCount) * 100) : 0;
  const unreadNotifsCount = notifications.filter((n) => !n.is_read).length;

  const filteredComplaints = complaints.filter((c) => {
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    const matchesSearch =
      c.complaint_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.ward_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F7FB] relative pb-24 md:pb-10 font-sans selection:bg-[#0072CE] selection:text-white">
      {/* Subtle authentic MCD Emblem watermark background (Just like the real MCD app screenshots) */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.035] bg-center bg-no-repeat bg-contain z-0"
        style={{ backgroundImage: `url(${mcdLogo})` }}
      />

      {/* Top App Bar */}
      <div className="bg-[#0072CE] text-white px-4 py-3 shadow-xs flex items-center justify-between sticky top-16 z-30">
        <div className="flex items-center gap-2.5">
          {activeTab !== "home" && (
            <button
              onClick={() => setActiveTab("home")}
              className="p-1 -ml-1 rounded-full hover:bg-white/10 active:scale-95 transition-all"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          )}
          <img
            src={mcdLogo}
            alt="MCD Emblem"
            className="w-8 h-8 rounded-full bg-white p-0.5 border border-amber-300 object-contain shadow-xs shrink-0"
          />
          <div>
            <h1 className="text-sm font-black leading-tight flex items-center gap-1.5">
              <span>MCD 311</span>
              <span className="text-[9px] uppercase font-bold bg-white/20 px-1.5 py-0.2 rounded-full">
                Ward 64
              </span>
            </h1>
            <p className="text-[10px] text-blue-100 font-medium">
              Municipal Corporation of Delhi
            </p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab("notifications")}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 relative"
          title="Notifications"
        >
          <Bell className="w-4 h-4 text-white" />
          {unreadNotifsCount > 0 && (
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-amber-400 rounded-full ring-2 ring-[#0072CE]" />
          )}
        </button>
      </div>

      {/* Main App Content Area */}
      <div className="max-w-md mx-auto w-full px-3 py-3 space-y-4 flex-1 relative z-10">

        {/* ================= 1. HOME SCREEN (EXACT MATCH TO MCD 311 APP SCREENSHOTS) ================= */}
        {activeTab === "home" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Top Delhi Monument Banner (Clean, real photo, NO dark text overlay - exactly as in screenshot 7cae6b5e.jpg) */}
            <div className="rounded-2xl overflow-hidden shadow-sm border border-slate-200/90 bg-white">
              <img
                src={delhiMonumentsBanner}
                alt="Delhi Heritage: Qutub Minar, Birla Mandir, Lotus Temple, Red Fort"
                className="w-full h-auto object-cover block"
              />

              {/* Blue Live Weather Bar directly underneath the image banner */}
              <div className="bg-gradient-to-r from-[#1976D2] via-[#0072CE] to-[#0288D1] text-white px-4 py-2.5 flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide">Live Weather</span>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span className="font-mono text-sm tracking-tighter">≡</span>
                  <span>18.20°C</span>
                </div>
              </div>
            </div>

            {/* Complaint Chart Card (Donut Chart exactly like Screen 2) */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/90">
              <h3 className="text-xs font-black text-[#1A365D] mb-3 uppercase tracking-wide">
                Complaint Chart
              </h3>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="font-bold text-slate-700">
                      {resolvedCount} Resolved Complaints
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="font-bold text-slate-700">
                      {pendingCount} Pending Complaints
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100 text-[11px] text-slate-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0072CE] shrink-0" />
                    <span>{totalComplaintsCount} Total Registered</span>
                  </div>
                </div>

                {/* SVG Donut Chart with clean center */}
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-200"
                      strokeWidth="4"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-emerald-500"
                      strokeDasharray={`${resolutionPct}, 100`}
                      strokeWidth="4"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-amber-400"
                      strokeDasharray={`${100 - resolutionPct}, 100`}
                      strokeDashoffset={`-${resolutionPct}`}
                      strokeWidth="4"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="text-xs font-black text-slate-900 leading-none">
                      {resolutionPct}%
                    </span>
                    <span className="text-[8px] font-bold text-slate-400 uppercase">
                      Fixed
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ================= MCD SERVICES SECTION (Exact 3-col cards matching screenshot 7cae6b5e.jpg & 11a8fac8.jpg) ================= */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-[#1A365D] text-center tracking-wide">
                MCD Services
              </h3>

              <div className="grid grid-cols-3 gap-3">
                {/* 1. MCD */}
                <div
                  onClick={() => setActiveTab("ward")}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <User className="w-6 h-6 text-[#0072CE]" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 leading-tight">
                    MCD
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 2. Complaints */}
                <div
                  onClick={() => setActiveTab("report")}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <MessageSquare className="w-6 h-6 text-rose-500" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 leading-tight">
                    Complaints
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 3. Electric Vehicle Charging Station */}
                <div
                  onClick={() => setActiveTab("near_me")}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Zap className="w-6 h-6 text-teal-600" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Electric Vehicle Charging Station
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 4. Gift of Tree */}
                <div
                  onClick={() => {
                    alert("MCD Gift of Tree: Request sapling plantation or park adoption in Ward 64.");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Trees className="w-6 h-6 text-emerald-600" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 leading-tight">
                    Gift of Tree
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 5. Vehicle Towing */}
                <div
                  onClick={() => {
                    alert("Vehicle Towing: Check towed vehicles or unauthorized parking clearance status in Karol Bagh.");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Car className="w-6 h-6 text-amber-600" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 leading-tight">
                    Vehicle Towing
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 6. FAQs */}
                <div
                  onClick={() => {
                    if (onOpenBot) onOpenBot();
                    else alert("FAQs: 24/7 AI Civic Redressal Assistant & Guidelines.");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <HelpCircle className="w-6 h-6 text-purple-600" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 leading-tight">
                    FAQs
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 7. Connect With Us */}
                <div
                  onClick={() => {
                    window.location.href = "tel:155304";
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <PhoneForwarded className="w-6 h-6 text-[#0072CE]" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 leading-tight">
                    Connect With Us
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 8. Bulk Waste Generator */}
                <div
                  onClick={() => {
                    const garbCat = categories.find((c) => c.code === "GARBAGE");
                    if (garbCat) setSelectedCatId(garbCat.id);
                    setActiveTab("report");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Truck className="w-6 h-6 text-orange-600" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Bulk Waste Generator
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 9. Irrigation & Flood Control */}
                <div
                  onClick={() => {
                    const waterCat = categories.find((c) => c.code === "WATERLOG");
                    if (waterCat) setSelectedCatId(waterCat.id);
                    setActiveTab("report");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Waves className="w-6 h-6 text-cyan-600" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Irrigation & Flood Control
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 10. Civil Defence Control Room */}
                <div
                  onClick={() => {
                    alert("Civil Defence Control Room: 011-23860533 (Disaster response)");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <ShieldAlert className="w-6 h-6 text-red-600" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Civil Defence Control Room
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 11. Society for Prevention of Cruelty to Animals */}
                <div
                  onClick={() => {
                    const animalCat = categories.find((c) => c.code === "ANIMALS");
                    if (animalCat) setSelectedCatId(animalCat.id);
                    setActiveTab("report");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Dog className="w-6 h-6 text-amber-700" />
                  </div>
                  <span className="text-[9px] font-bold text-slate-800 leading-tight">
                    Prevention of Cruelty to Animals
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>

                {/* 12. Delhi Disaster Management Authority */}
                <div
                  onClick={() => {
                    alert("DDMA Control Room: 1077 (24x7 Emergency Line)");
                  }}
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Flame className="w-6 h-6 text-orange-600" />
                  </div>
                  <span className="text-[9px] font-bold text-slate-800 leading-tight">
                    Delhi Disaster Management
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>
              </div>
            </div>

            {/* ================= WHAT'S NEAR ME SECTION (Exact 2-col cards from screenshot 11a8fac8.jpg) ================= */}
            <div className="space-y-3 pt-2">
              <div
                onClick={() => setActiveTab("near_me")}
                className="flex items-center justify-between cursor-pointer"
              >
                <h3 className="text-sm font-black text-[#1A365D] tracking-wide">
                  What's Near Me
                </h3>
                <div className="w-6 h-6 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Shopping Center */}
                <div
                  onClick={() => setActiveTab("near_me")}
                  className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-2.5 cursor-pointer hover:border-blue-300 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5 text-red-500" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 leading-tight">
                    Shopping Center
                  </span>
                </div>

                {/* Police Station */}
                <div
                  onClick={() => setActiveTab("near_me")}
                  className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-2.5 cursor-pointer hover:border-blue-300 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-[#0072CE]" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 leading-tight">
                    Police Station
                  </span>
                </div>

                {/* Court */}
                <div
                  onClick={() => setActiveTab("near_me")}
                  className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-2.5 cursor-pointer hover:border-blue-300 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                    <Gavel className="w-5 h-5 text-amber-700" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 leading-tight">
                    Court
                  </span>
                </div>

                {/* Colleges */}
                <div
                  onClick={() => setActiveTab("near_me")}
                  className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-2.5 cursor-pointer hover:border-blue-300 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-indigo-600" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 leading-tight">
                    Colleges
                  </span>
                </div>
              </div>
            </div>

            {/* ================= HELPLINE SECTION (Exact 3-col cards from screenshot 605decdb.jpg) ================= */}
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-black text-[#1A365D] text-center tracking-wide">
                Helpline
              </h3>

              <div className="grid grid-cols-3 gap-3">
                {/* MCD Call Center */}
                <a
                  href="tel:155304"
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <PhoneCall className="w-6 h-6 text-[#0072CE]" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    MCD Call Center
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </a>

                {/* Anti Corruption */}
                <a
                  href="tel:1064"
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <ShieldAlert className="w-6 h-6 text-emerald-600" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Anti Corruption
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </a>

                {/* Fire */}
                <a
                  href="tel:101"
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Flame className="w-6 h-6 text-red-600" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Fire (101)
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </a>

                {/* Police */}
                <a
                  href="tel:112"
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Shield className="w-6 h-6 text-sky-700" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Police (112)
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </a>

                {/* Ambulance */}
                <a
                  href="tel:102"
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <AlertTriangle className="w-6 h-6 text-rose-600" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight">
                    Ambulance (102)
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </a>

                {/* Control Room (H.Q.) Civic Centre */}
                <a
                  href="tel:01123220010"
                  className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col items-center justify-between text-center relative pb-5 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                    <Radio className="w-6 h-6 text-indigo-600" />
                  </div>
                  <span className="text-[9px] font-bold text-slate-800 leading-tight">
                    Control Room Civic Centre
                  </span>
                  <div className="absolute -bottom-2 w-5 h-5 rounded-full bg-[#0072CE] text-white flex items-center justify-center shadow-xs">
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ================= 2. WHAT'S NEAR ME RADAR SCREEN ================= */}
        {activeTab === "near_me" && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("home")}
                  className="p-1 rounded-full hover:bg-slate-100"
                >
                  <ArrowLeft className="w-4 h-4 text-[#0072CE]" />
                </button>
                <h3 className="text-sm font-black text-slate-800">
                  What's Near Me
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                Delhi Civic Radar
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
              {facilities.map((fac) => (
                <div key={fac.id} className="p-3.5 flex items-start justify-between gap-3 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                      <Compass className="w-4 h-4 text-[#0072CE]" />
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-800">{fac.name}</h5>
                      <span className="text-[10px] font-bold text-[#0072CE] uppercase">{fac.type}</span>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{fac.address}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-md">
                      {fac.distance_km} km
                    </span>
                    <a
                      href={`https://maps.google.com/?q=${fac.latitude},${fac.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-[#0072CE] text-white font-bold text-[10px] flex items-center gap-1"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Directions</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 3. CREATE NEW COMPLAINT SCREEN ================= */}
        {activeTab === "report" && (
          <div className="space-y-3.5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("home")}
                  className="p-1 rounded-full hover:bg-slate-100"
                >
                  <ArrowLeft className="w-4 h-4 text-[#0072CE]" />
                </button>
                <h3 className="text-sm font-black text-slate-800">
                  Create New Complaint
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                MCD 311 Form
              </span>
            </div>

            {submittedTicket ? (
              <div className="bg-white rounded-2xl p-6 text-center space-y-3 border border-slate-200 shadow-sm">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="text-base font-black text-slate-900">
                  Complaint Filed Successfully!
                </h4>
                <p className="text-xs text-slate-600 max-w-xs mx-auto">
                  Ticket #{submittedTicket.complaint_number} assigned to Junior Engineer {submittedTicket.officer_name}.
                </p>

                <div className="pt-2 flex justify-center gap-2">
                  <button
                    onClick={() => {
                      setActiveDetailTicket(submittedTicket);
                      setSubmittedTicket(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0072CE] text-white font-bold text-xs shadow-sm"
                  >
                    View Status
                  </button>
                  <button
                    onClick={() => {
                      setSubmittedTicket(null);
                      setActiveTab("home");
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs"
                  >
                    Home
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-3.5">
                {/* Photo Upload Box */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
                  <span className="text-xs font-bold text-slate-700 block">
                    Upload Incident Photos (Up to 3)
                  </span>

                  <div className="w-full h-44 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center p-3 relative overflow-hidden">
                    {photos.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2 w-full h-full">
                        {photos.map((item, idx) => (
                          <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-300 h-full">
                            <img src={item.url} alt="Proof" className="w-full h-full object-cover" />
                            <div className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-[8px] font-mono text-amber-300 px-1 py-0.5 text-center truncate">
                              {item.isLive ? "📍 Geo-Verified" : "Gallery Upload"}
                            </div>
                            <button
                              type="button"
                              onClick={() => setPhotos(photos.filter((_, i) => i !== idx))}
                              className="absolute top-1 right-1 bg-rose-600 text-white rounded-full p-1 text-[8px]"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center space-y-2">
                        <div className="w-14 h-14 rounded-2xl bg-slate-200 flex items-center justify-center mx-auto text-slate-400">
                          <Camera className="w-7 h-7" />
                        </div>
                        <p className="text-xs font-bold text-slate-600">
                          Tap below to take photo or choose from gallery
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={startLiveCamera}
                      disabled={photos.length >= 3}
                      className="flex-1 py-2.5 rounded-xl bg-[#0072CE] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all disabled:opacity-50"
                    >
                      <Camera className="w-4 h-4 text-amber-300" />
                      <span>Take Live Camera Photo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={photos.length >= 3}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 font-bold text-xs hover:bg-slate-100"
                    >
                      Gallery
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <input
                      ref={nativeCameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Select Category */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Select Category *
                  </label>
                  <select
                    value={selectedCatId}
                    onChange={(e) => setSelectedCatId(e.target.value)}
                    required
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-[#0072CE] focus:outline-hidden font-medium"
                  >
                    <option value="">-- Choose MCD Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_en} ({c.name_hi}) • SLA: {c.default_sla_hours}h
                      </option>
                    ))}
                  </select>
                </div>

                {/* Complaint Address & Live GPS */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Complaint Address *
                    </label>
                    <button
                      type="button"
                      onClick={handleDetectLiveLocation}
                      disabled={isLocating}
                      className="text-xs text-[#0072CE] font-bold flex items-center gap-1 hover:underline"
                    >
                      <Navigation className="w-3 h-3 text-[#0072CE]" />
                      <span>{isLocating ? "Locating..." : "Use Live GPS"}</span>
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter landmark or street address"
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-[#0072CE] focus:outline-hidden"
                  />

                  {/* Embedded Location Map Preview Box */}
                  <div className="w-full h-32 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden relative flex items-center justify-center">
                    <iframe
                      title="Delhi Map Preview"
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      scrolling="no"
                      marginHeight={0}
                      marginWidth={0}
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.005}%2C${latitude - 0.003}%2C${longitude + 0.005}%2C${latitude + 0.003}&layer=mapnik&marker=${latitude}%2C${longitude}`}
                      className="pointer-events-none opacity-85"
                    />
                    <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-xs px-2 py-0.5 rounded-md text-[9px] font-mono font-bold text-slate-700 shadow-2xs">
                      📍 Lat: {latitude.toFixed(4)}, Lng: {longitude.toFixed(4)}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Description *
                    </label>
                    <button
                      type="button"
                      onClick={handleRecordVoice}
                      className="text-xs text-[#0072CE] font-bold flex items-center gap-1"
                    >
                      <Mic className={`w-3.5 h-3.5 ${isRecording ? "text-rose-500 animate-ping" : "text-[#0072CE]"}`} />
                      <span>{isRecording ? "Listening..." : "Voice Input"}</span>
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide details about the issue..."
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-[#0072CE] focus:outline-hidden"
                  />
                </div>

                {/* Submit Complaint Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-2xl bg-[#0072CE] hover:bg-[#005bb5] text-white font-black text-xs shadow-md shadow-blue-500/30 flex items-center justify-center gap-2 active:scale-98 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-amber-300" />
                  )}
                  <span>{isSubmitting ? "Submitting..." : "Submit Complaint"}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* ================= 4. MY COMPLAINTS TAB ================= */}
        {activeTab === "my_tickets" && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("home")}
                  className="p-1 rounded-full hover:bg-slate-100"
                >
                  <ArrowLeft className="w-4 h-4 text-[#0072CE]" />
                </button>
                <h3 className="text-sm font-black text-slate-800">
                  My Complaints (Profile)
                </h3>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs font-bold p-1.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="ALL">All Status</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>

            <div className="space-y-2.5">
              {filteredComplaints.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActiveDetailTicket(item)}
                  className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 cursor-pointer transition-all space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-black text-[#0072CE]">
                        {item.complaint_number}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 mt-0.5">
                        {item.title}
                      </h4>
                    </div>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      item.status === "RESOLVED"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}>
                      {item.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 line-clamp-1">
                    📍 {item.address}
                  </p>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-400">
                    <span>Officer: {item.officer_name}</span>
                    <span>{new Date(item.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 5. NOTIFICATIONS TAB ================= */}
        {activeTab === "notifications" && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("home")}
                  className="p-1 rounded-full hover:bg-slate-100"
                >
                  <ArrowLeft className="w-4 h-4 text-[#0072CE]" />
                </button>
                <h3 className="text-sm font-black text-slate-800">
                  Notification Center
                </h3>
              </div>
            </div>

            <div className="space-y-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    markNotificationRead(n.id);
                    setNotifications((prev) =>
                      prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
                    );
                    if (n.complaint_id) {
                      const comp = complaints.find((c) => c.id === n.complaint_id);
                      if (comp) setActiveDetailTicket(comp);
                    }
                  }}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                    n.is_read ? "bg-white border-slate-200" : "bg-blue-50/60 border-blue-200"
                  }`}
                >
                  <Bell className="w-4 h-4 text-[#0072CE] shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">{n.title}</h5>
                    <p className="text-[11px] text-slate-600">{n.message}</p>
                    <span className="text-[9px] text-slate-400 font-mono mt-0.5 block">
                      {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 6. WARD & OTHER MENU ================= */}
        {(activeTab === "ward" || activeTab === "other") && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("home")}
                  className="p-1 rounded-full hover:bg-slate-100"
                >
                  <ArrowLeft className="w-4 h-4 text-[#0072CE]" />
                </button>
                <h3 className="text-sm font-black text-slate-800">
                  MCD Ward Directory & Portals
                </h3>
              </div>
            </div>

            <div className="space-y-2.5">
              {wards.map((w) => (
                <div key={w.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-[#0072CE]">
                      Ward {w.ward_number} • {w.zone_name}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900">
                    {w.name_en} ({w.name_hi})
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Councillor: <strong>{w.councillor_name}</strong>
                  </p>
                  <a
                    href={`tel:${w.councillor_phone}`}
                    className="inline-flex items-center gap-1 text-xs text-[#0072CE] font-bold pt-1"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>{w.councillor_phone}</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================= DETAILED COMPLAINT MODAL ================= */}
      {activeDetailTicket && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 border border-slate-200 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start justify-between pb-2 border-b border-slate-200">
              <div>
                <span className="font-mono text-xs font-black text-[#0072CE]">
                  {activeDetailTicket.complaint_number}
                </span>
                <h4 className="text-sm font-black text-slate-900 mt-0.5">
                  {activeDetailTicket.title}
                </h4>
              </div>
              <button
                onClick={() => {
                  setActiveDetailTicket(null);
                  if (onClearSelectedComplaint) onClearSelectedComplaint();
                }}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
              >
                ✕
              </button>
            </div>

            {/* Photos */}
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                Photo Evidence:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[9px] text-slate-400 block mb-0.5">Before</span>
                  {activeDetailTicket.media.find((m) => m.stage === "BEFORE") ? (
                    <img
                      src={activeDetailTicket.media.find((m) => m.stage === "BEFORE")?.url}
                      alt="Before"
                      className="w-full h-28 object-cover rounded-xl border border-slate-200"
                    />
                  ) : (
                    <div className="w-full h-28 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
                      No Photo
                    </div>
                  )}
                </div>
                <div>
                  <span className="text-[9px] text-emerald-600 font-bold block mb-0.5">After Resolution</span>
                  {activeDetailTicket.media.find((m) => m.stage === "AFTER") ? (
                    <img
                      src={activeDetailTicket.media.find((m) => m.stage === "AFTER")?.url}
                      alt="After"
                      className="w-full h-28 object-cover rounded-xl border border-emerald-400"
                    />
                  ) : (
                    <div className="w-full h-28 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700 text-[10px] p-2 text-center border border-dashed border-amber-300">
                      Pending Officer Proof
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">
                Status Timeline:
              </span>
              <div className="space-y-2 border-l-2 border-blue-200 pl-3 text-xs">
                {activeDetailTicket.timeline.map((t, idx) => (
                  <div key={idx}>
                    <p className="font-bold text-slate-800">{t.status}</p>
                    <p className="text-[10px] text-slate-500">{t.remarks}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Officer details */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-slate-400">Assigned Officer:</span>
                <p className="font-bold text-slate-800">{activeDetailTicket.officer_name}</p>
              </div>
              {activeDetailTicket.officer_phone && (
                <a
                  href={`tel:${activeDetailTicket.officer_phone}`}
                  className="px-2.5 py-1 rounded-lg bg-[#0072CE] text-white font-bold text-[10px] flex items-center gap-1"
                >
                  <PhoneCall className="w-3 h-3" />
                  <span>Call Officer</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= LIVE CAMERA MODAL ================= */}
      {isCameraModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="max-w-xs w-full bg-slate-900 rounded-3xl overflow-hidden border border-slate-700 shadow-2xl flex flex-col">
            <div className="p-3 bg-slate-900 flex items-center justify-between border-b border-slate-800 text-white">
              <span className="text-xs font-black uppercase">MCD Live Camera</span>
              <button onClick={stopLiveCamera} className="p-1 rounded-full bg-slate-800 text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black w-full h-64 flex items-center justify-center overflow-hidden">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              <div className="absolute bottom-2 left-2 right-2 bg-slate-950/80 rounded-lg p-1.5 text-white font-mono text-[9px]">
                <div className="text-amber-300 truncate">📍 GPS: {latitude.toFixed(4)}, {longitude.toFixed(4)}</div>
                <div className="text-slate-300 truncate">📅 {new Date().toLocaleTimeString()} • Verified MCD Proof</div>
              </div>
            </div>

            <div className="p-4 bg-slate-950 flex flex-col items-center justify-center">
              <button
                type="button"
                onClick={capturePhotoFromStream}
                className="w-14 h-14 rounded-full bg-amber-400 active:scale-90 border-4 border-slate-900 ring-4 ring-amber-400/40 flex items-center justify-center shadow-lg"
              >
                <Camera className="w-6 h-6 text-slate-950" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= BOTTOM NAVIGATION BAR (Exact match to real app screenshots) ================= */}
      <div className="fixed bottom-0 inset-x-0 bg-[#0072CE] text-white z-40 px-3 py-2 flex items-center justify-around shadow-lg border-t border-[#005bb5]">
        {/* 1. Home */}
        <button
          onClick={() => setActiveTab("home")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
            activeTab === "home" ? "text-amber-300 font-extrabold" : "text-blue-100 hover:text-white"
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Home</span>
        </button>

        {/* 2. Notification */}
        <button
          onClick={() => setActiveTab("notifications")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all relative ${
            activeTab === "notifications" ? "text-amber-300 font-extrabold" : "text-blue-100 hover:text-white"
          }`}
        >
          <Bell className="w-4 h-4" />
          {unreadNotifsCount > 0 && (
            <span className="absolute -top-1 right-2 w-2 h-2 bg-amber-400 rounded-full" />
          )}
          <span>Notification</span>
        </button>

        {/* 3. Center Raised Plus (+) Button */}
        <div className="-mt-6">
          <button
            onClick={() => {
              setSubmittedTicket(null);
              setActiveTab("report");
            }}
            className="w-13 h-13 rounded-full bg-white text-[#0072CE] shadow-xl flex items-center justify-center border-4 border-[#0072CE] active:scale-90 transition-transform"
            title="Create New Complaint"
          >
            <PlusCircle className="w-8 h-8 text-[#0072CE]" />
          </button>
        </div>

        {/* 4. User Profile */}
        <button
          onClick={() => setActiveTab("my_tickets")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
            activeTab === "my_tickets" ? "text-amber-300 font-extrabold" : "text-blue-100 hover:text-white"
          }`}
        >
          <User className="w-4 h-4" />
          <span>User Profile</span>
        </button>

        {/* 5. Other */}
        <button
          onClick={() => setActiveTab("other")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
            activeTab === "other" ? "text-amber-300 font-extrabold" : "text-blue-100 hover:text-white"
          }`}
        >
          <Menu className="w-4 h-4" />
          <span>Other</span>
        </button>
      </div>
    </div>
  );
};
