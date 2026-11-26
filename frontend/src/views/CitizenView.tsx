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
  ArrowLeft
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
import delhiBanner from "../assets/delhi_qutub_banner.jpg";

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
  const [activeTab, setActiveTab] = useState<"home" | "report" | "my_tickets" | "near_me" | "notifications" | "ward">("home");
  const [categories, setCategories] = useState<Category[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [notifications, setNotifications] = useState<CivicNotification[]>([]);
  const [selectedFacilityCategory, setSelectedFacilityCategory] = useState<string>("ALL");
  const [expandedFacilityId, setExpandedFacilityId] = useState<string | null>(null);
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
      console.warn("Camera fallback to native input:", err);
      if (nativeCameraInputRef.current) {
        nativeCameraInputRef.current.click();
      } else {
        alert("Camera access denied or unavailable. You can choose a photo from your gallery.");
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

    // Superimpose Official MCD Civic Geo-stamp & Timestamp Watermark
    ctx.fillStyle = "rgba(0, 85, 170, 0.88)";
    ctx.fillRect(0, canvas.height - 46, canvas.width, 46);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`📍 MCD 311 • Fic City Geo-Stamped • Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`, 12, canvas.height - 26);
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
      setLocationError("Geolocation is not supported by your browser. Pick a Quick Ward preset.");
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
          setLocationError("GPS permission denied. Please allow location in browser settings or choose a preset.");
        } else {
          setLocationError("Unable to fetch GPS. You can choose a quick ward preset or type manually.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const applyWardPreset = (name: string, lat: number, lng: number, addr: string) => {
    setLatitude(lat);
    setLongitude(lng);
    setAccuracyMeters(5);
    setAddress(addr);
    setLocationError(null);
    setLocationSuccess(`Ward applied: ${name} (GPS locked ±5m)!`);
    setTimeout(() => setLocationSuccess(null), 3500);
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
      // Reset form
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

  const handleToggleFollow = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await toggleFollowComplaint(id);
      setComplaints((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (activeDetailTicket?.id === id) setActiveDetailTicket(updated);
    } catch (e) {
      console.error(e);
    }
  };

  const handleFeedbackSubmit = async (complaintId: string) => {
    try {
      const updated = await submitFeedback(complaintId, rating, feedbackText);
      setComplaints((prev) => prev.map((c) => (c.id === complaintId ? updated : c)));
      setActiveDetailTicket(updated);
      setFeedbackText("");
      alert(language === "hi" ? "आपकी रेटिंग दर्ज कर ली गई है!" : "Feedback submitted successfully!");
    } catch (e) {
      console.error(e);
    }
  };

  const handleReopen = async (complaintId: string) => {
    if (!reopenReason.trim()) {
      alert("Please state why resolution was unsatisfactory.");
      return;
    }
    try {
      const updated = await reopenComplaint(complaintId, reopenReason);
      setComplaints((prev) => prev.map((c) => (c.id === complaintId ? updated : c)));
      setActiveDetailTicket(updated);
      setReopenReason("");
    } catch (e) {
      console.error(e);
    }
  };

  const handleEscalate = async (complaintId: string) => {
    try {
      const updated = await escalateComplaint(complaintId, "Citizen requested urgent supervisor escalation");
      setComplaints((prev) => prev.map((c) => (c.id === complaintId ? updated : c)));
      setActiveDetailTicket(updated);
      alert(language === "hi" ? "शिकायत उच्च अधिकारी को एस्केलेट कर दी गई है!" : "Complaint escalated to Zonal Commissioner!");
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddComment = async (complaintId: string) => {
    if (!commentInput.trim()) return;
    try {
      await addComment(complaintId, commentInput, "Citizen");
      const updated = { ...activeDetailTicket! };
      updated.comments.push({
        id: `comm-${Date.now()}`,
        user: "Citizen",
        text: commentInput,
        timestamp: new Date().toISOString()
      });
      setActiveDetailTicket(updated);
      setCommentInput("");
    } catch (e) {
      console.error(e);
    }
  };

  // Category Icon mapper
  const getCategoryIcon = (code: string) => {
    switch (code) {
      case "GARBAGE": return <Trash2 className="w-5 h-5 text-amber-600" />;
      case "POTHOLE": return <Hammer className="w-5 h-5 text-orange-600" />;
      case "STREETLIGHT": return <Lightbulb className="w-5 h-5 text-yellow-600" />;
      case "DRAINAGE": return <Waves className="w-5 h-5 text-blue-600" />;
      case "WATERLOG": return <CloudRain className="w-5 h-5 text-sky-600" />;
      case "ANIMALS": return <Dog className="w-5 h-5 text-emerald-600" />;
      case "ENCROACHMENT": return <ShieldAlert className="w-5 h-5 text-rose-600" />;
      case "PARKS": return <Trees className="w-5 h-5 text-green-600" />;
      case "TOILETS": return <Bath className="w-5 h-5 text-indigo-600" />;
      case "DEAD_ANIMAL": return <Skull className="w-5 h-5 text-purple-600" />;
      case "AIR_POLLUTION": return <Wind className="w-5 h-5 text-teal-600" />;
      default: return <HelpCircle className="w-5 h-5 text-slate-600" />;
    }
  };

  // Complaint stats for Donut Chart (Screen 2)
  const totalComplaintsCount = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === "RESOLVED").length;
  const pendingCount = complaints.filter((c) => c.status !== "RESOLVED").length;
  const resolutionPct = totalComplaintsCount > 0 ? Math.round((resolvedCount / totalComplaintsCount) * 100) : 0;
  const unreadNotifsCount = notifications.filter((n) => !n.is_read).length;

  // Filtered lists
  const filteredComplaints = complaints.filter((c) => {
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    const matchesSearch =
      c.complaint_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.ward_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // What's Near Me facility categories list (Matching Screen 3 in App Store screenshot)
  const nearMeCategories = [
    { id: "SHOPPING", name: "Shopping Center", icon: <ShoppingBag className="w-5 h-5 text-[#0072CE]" /> },
    { id: "POLICE", name: "Police Station", icon: <Shield className="w-5 h-5 text-[#0072CE]" /> },
    { id: "SPORT", name: "Sport Complex", icon: <Dumbbell className="w-5 h-5 text-[#0072CE]" /> },
    { id: "SWIMMING", name: "Swimming Pool", icon: <Waves className="w-5 h-5 text-[#0072CE]" /> },
    { id: "MONUMENTS", name: "Monuments", icon: <Landmark className="w-5 h-5 text-[#0072CE]" /> },
    { id: "GYM", name: "Gym", icon: <Dumbbell className="w-5 h-5 text-[#0072CE]" /> },
    { id: "GOLF", name: "Golf Course", icon: <Compass className="w-5 h-5 text-[#0072CE]" /> },
    { id: "BARATGHAR", name: "Baratghar (Community Hall)", icon: <Building className="w-5 h-5 text-[#0072CE]" /> },
    { id: "ATM", name: "ATM", icon: <Building className="w-5 h-5 text-[#0072CE]" /> },
    { id: "SCHOOLS", name: "Schools", icon: <School className="w-5 h-5 text-[#0072CE]" /> },
    { id: "COURT", name: "Court / Zonal Office", icon: <Landmark className="w-5 h-5 text-[#0072CE]" /> },
    { id: "TOILETS", name: "Public Toilets", icon: <Bath className="w-5 h-5 text-[#0072CE]" /> },
    { id: "HOSPITAL", name: "Hospitals & Dispensaries", icon: <Hospital className="w-5 h-5 text-[#0072CE]" /> }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F0F4F8] pb-24 md:pb-10 font-sans">
      {/* Top App Status Header (Gov style) */}
      <div className="bg-[#0072CE] text-white px-4 py-3 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {activeTab !== "home" && (
            <button
              onClick={() => setActiveTab("home")}
              className="p-1.5 -ml-1 rounded-full hover:bg-white/10 active:scale-95 transition-all"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          )}
          <img
            src={mcdLogo}
            alt="MCD Emblem"
            className="w-8 h-8 rounded-full bg-white p-0.5 border border-amber-300 object-contain shadow-xs"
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

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("notifications")}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4 text-white" />
            {unreadNotifsCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-[#0072CE]" />
            )}
          </button>
        </div>
      </div>

      {/* Main Screen Content */}
      <div className="max-w-md mx-auto w-full px-3 py-3 space-y-4 flex-1">
        
        {/* ================= SCREEN 2: HOME SCREEN (MCD 311 APP DASHBOARD) ================= */}
        {activeTab === "home" && (
          <div className="space-y-3.5 animate-in fade-in duration-200">
            {/* Top Delhi Landmark Banner Card (Red Fort / Qutub Minar skyline) */}
            <div className="relative rounded-2xl overflow-hidden shadow-sm border border-slate-200 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 h-36">
              <img
                src={delhiBanner}
                alt="Delhi Heritage"
                className="w-full h-full object-cover object-center mix-blend-overlay opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent flex flex-col justify-end p-3 text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Mera MCD 311 At Your Fingertips
                </span>
                <h2 className="text-sm font-black leading-tight">
                  Clean, Green & Smart Delhi
                </h2>
                <p className="text-[10px] text-blue-100">
                  Direct civic grievance redressal for Karol Bagh Zone
                </p>
              </div>
            </div>

            {/* Complaint Chart Card (Exact replication of Screen 2 in screenshot) */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/90">
              <h3 className="text-xs font-black text-slate-800 mb-3 uppercase tracking-wide">
                Complaint Chart
              </h3>

              <div className="flex items-center justify-between gap-4">
                {/* Left: Stats breakdown */}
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

                {/* Right: SVG Donut Chart exactly like MCD 311 screenshot */}
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    {/* Background grey ring */}
                    <path
                      className="text-slate-200"
                      strokeWidth="4"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    {/* Resolved green ring */}
                    <path
                      className="text-emerald-500"
                      strokeDasharray={`${resolutionPct}, 100`}
                      strokeWidth="4"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    {/* Pending amber ring */}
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

            {/* MCD Services Section (Exact 3-column Grid from Screen 2 in screenshot) */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/90 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                  MCD Services
                </h3>
                <span className="text-[10px] text-[#0072CE] font-bold">
                  All 13 Categories
                </span>
              </div>

              {/* 3x3 Service Grid with Authentic MCD App Icons */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                {/* 1. MCD Portal / Ward Info */}
                <button
                  onClick={() => setActiveTab("ward")}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-center active:scale-95 group shadow-xs"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                    <Building className="w-6 h-6 text-[#0072CE]" />
                  </div>
                  <span className="text-[11px] font-black text-slate-800 leading-tight">
                    MCD
                  </span>
                  <span className="text-[9px] text-slate-400">Ward Info</span>
                </button>

                {/* 2. Complaints */}
                <button
                  onClick={() => setActiveTab("report")}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-center active:scale-95 group shadow-xs"
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                    <FileText className="w-6 h-6 text-amber-600" />
                  </div>
                  <span className="text-[11px] font-black text-slate-800 leading-tight">
                    Complaints
                  </span>
                  <span className="text-[9px] text-slate-400">Raise Issue</span>
                </button>

                {/* 3. Air Pollution Complaint */}
                <button
                  onClick={() => {
                    const airCat = categories.find((c) => c.code === "AIR_POLLUTION");
                    if (airCat) setSelectedCatId(airCat.id);
                    setActiveTab("report");
                  }}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-center active:scale-95 group shadow-xs"
                >
                  <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                    <Wind className="w-6 h-6 text-teal-600" />
                  </div>
                  <span className="text-[11px] font-black text-slate-800 leading-tight">
                    Air Pollution
                  </span>
                  <span className="text-[9px] text-slate-400">Dust & Smog</span>
                </button>

                {/* 4. What's Near Me */}
                <button
                  onClick={() => setActiveTab("near_me")}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-center active:scale-95 group shadow-xs"
                >
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                    <Compass className="w-6 h-6 text-indigo-600" />
                  </div>
                  <span className="text-[11px] font-black text-slate-800 leading-tight">
                    What's Near Me
                  </span>
                  <span className="text-[9px] text-slate-400">Civic Radar</span>
                </button>

                {/* 5. Sanitation / Dhalao */}
                <button
                  onClick={() => {
                    const garbCat = categories.find((c) => c.code === "GARBAGE");
                    if (garbCat) setSelectedCatId(garbCat.id);
                    setActiveTab("report");
                  }}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-center active:scale-95 group shadow-xs"
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                    <Truck className="w-6 h-6 text-emerald-600" />
                  </div>
                  <span className="text-[11px] font-black text-slate-800 leading-tight">
                    Sanitation
                  </span>
                  <span className="text-[9px] text-slate-400">Dhalao / Dump</span>
                </button>

                {/* 6. Streetlight & Potholes */}
                <button
                  onClick={() => {
                    const potholeCat = categories.find((c) => c.code === "POTHOLE");
                    if (potholeCat) setSelectedCatId(potholeCat.id);
                    setActiveTab("report");
                  }}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-center active:scale-95 group shadow-xs"
                >
                  <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                    <Hammer className="w-6 h-6 text-orange-600" />
                  </div>
                  <span className="text-[11px] font-black text-slate-800 leading-tight">
                    Roads & Light
                  </span>
                  <span className="text-[9px] text-slate-400">PWD / Repairs</span>
                </button>
              </div>
            </div>

            {/* Recent Ward Complaints Feed */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-800">
                    Active Complaints (Karol Bagh)
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Tap to view timeline or upvote
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("my_tickets")}
                  className="text-[11px] font-bold text-[#0072CE] hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="space-y-2.5">
                {complaints.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setActiveDetailTicket(item)}
                    className="p-3 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-slate-50 cursor-pointer transition-all flex items-center justify-between gap-2.5 shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                        {getCategoryIcon(item.category_id)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-[#0072CE]">
                            {item.complaint_number}
                          </span>
                          <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded-full ${
                            item.status === "RESOLVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}>
                            {item.status}
                          </span>
                        </div>
                        <h5 className="text-xs font-bold text-slate-800 line-clamp-1">
                          {item.title}
                        </h5>
                        <p className="text-[10px] text-slate-400 line-clamp-1">
                          {item.address}
                        </p>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= SCREEN 3: WHAT'S NEAR ME (Exact match to 3rd screenshot) ================= */}
        {activeTab === "near_me" && (
          <div className="space-y-3 animate-in fade-in duration-200">
            {/* Top screen header */}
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

            {/* Vertical list of facilities with blue circular icons (Matching App Store screenshot) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
              {nearMeCategories.map((cat) => {
                const isExpanded = expandedFacilityId === cat.id;
                const matchedFacilities = facilities.filter(
                  (f) =>
                    f.type === cat.id ||
                    (cat.id === "SHOPPING" && f.type === "ATM") ||
                    (cat.id === "SPORT" && f.type === "PARK") ||
                    (cat.id === "MONUMENTS" && f.type === "PARK") ||
                    (cat.id === "BARATGHAR" && f.type === "SCHOOL")
                );

                return (
                  <div key={cat.id} className="transition-colors">
                    <button
                      onClick={() => setExpandedFacilityId(isExpanded ? null : cat.id)}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50/80 active:bg-blue-50/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 shadow-xs">
                          {cat.icon}
                        </div>
                        <span className="text-xs font-bold text-slate-800">
                          {cat.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-400">
                        <span className="text-[10px] font-bold text-blue-600">
                          {matchedFacilities.length > 0 ? `${matchedFacilities.length} nearby` : "View"}
                        </span>
                        <ChevronRight className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-90 text-[#0072CE]" : ""}`} />
                      </div>
                    </button>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="bg-slate-50/90 px-4 py-3 border-t border-slate-100 space-y-2.5">
                        {matchedFacilities.length === 0 ? (
                          <p className="text-xs text-slate-500 py-1">
                            No listed facilities within immediate 1 km. Search expanded radius.
                          </p>
                        ) : (
                          matchedFacilities.map((fac) => (
                            <div
                              key={fac.id}
                              className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-1.5"
                            >
                              <div className="flex items-start justify-between">
                                <h5 className="text-xs font-bold text-slate-900">
                                  {fac.name}
                                </h5>
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-md">
                                  {fac.distance_km} km
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                <span>{fac.address}</span>
                              </p>
                              <div className="flex items-center justify-between pt-1 text-xs">
                                {fac.phone && (
                                  <a
                                    href={`tel:${fac.phone}`}
                                    className="text-[#0072CE] font-bold flex items-center gap-1"
                                  >
                                    <PhoneCall className="w-3 h-3" />
                                    <span>Call</span>
                                  </a>
                                )}
                                <a
                                  href={`https://maps.google.com/?q=${fac.latitude},${fac.longitude}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="ml-auto px-2.5 py-1 rounded-lg bg-[#0072CE] text-white font-bold text-[10px] flex items-center gap-1"
                                >
                                  <Navigation className="w-3 h-3 text-white" />
                                  <span>Directions</span>
                                </a>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= SCREEN 4: CREATE NEW COMPLAINT (Exact match to 4th screenshot) ================= */}
        {activeTab === "report" && (
          <div className="space-y-3.5 animate-in fade-in duration-200">
            {/* Header with back button */}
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
                MCD Form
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
                {/* 1. Large Photo Upload Box (Matching 4th screenshot) */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
                  <span className="text-xs font-bold text-slate-700 block">
                    Upload Incident Photos (Up to 3)
                  </span>

                  {/* Big Picture placeholder box like MCD 311 */}
                  <div className="w-full h-44 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center p-3 relative overflow-hidden group">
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

                  {/* Camera & Gallery Action Buttons */}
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

                {/* 2. Select Category Dropdown (Matching 4th screenshot) */}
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

                {/* 3. Complaint Address & Live GPS */}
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

                  {/* Embedded Location Map Preview Box (Screen 4 map preview) */}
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

                {/* 4. Description */}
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

        {/* ================= MY TICKETS TAB ================= */}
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
                  My Complaints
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

        {/* ================= NOTIFICATIONS TAB ================= */}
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
                  Notifications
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

        {/* ================= WARD INFO TAB ================= */}
        {activeTab === "ward" && (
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
                  MCD Ward Directory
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

      {/* ================= BOTTOM NAVIGATION BAR (Exact Replication of MCD 311 App Bar) ================= */}
      <div className="fixed bottom-0 inset-x-0 bg-[#0072CE] text-white z-40 px-4 py-2 flex items-center justify-between shadow-lg border-t border-[#005bb5]">
        {/* 1. Home */}
        <button
          onClick={() => setActiveTab("home")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
            activeTab === "home" ? "text-amber-300 scale-105" : "text-blue-100 hover:text-white"
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Home</span>
        </button>

        {/* 2. Notifications */}
        <button
          onClick={() => setActiveTab("notifications")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all relative ${
            activeTab === "notifications" ? "text-amber-300 scale-105" : "text-blue-100 hover:text-white"
          }`}
        >
          <Bell className="w-4 h-4" />
          {unreadNotifsCount > 0 && (
            <span className="absolute -top-1 right-1 w-2 h-2 bg-amber-400 rounded-full" />
          )}
          <span>Alerts</span>
        </button>

        {/* 3. Center Floating Report (+) Button (Screenshot style) */}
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

        {/* 4. My Complaints */}
        <button
          onClick={() => setActiveTab("my_tickets")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
            activeTab === "my_tickets" ? "text-amber-300 scale-105" : "text-blue-100 hover:text-white"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Profile</span>
        </button>

        {/* 5. What's Near Me */}
        <button
          onClick={() => setActiveTab("near_me")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
            activeTab === "near_me" ? "text-amber-300 scale-105" : "text-blue-100 hover:text-white"
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Near Me</span>
        </button>
      </div>
    </div>
  );
};
