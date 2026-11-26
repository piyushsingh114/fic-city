import { Complaint, Category, Ward, Announcement, User, AdminStats, Facility, CivicNotification } from "../types";
import { initialCategories, initialWards, initialComplaints, initialAnnouncements, initialOfficers, initialFacilities, initialNotifications } from "../data/mockData";

class ClientDatabase {
  private categories: Category[];
  private wards: Ward[];
  private complaints: Complaint[];
  private announcements: Announcement[];
  private officers: User[];
  private facilities: Facility[];
  private notifications: CivicNotification[];
  private followedComplaintIds: Set<string>;
  private nextTicketIndex: number = 106;

  constructor() {
    this.categories = this.loadFromStorage("fic_categories", initialCategories);
    this.wards = this.loadFromStorage("fic_wards", initialWards);
    this.complaints = this.loadFromStorage("fic_complaints", initialComplaints);
    this.announcements = this.loadFromStorage("fic_announcements", initialAnnouncements);
    this.officers = this.loadFromStorage("fic_officers", initialOfficers);
    this.facilities = this.loadFromStorage("fic_facilities", initialFacilities);
    this.notifications = this.loadFromStorage("fic_notifications", initialNotifications);
    this.followedComplaintIds = new Set(this.loadFromStorage("fic_followed_ids", ["comp-101"]));
  }

  private loadFromStorage<T>(key: string, fallback: T): T {
    try {
      const stored = localStorage.getItem(key);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn(`Failed to read ${key} from localStorage, using fallback:`, e);
    }
    return fallback;
  }

  private saveToStorage(key: string, data: any) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn(`Failed to write ${key} to localStorage:`, e);
    }
  }

  // --- HAIVERSINE DISTANCE (KM) ---
  public calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  public getCategories(): Category[] {
    return this.categories;
  }

  public getWards(): Ward[] {
    return this.wards;
  }

  public getAnnouncements(): Announcement[] {
    return this.announcements;
  }

  public getOfficers(): User[] {
    return this.officers;
  }

  public getFacilities(type?: string): Facility[] {
    if (!type || type === "ALL") return this.facilities;
    return this.facilities.filter(f => f.type === type);
  }

  public getNotifications(): CivicNotification[] {
    return this.notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public markNotificationRead(id: string): void {
    const n = this.notifications.find(item => item.id === id);
    if (n) {
      n.is_read = true;
      this.saveToStorage("fic_notifications", this.notifications);
    }
  }

  public createAnnouncement(payload: { title: string; message: string; ward_id?: string; priority?: string }): Announcement {
    const ward = this.wards.find(w => w.id === payload.ward_id);
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      ward_id: payload.ward_id || null,
      ward_name: ward ? ward.name_en : "All Delhi Wards",
      title: payload.title,
      message: payload.message,
      priority: (payload.priority as any) || "MEDIUM",
      created_at: new Date().toISOString()
    };
    this.announcements.unshift(newAnn);
    this.saveToStorage("fic_announcements", this.announcements);

    // Push to citizen notifications
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      complaint_id: newAnn.id,
      complaint_number: "FC-BROADCAST",
      title: `Municipal Alert: ${newAnn.title}`,
      message: newAnn.message,
      type: "BROADCAST",
      timestamp: new Date().toISOString(),
      is_read: false
    });
    this.saveToStorage("fic_notifications", this.notifications);

    return newAnn;
  }

  // --- DUPLICATE DETECTION WITHIN 50 METERS ---
  public findDuplicatesNearby(lat: number, lng: number, categoryId?: string, radiusMeters = 50): Complaint[] {
    const radiusKm = radiusMeters / 1000;
    return this.complaints
      .filter(c => c.status !== "RESOLVED" && (!categoryId || c.category_id === categoryId))
      .map(c => {
        const distKm = this.calculateDistance(lat, lng, c.latitude, c.longitude);
        return {
          ...c,
          distanceMeters: Math.round(distKm * 1000)
        };
      })
      .filter(c => c.distanceMeters <= radiusMeters)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }

  public getComplaints(filters: Record<string, string> = {}): Complaint[] {
    let list = [...this.complaints];

    if (filters.status && filters.status !== "ALL") {
      list = list.filter(c => c.status === filters.status);
    }
    if (filters.citizen_id) {
      list = list.filter(c => c.citizen_id === filters.citizen_id);
    }
    if (filters.ward_id) {
      list = list.filter(c => c.ward_id === filters.ward_id);
    }
    if (filters.category_id) {
      list = list.filter(c => c.category_id === filters.category_id);
    }
    if (filters.search) {
      const term = filters.search.toLowerCase();
      list = list.filter(c =>
        c.complaint_number.toLowerCase().includes(term) ||
        c.title.toLowerCase().includes(term) ||
        c.address.toLowerCase().includes(term) ||
        c.category_name.toLowerCase().includes(term)
      );
    }

    // Public privacy sanitization: mask citizen phone numbers
    return list.map(c => ({
      ...c,
      citizen_phone: c.is_anonymous ? "ANONYMOUS" : c.citizen_phone ? c.citizen_phone.replace(/(\d{2})\d{6}(\d{2})/, "$1******$2") : "CONFIDENTIAL",
      is_followed: this.followedComplaintIds.has(c.id)
    })).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public getNearbyComplaints(lat: number, lng: number, radiusMeters = 1000): Complaint[] {
    const radiusKm = radiusMeters / 1000;
    return this.complaints
      .map(c => ({
        ...c,
        distanceMeters: Math.round(this.calculateDistance(lat, lng, c.latitude, c.longitude) * 1000),
        is_followed: this.followedComplaintIds.has(c.id)
      }))
      .filter(c => c.distanceMeters <= radiusMeters && c.status !== "RESOLVED")
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }

  public getComplaintById(idOrNum: string): Complaint | undefined {
    const term = idOrNum.trim().toUpperCase();
    const c = this.complaints.find(item => item.id === idOrNum || item.complaint_number.toUpperCase() === term);
    if (!c) return undefined;
    return {
      ...c,
      is_followed: this.followedComplaintIds.has(c.id)
    };
  }

  public createComplaint(data: any): Complaint {
    const id = `comp-${this.nextTicketIndex}`;
    const complaint_number = `FC-2026-${String(this.nextTicketIndex).padStart(6, "0")}`;
    this.nextTicketIndex++;

    const category = this.categories.find(c => c.id === data.category_id) || this.categories[0];
    const ward = data.ward_id ? this.wards.find(w => w.id === data.ward_id) || this.wards[0] : this.wards[0];

    // SLA hours calculation
    const slaHours = data.sla_hours || category.default_sla_hours || 24;
    const sla_deadline = new Date(Date.now() + 1000 * 60 * 60 * slaHours).toISOString();

    const assignedOfficer = this.officers[0];

    const newTicket: Complaint = {
      id,
      complaint_number,
      citizen_id: data.citizen_id || "user-cit-1",
      citizen_name: data.is_anonymous ? "Anonymous Citizen" : data.citizen_name || "Concerned Citizen",
      citizen_phone: data.is_anonymous ? "ANONYMOUS" : data.citizen_phone || "9876543210",
      category_id: category.id,
      category_name: category.name_en,
      sub_category_name: data.sub_category_name || category.subcategories[0]?.name_en || "General Civic Issue",
      department_id: category.department_id,
      ward_id: ward.id,
      ward_name: ward.name_en,
      zone_name: ward.zone_name,
      assigned_officer_id: assignedOfficer ? assignedOfficer.id : null,
      officer_name: assignedOfficer ? `${assignedOfficer.full_name} (JE)` : "FC Officer Assigned",
      officer_phone: assignedOfficer ? assignedOfficer.phone_number : "+91 98765 43211",
      title: data.title || `${category.name_en} Issue`,
      description: data.description || "Civic complaint registered via Fic City portal.",
      voice_note_url: data.voice_note_url || null,
      latitude: parseFloat(data.latitude) || 28.6514,
      longitude: parseFloat(data.longitude) || 77.1907,
      address: data.address || `${ward.name_en}, New Delhi`,
      landmark: data.landmark || "",
      is_anonymous: Boolean(data.is_anonymous),
      status: "ASSIGNED",
      priority: data.priority || category.subcategories[0]?.priority || "MEDIUM",
      source: data.source || "WEB_PORTAL",
      upvotes_count: 1,
      created_at: new Date().toISOString(),
      sla_deadline,
      is_escalated: false,
      media: data.media || [],
      comments: [],
      timeline: [
        {
          status: "SUBMITTED",
          timestamp: new Date().toISOString(),
          remarks: "Grievance registered with verified live GPS coordinates"
        },
        {
          status: "ASSIGNED",
          timestamp: new Date(Date.now() + 1000 * 60).toISOString(),
          remarks: `Auto-assigned to Junior Engineer ${assignedOfficer?.full_name || 'Rajesh Verma'} (${assignedOfficer?.employee_id || 'FC-SAN-1044'})`
        }
      ]
    };

    this.complaints.unshift(newTicket);
    this.saveToStorage("fic_complaints", this.complaints);

    // Auto notification
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      complaint_id: newTicket.id,
      complaint_number: newTicket.complaint_number,
      title: "Complaint Registered & Assigned",
      message: `Your complaint #${newTicket.complaint_number} has been assigned to Junior Engineer ${newTicket.officer_name}. Resolution deadline: ${new Date(newTicket.sla_deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
      type: "STATUS_CHANGE",
      timestamp: new Date().toISOString(),
      is_read: false
    });
    this.saveToStorage("fic_notifications", this.notifications);

    return newTicket;
  }

  public updateComplaintStatus(
    id: string,
    status: any,
    remarks: string,
    officerId?: string,
    proofMediaUrl?: string,
    rejectionReason?: string
  ): Complaint {
    const complaint = this.getComplaintById(id);
    if (!complaint) throw new Error("Complaint not found");

    if (status === "RESOLVED" && !proofMediaUrl) {
      throw new Error("Mandatory: 'After' resolution photo proof must be attached before marking as RESOLVED.");
    }

    if (status === "REJECTED" && !rejectionReason && !remarks) {
      throw new Error("Mandatory: Formal justification reason must be provided before rejecting a civic complaint.");
    }

    complaint.status = status;
    if (status === "RESOLVED") {
      complaint.resolved_at = new Date().toISOString();
    }

    if (proofMediaUrl) {
      complaint.media.push({
        id: `med-${Date.now()}`,
        url: proofMediaUrl,
        type: "PHOTO",
        stage: "AFTER",
        uploaded_at: new Date().toISOString(),
        is_live_verified: true
      });
    }

    const effectiveRemarks = rejectionReason
      ? `REJECTED: ${rejectionReason}. Remarks: ${remarks || 'None'}`
      : (remarks || `Status transitioned to ${status}`);

    complaint.timeline.push({
      status,
      timestamp: new Date().toISOString(),
      remarks: effectiveRemarks
    });

    this.saveToStorage("fic_complaints", this.complaints);

    // Add status notification
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      complaint_id: complaint.id,
      complaint_number: complaint.complaint_number,
      title: `Status Updated: ${status}`,
      message: `Complaint #${complaint.complaint_number} has been updated to ${status}. Remarks: ${effectiveRemarks}`,
      type: "STATUS_CHANGE",
      timestamp: new Date().toISOString(),
      is_read: false
    });
    this.saveToStorage("fic_notifications", this.notifications);

    return complaint;
  }

  public toggleFollowComplaint(id: string): boolean {
    if (this.followedComplaintIds.has(id)) {
      this.followedComplaintIds.delete(id);
    } else {
      this.followedComplaintIds.add(id);
    }
    this.saveToStorage("fic_followed_ids", Array.from(this.followedComplaintIds));
    return this.followedComplaintIds.has(id);
  }

  public upvoteComplaint(id: string): Complaint {
    const c = this.getComplaintById(id);
    if (!c) throw new Error("Ticket not found");
    c.upvotes_count = (c.upvotes_count || 0) + 1;
    this.saveToStorage("fic_complaints", this.complaints);
    return c;
  }

  public submitFeedback(id: string, rating: number, review?: string): Complaint {
    const c = this.getComplaintById(id);
    if (!c) throw new Error("Ticket not found");
    c.feedback = {
      rating,
      review: review || "",
      submitted_at: new Date().toISOString()
    };
    this.saveToStorage("fic_complaints", this.complaints);
    return c;
  }

  public reopenComplaint(id: string, reason: string): Complaint {
    const c = this.getComplaintById(id);
    if (!c) throw new Error("Ticket not found");
    c.status = "REOPENED";
    c.is_escalated = true;
    c.timeline.push({
      status: "REOPENED",
      timestamp: new Date().toISOString(),
      remarks: `Reopened by citizen: ${reason}`
    });
    this.saveToStorage("fic_complaints", this.complaints);

    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      complaint_id: c.id,
      complaint_number: c.complaint_number,
      title: `Complaint Reopened: #${c.complaint_number}`,
      message: `Citizen reopened this complaint. Re-investigation initiated under Zonal Supervisor.`,
      type: "ESCALATION",
      timestamp: new Date().toISOString(),
      is_read: false
    });
    this.saveToStorage("fic_notifications", this.notifications);

    return c;
  }

  public escalateComplaint(id: string, reason?: string): Complaint {
    const c = this.getComplaintById(id);
    if (!c) throw new Error("Ticket not found");
    c.is_escalated = true;
    c.priority = "CRITICAL";
    c.timeline.push({
      status: c.status,
      timestamp: new Date().toISOString(),
      remarks: `⚠️ ESCALATED TO COMMISSIONER: ${reason || "Citizen manual escalation"}`
    });
    this.saveToStorage("fic_complaints", this.complaints);
    return c;
  }

  public addComment(id: string, text: string, user_name: string) {
    const c = this.getComplaintById(id);
    if (!c) throw new Error("Ticket not found");
    const comment = {
      id: `comm-${Date.now()}`,
      user: user_name,
      text,
      timestamp: new Date().toISOString()
    };
    c.comments.push(comment);
    this.saveToStorage("fic_complaints", this.complaints);
    return comment;
  }

  public getAdminStats(): AdminStats {
    const total = this.complaints.length;
    const resolved = this.complaints.filter(c => c.status === "RESOLVED").length;
    const inProgress = this.complaints.filter(c => c.status === "IN_PROGRESS").length;
    const pending = this.complaints.filter(c => c.status === "SUBMITTED" || c.status === "ASSIGNED").length;
    const overdue = this.complaints.filter(
      c => c.status !== "RESOLVED" && new Date(c.sla_deadline) < new Date()
    ).length;

    const categoryCounts: Record<string, number> = {};
    for (const c of this.complaints) {
      categoryCounts[c.category_name] = (categoryCounts[c.category_name] || 0) + 1;
    }

    const wardCounts: Record<string, number> = {};
    for (const c of this.complaints) {
      wardCounts[c.ward_name] = (wardCounts[c.ward_name] || 0) + 1;
    }

    return {
      total,
      resolved,
      inProgress,
      pending,
      overdue,
      slaCompliancePercentage: total > 0 ? Math.round(((total - overdue) / total) * 100) : 100,
      avgResolutionHours: 18.4,
      citizenSatisfactionScore: 4.6,
      categoryCounts,
      wardCounts
    };
  }

  public processChatMessage(message: string, userId = "user-cit-1"): any {
    const cleanMsg = message.trim();
    const lower = cleanMsg.toLowerCase();

    // Check for ticket search
    const ticketMatch = cleanMsg.match(/FC-2026-(\d+)/i) || cleanMsg.match(/#?(\d{6})/i);
    if (ticketMatch || lower.includes("track") || lower.includes("status") || lower.includes("स्थिति")) {
      const ticket = ticketMatch
        ? this.getComplaintById(ticketMatch[0].startsWith("FC-") ? ticketMatch[0] : `FC-2026-${ticketMatch[1]}`)
        : this.complaints[0];

      if (ticket) {
        return {
          text: `📌 **Complaint #${ticket.complaint_number} Status:**\n- **Issue:** ${ticket.title}\n- **Current Status:** ${ticket.status}\n- **Assigned Officer:** ${ticket.officer_name}\n- **SLA Deadline:** ${new Date(ticket.sla_deadline).toLocaleString()}\n\n${ticket.status === "RESOLVED" ? "✅ Resolved! Please rate our service." : "Remediation work is actively underway."}`,
          action: "COMPLAINT_DETAILS",
          data: ticket,
          quickReplies: ["Rate Resolution 5⭐", "Escalate Complaint", "Call Officer", "Main Menu"]
        };
      }
    }

    // Facilities query (What's near me)
    if (lower.includes("near me") || lower.includes("police") || lower.includes("hospital") || lower.includes("toilet") || lower.includes("अस्पताल") || lower.includes("थाना")) {
      return {
        text: "📍 **What's Near Me (Civic Radar):**\n- 🚓 **Karol Bagh Police Station** (0.4 km) • Ph: 011-28723222\n- 🏥 **Sir Ganga Ram Hospital** (1.2 km) • Ph: 011-25750000\n- 🚻 **Sulabh Public Toilet** (0.3 km) • Open till 11 PM\n- 🌳 **Ajmal Khan Park** (0.6 km)",
        action: "NEAR_ME",
        quickReplies: ["Police Station", "Hospitals", "Public Toilets", "ATMs"]
      };
    }

    // Issue Filing
    if (lower.includes("pothole") || lower.includes("garbage") || lower.includes("kachra") || lower.includes("light") || lower.includes("water") || lower.includes("pollution") || lower.includes("smoke") || lower.includes("शिकायत")) {
      let catName = "Garbage & Sanitation";
      if (lower.includes("pothole") || lower.includes("road") || lower.includes("gaddha")) {
        catName = "Pothole & Road Damage";
      } else if (lower.includes("light") || lower.includes("dark")) {
        catName = "Streetlight & Poles";
      } else if (lower.includes("pollution") || lower.includes("smoke") || lower.includes("dust") || lower.includes("burning")) {
        catName = "Air Pollution & Dust Control";
      }

      return {
        text: `I've categorized this under **${catName}**.\n\nPlease provide your location or tap "Use Current GPS" to file immediately.`,
        action: "REQUEST_LOCATION",
        quickReplies: ["Use Current GPS", "Karol Bagh Metro Gate 2", "Rohini Sector 7 Market", "Civil Lines"]
      };
    }

    return {
      text: "Namaste! I am your **Fic City Civic Assistant**.\n\nI can help you report issues (garbage, potholes, air pollution), track complaint numbers, find nearby facilities, or connect with your ward councillor.",
      action: "GENERAL_GREETING",
      quickReplies: ["Report an Issue", "Track My Complaint", "What's Near Me", "Helpline Numbers"]
    };
  }
}

export const clientDb = new ClientDatabase();
