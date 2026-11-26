import {
  BUDGET_RANGES,
  COMPANY_NAME,
  CONFIGURATIONS,
  LEAD_SOURCES,
  Lead,
  LeadSource,
  PrimaryStatus,
  SubStatusDetails,
  UserProfile,
} from '../types/crm';
import { CreateLeadInput } from '../services/firestoreService';

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getLocalDateKey(d: Date = new Date()): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getLocalDateTimeValue(d: Date = new Date()): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function isToday(dateStr?: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function isOverdue(dateStr?: string, status?: PrimaryStatus): boolean {
  if (!dateStr) return false;
  if (status === 'Booking' || status === 'Not Interested') return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() < Date.now();
}

export function isWithinDays(dateStr: string, days: number): boolean {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return d.getTime() >= cutoff;
}

export function formatShortDateTime(dateStr?: string): string {
  if (!dateStr) return 'Not scheduled';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatINRCompact(rupees: number): string {
  if (!rupees || rupees <= 0) return '₹0';
  if (rupees >= 10000000) {
    return `₹${(rupees / 10000000).toFixed(2)} Cr`;
  }
  if (rupees >= 100000) {
    return `₹${(rupees / 100000).toFixed(2)} L`;
  }
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

export function formatSubStatusSummary(
  status: PrimaryStatus,
  selectedDropdown: string,
  details: SubStatusDetails
): string {
  switch (status) {
    case 'Site Visit Scheduled': {
      const parts = [
        details.projectName?.trim(),
        details.meetingLocation?.trim(),
        details.scheduledDateTime ? formatShortDateTime(details.scheduledDateTime) : '',
      ].filter(Boolean);
      return parts.length ? parts.join(' · ') : 'Site Visit Confirmed';
    }
    case 'Site Visit Rescheduled': {
      const parts = [
        details.newDateTime ? `New: ${formatShortDateTime(details.newDateTime)}` : '',
        details.rescheduleReason?.trim(),
      ].filter(Boolean);
      return parts.length ? parts.join(' · ') : 'Visit Rescheduled';
    }
    case 'Meeting Scheduled': {
      const parts = [
        details.projectOrOffice?.trim(),
        details.scheduledDateTime ? formatShortDateTime(details.scheduledDateTime) : '',
      ].filter(Boolean);
      return parts.length ? parts.join(' · ') : 'Meeting Confirmed';
    }
    case 'Meeting Rescheduled': {
      return details.newDateTime
        ? `New: ${formatShortDateTime(details.newDateTime)}`
        : 'Meeting Rescheduled';
    }
    case 'SV Done': {
      const parts = [
        details.projectVisited?.trim(),
        details.feedbackScore ? `Feedback ${details.feedbackScore}/5` : '',
      ].filter(Boolean);
      return parts.length ? parts.join(' · ') : 'Site Visit Completed';
    }
    case 'Meeting Done': {
      const parts = [
        details.projectDiscussed?.trim(),
        details.nextAction?.trim() ? `Next: ${details.nextAction.trim()}` : '',
      ].filter(Boolean);
      return parts.length ? parts.join(' · ') : 'Meeting Completed';
    }
    case 'Negotiation': {
      const base = details.negotiationStage || selectedDropdown || 'Negotiation Active';
      return details.negotiationDetail?.trim()
        ? `${base} · ${details.negotiationDetail.trim()}`
        : base;
    }
    case 'Booking': {
      const parts = [
        details.projectName?.trim(),
        details.unitNo?.trim() ? `Unit ${details.unitNo.trim()}` : '',
        details.agreementValue
          ? `${formatINRCompact(details.agreementValue)} (${details.brokeragePercent ?? 2}%)`
          : '',
      ].filter(Boolean);
      return parts.length ? parts.join(' · ') : 'Unit Booked';
    }
    default:
      return selectedDropdown || status;
  }
}

export interface StatusStyle {
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
  category: 'success' | 'amber' | 'danger' | 'neutral';
}

export function getStatusStyle(status: PrimaryStatus): StatusStyle {
  switch (status) {
    case 'Booking':
    case 'SV Done':
    case 'Meeting Done':
      return {
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-800',
        badgeBorder: 'border-emerald-200',
        dotColor: 'bg-emerald-600',
        category: 'success',
      };
    case 'Called & Follow-Up':
    case 'Site Visit Scheduled':
    case 'Meeting Scheduled':
    case 'Negotiation':
      return {
        badgeBg: 'bg-amber-50',
        badgeText: 'text-amber-800',
        badgeBorder: 'border-amber-200',
        dotColor: 'bg-amber-600',
        category: 'amber',
      };
    case 'Not Interested':
    case 'Site Visit Rescheduled':
    case 'Meeting Rescheduled':
      return {
        badgeBg: 'bg-rose-50',
        badgeText: 'text-rose-800',
        badgeBorder: 'border-rose-200',
        dotColor: 'bg-rose-600',
        category: 'danger',
      };
    case 'No Response':
    default:
      return {
        badgeBg: 'bg-slate-100',
        badgeText: 'text-slate-700',
        badgeBorder: 'border-slate-200',
        dotColor: 'bg-slate-500',
        category: 'neutral',
      };
  }
}

export function getLeadProjectName(lead: Lead): string {
  return (
    lead.subStatusDetails?.projectName ||
    lead.subStatusDetails?.projectVisited ||
    lead.subStatusDetails?.projectOrOffice ||
    lead.subStatusDetails?.projectDiscussed ||
    `${lead.configuration} in ${lead.targetLocation}`
  );
}

function toGCalTimestamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export function buildGoogleCalendarUrl(lead: Lead): string {
  const project = getLeadProjectName(lead);
  const targetDateStr =
    lead.subStatusDetails?.scheduledDateTime ||
    lead.subStatusDetails?.newDateTime ||
    lead.nextFollowUp;
  const start = targetDateStr ? new Date(targetDateStr) : new Date(Date.now() + 3600000);
  const validStart = Number.isNaN(start.getTime()) ? new Date(Date.now() + 3600000) : start;
  const end = new Date(validStart.getTime() + 60 * 60 * 1000);

  const title = encodeURIComponent(
    `${lead.primaryStatus}: ${lead.firstName} ${lead.lastName} (${lead.configuration})`
  );
  const details = encodeURIComponent(
    `Client: ${lead.firstName} ${lead.lastName}\nPhone: +91 ${lead.mobileNumber}\nProject / Focus: ${project}\nBudget: ${lead.budgetRange}\nStatus: ${lead.primaryStatus} — ${lead.subStatus}\nRemark: ${lead.employeeRemark}\n\nScheduled via ${COMPANY_NAME} CRM`
  );
  const location = encodeURIComponent(
    lead.subStatusDetails?.meetingLocation || `${lead.targetLocation}, Pune`
  );
  const dates = `${toGCalTimestamp(validStart)}/${toGCalTimestamp(end)}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}

export function downloadLeadIcsFile(lead: Lead): void {
  const project = getLeadProjectName(lead);
  const targetDateStr =
    lead.subStatusDetails?.scheduledDateTime ||
    lead.subStatusDetails?.newDateTime ||
    lead.nextFollowUp;
  const start = targetDateStr ? new Date(targetDateStr) : new Date(Date.now() + 3600000);
  const validStart = Number.isNaN(start.getTime()) ? new Date(Date.now() + 3600000) : start;
  const end = new Date(validStart.getTime() + 60 * 60 * 1000);

  const loc = lead.subStatusDetails?.meetingLocation || `${lead.targetLocation}, Pune`;
  const summary = `${lead.primaryStatus}: ${lead.firstName} ${lead.lastName} (${lead.configuration})`;
  const desc = `Client: ${lead.firstName} ${lead.lastName} | Phone: +91 ${lead.mobileNumber} | Project: ${project} | Budget: ${lead.budgetRange} | ${COMPANY_NAME}`;

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${COMPANY_NAME}//Channel Partner CRM//EN`,
    'BEGIN:VEVENT',
    `UID:${lead.id}@xenithadvisory.in`,
    `DTSTAMP:${toGCalTimestamp(new Date())}`,
    `DTSTART:${toGCalTimestamp(validStart)}`,
    `DTEND:${toGCalTimestamp(end)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    `LOCATION:${loc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `xenith-${lead.firstName.toLowerCase()}-${lead.lastName.toLowerCase()}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface WhatsAppTemplate {
  id: string;
  language: 'English' | 'Marathi' | 'Hindi';
  title: string;
  message: string;
}

export function buildWhatsAppTemplates(lead: Lead, senderName: string): WhatsAppTemplate[] {
  const project = getLeadProjectName(lead);
  return [
    {
      id: 'en-sv',
      language: 'English',
      title: 'Brochure & Guided Site Visit',
      message: `Hello ${lead.firstName}, this is ${senderName} from ${COMPANY_NAME}. Thank you for connecting with us regarding your ${lead.configuration} requirement in ${lead.targetLocation} (${lead.budgetRange}). I am sharing the project details for ${project}. Please let me know your preferred slot for a guided site visit this week.`,
    },
    {
      id: 'mr-sv',
      language: 'Marathi',
      title: 'साईट व्हिजिट व माहिती (मराठी)',
      message: `नमस्कार ${lead.firstName}जी, मी ${senderName}, ${COMPANY_NAME} मधून बोलत आहे. आपल्या ${lead.targetLocation} मधील ${lead.configuration} घराच्या चौकशीबद्दल ${project} चे ब्रोशर आणि किंमत पत्रक पाठवत आहे. या आठवड्यात प्रत्यक्ष साईट व्हिजिटसाठी कोणती वेळ सोयीस्कर राहील?`,
    },
    {
      id: 'hi-offer',
      language: 'Hindi',
      title: 'प्रोजेक्ट ऑफर और साइट विज़िट (हिंदी)',
      message: `नमस्ते ${lead.firstName} जी, मैं ${senderName}, ${COMPANY_NAME} से बात कर रहा हूँ। ${lead.targetLocation} में आपकी ${lead.configuration} प्रॉपर्टी की आवश्यकता के लिए ${project} पर स्पेशल डेवलपर ऑफर उपलब्ध है। साइट विज़िट और विस्तृत कॉस्ट शीट के लिए कृपया अपना सुविधाजनक समय बताएं।`,
    },
  ];
}

export function buildWhatsAppUrl(mobileNumber: string, text: string): string {
  const digits = mobileNumber.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(text)}`;
}

export function getLeadBookingRevenue(lead: Lead): number {
  if (lead.primaryStatus !== 'Booking') return 0;
  if (lead.subStatusDetails?.expectedRevenue && lead.subStatusDetails.expectedRevenue > 0) {
    return lead.subStatusDetails.expectedRevenue;
  }
  if (lead.subStatusDetails?.agreementValue) {
    const pct = lead.subStatusDetails.brokeragePercent ?? 2;
    return Math.round((lead.subStatusDetails.agreementValue * pct) / 100);
  }
  switch (lead.budgetRange) {
    case '₹60L - ₹80L':
      return 140000;
    case '₹80L - ₹1.2Cr':
      return 200000;
    case '₹1.2Cr - ₹2Cr':
      return 320000;
    case '₹2Cr+':
      return 500000;
    default:
      return 180000;
  }
}

export interface AnalyticsSnapshot {
  totalLeads: number;
  callsCompletedToday: number;
  svScheduledCount: number;
  svDoneCount: number;
  activeNegotiations: number;
  totalBookings: number;
  projectedBrokerageRevenue: number;
  totalAgreementValue: number;
  funnel: {
    label: string;
    count: number;
    percentOfTotal: number;
    stepConversion: number;
  }[];
  sourceBreakdown: {
    source: LeadSource;
    total: number;
    qualified: number;
    svDone: number;
    bookings: number;
    conversionRate: number;
    revenue: number;
  }[];
  agentPerformance: {
    agentUid: string;
    agentName: string;
    agentEmail: string;
    leadsAssigned: number;
    callsLogged: number;
    svScheduled: number;
    svDone: number;
    bookings: number;
    conversionRate: number;
    revenue: number;
  }[];
  microMarketDemand: {
    location: string;
    count: number;
    bookings: number;
  }[];
}

export function computeAnalytics(
  leads: Lead[],
  periodDays: 7 | 30 | 365,
  teamMembers: UserProfile[] = []
): AnalyticsSnapshot {
  const totalLeads = leads.length;
  const todayKey = getLocalDateKey();

  const callsCompletedToday = leads.reduce(
    (sum, lead) => sum + (lead.lastCallDate === todayKey ? lead.callsTodayCount || 0 : 0),
    0
  );

  const svScheduledCount = leads.filter((l) => {
    const isSvSched =
      l.primaryStatus === 'Site Visit Scheduled' ||
      l.primaryStatus === 'Site Visit Rescheduled';
    if (!isSvSched) return false;
    const refDate =
      l.subStatusDetails?.scheduledDateTime ||
      l.subStatusDetails?.newDateTime ||
      l.nextFollowUp ||
      l.createdAt;
    const d = new Date(refDate);
    if (Number.isNaN(d.getTime())) return true;
    const diffDays = Math.abs(Date.now() - d.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays <= periodDays;
  }).length;

  const svDoneCount = leads.filter((l) => {
    const reachedSvDone =
      l.hadSvDone ||
      l.primaryStatus === 'SV Done' ||
      l.primaryStatus === 'Negotiation' ||
      l.primaryStatus === 'Booking';
    if (!reachedSvDone) return false;
    return isWithinDays(l.updatedAt || l.createdAt, periodDays);
  }).length;

  const activeNegotiations = leads.filter((l) => l.primaryStatus === 'Negotiation').length;
  const bookingLeads = leads.filter((l) => l.primaryStatus === 'Booking');
  const totalBookings = bookingLeads.length;

  const projectedBrokerageRevenue = bookingLeads.reduce(
    (sum, l) => sum + getLeadBookingRevenue(l),
    0
  );
  const totalAgreementValue = bookingLeads.reduce(
    (sum, l) => sum + (l.subStatusDetails?.agreementValue ?? 0),
    0
  );

  const qualifiedCount = leads.filter(
    (l) => l.primaryStatus !== 'Not Interested' && l.primaryStatus !== 'No Response'
  ).length;
  const svReachedCount = leads.filter(
    (l) =>
      l.hadSvDone ||
      l.primaryStatus === 'SV Done' ||
      l.primaryStatus === 'Negotiation' ||
      l.primaryStatus === 'Booking'
  ).length;
  const negotiationReachedCount = leads.filter(
    (l) =>
      l.hadNegotiation ||
      l.primaryStatus === 'Negotiation' ||
      l.primaryStatus === 'Booking'
  ).length;

  const rawStages = [
    { label: 'Total Leads', count: totalLeads },
    { label: 'Qualified / Follow-up', count: qualifiedCount },
    { label: 'Site Visits Done', count: svReachedCount },
    { label: 'Negotiations', count: negotiationReachedCount },
    { label: 'Bookings', count: totalBookings },
  ];

  const funnel = rawStages.map((stage, idx) => {
    const prevCount = idx === 0 ? stage.count : rawStages[idx - 1].count;
    return {
      label: stage.label,
      count: stage.count,
      percentOfTotal: totalLeads > 0 ? Math.round((stage.count / totalLeads) * 100) : 0,
      stepConversion: prevCount > 0 ? Math.round((stage.count / prevCount) * 100) : 0,
    };
  });

  const sourceBreakdown = LEAD_SOURCES.map((source) => {
    const srcLeads = leads.filter((l) => l.source === source);
    const qualified = srcLeads.filter(
      (l) => l.primaryStatus !== 'Not Interested' && l.primaryStatus !== 'No Response'
    ).length;
    const svDone = srcLeads.filter(
      (l) =>
        l.hadSvDone ||
        l.primaryStatus === 'SV Done' ||
        l.primaryStatus === 'Negotiation' ||
        l.primaryStatus === 'Booking'
    ).length;
    const booked = srcLeads.filter((l) => l.primaryStatus === 'Booking');
    const revenue = booked.reduce((s, l) => s + getLeadBookingRevenue(l), 0);
    return {
      source,
      total: srcLeads.length,
      qualified,
      svDone,
      bookings: booked.length,
      conversionRate:
        srcLeads.length > 0 ? Number(((booked.length / srcLeads.length) * 100).toFixed(1)) : 0,
      revenue,
    };
  });

  // Build executive performance map from real team members + any assignedTo UIDs on leads
  const memberMap = new Map<string, { name: string; email: string }>();
  teamMembers.forEach((m) => {
    memberMap.set(m.uid, { name: m.displayName, email: m.email });
  });
  leads.forEach((l) => {
    if (!memberMap.has(l.assignedTo)) {
      memberMap.set(l.assignedTo, {
        name: l.assignedToName || 'Executive',
        email: l.assignedToEmail || '',
      });
    }
  });

  const agentPerformance = Array.from(memberMap.entries())
    .map(([uid, info]) => {
      const aLeads = leads.filter((l) => l.assignedTo === uid);
      const callsLogged = aLeads.reduce((sum, l) => sum + (l.callCount || 0), 0);
      const svScheduled = aLeads.filter(
        (l) =>
          l.primaryStatus === 'Site Visit Scheduled' ||
          l.primaryStatus === 'Site Visit Rescheduled'
      ).length;
      const svDone = aLeads.filter(
        (l) =>
          l.hadSvDone ||
          l.primaryStatus === 'SV Done' ||
          l.primaryStatus === 'Negotiation' ||
          l.primaryStatus === 'Booking'
      ).length;
      const booked = aLeads.filter((l) => l.primaryStatus === 'Booking');
      const revenue = booked.reduce((s, l) => s + getLeadBookingRevenue(l), 0);
      return {
        agentUid: uid,
        agentName: info.name,
        agentEmail: info.email,
        leadsAssigned: aLeads.length,
        callsLogged,
        svScheduled,
        svDone,
        bookings: booked.length,
        conversionRate:
          aLeads.length > 0 ? Number(((booked.length / aLeads.length) * 100).toFixed(1)) : 0,
        revenue,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.bookings - a.bookings || b.leadsAssigned - a.leadsAssigned);

  const locMap = new Map<string, { count: number; bookings: number }>();
  leads.forEach((l) => {
    const existing = locMap.get(l.targetLocation) || { count: 0, bookings: 0 };
    existing.count += 1;
    if (l.primaryStatus === 'Booking') existing.bookings += 1;
    locMap.set(l.targetLocation, existing);
  });
  const microMarketDemand = Array.from(locMap.entries())
    .map(([location, v]) => ({ location, ...v }))
    .sort((a, b) => b.count - a.count);

  return {
    totalLeads,
    callsCompletedToday,
    svScheduledCount,
    svDoneCount,
    activeNegotiations,
    totalBookings,
    projectedBrokerageRevenue,
    totalAgreementValue,
    funnel,
    sourceBreakdown,
    agentPerformance,
    microMarketDemand,
  };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsvToLeadInputs(
  csvText: string,
  assignMode: 'round_robin' | string,
  assignableMembers: UserProfile[],
  fallbackUser: UserProfile
): CreateLeadInput[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '')
  );

  const findCol = (aliases: string[]): number =>
    headers.findIndex((h) => aliases.some((a) => h.includes(a)));

  const firstNameIdx = findCol(['firstname', 'fname', 'fullname', 'name']);
  const lastNameIdx = findCol(['lastname', 'lname', 'surname']);
  const phoneIdx = findCol(['mobile', 'phone', 'contact', 'tel', 'number']);
  const emailIdx = findCol(['email', 'mail']);
  const configIdx = findCol(['config', 'bhk', 'property', 'type']);
  const budgetIdx = findCol(['budget', 'price', 'range']);
  const locIdx = findCol(['location', 'market', 'area', 'micro', 'city']);
  const srcIdx = findCol(['source', 'campaign', 'channel', 'platform']);
  const remarkIdx = findCol(['remark', 'note', 'comment', 'requirement']);

  const pool = assignableMembers.length > 0 ? assignableMembers : [fallbackUser];
  const defaultFollowUp = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const followUpStr = `${defaultFollowUp.getFullYear()}-${String(
    defaultFollowUp.getMonth() + 1
  ).padStart(2, '0')}-${String(defaultFollowUp.getDate()).padStart(2, '0')}T${String(
    defaultFollowUp.getHours()
  ).padStart(2, '0')}:${String(defaultFollowUp.getMinutes()).padStart(2, '0')}`;

  const parsed: CreateLeadInput[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.every((c) => !c)) continue;

    let firstName = firstNameIdx >= 0 ? cols[firstNameIdx] || '' : '';
    let lastName = lastNameIdx >= 0 ? cols[lastNameIdx] || '' : '';
    if (firstName && !lastName && firstName.includes(' ')) {
      const parts = firstName.split(/\s+/);
      firstName = parts[0];
      lastName = parts.slice(1).join(' ');
    }
    if (!firstName) firstName = `Lead ${i}`;
    if (!lastName) lastName = 'Prospect';

    const rawPhone = phoneIdx >= 0 ? cols[phoneIdx] || '' : '';
    const digits = rawPhone.replace(/\D/g, '');
    const mobileNumber =
      digits.length >= 10
        ? digits.slice(-10)
        : digits.length >= 7
        ? digits
        : `98220${String(10000 + i).slice(-5)}`;

    const email =
      emailIdx >= 0 && cols[emailIdx]
        ? cols[emailIdx]
        : `${firstName.toLowerCase().replace(/[^a-z]/g, '') || 'lead'}.${
            lastName.toLowerCase().replace(/[^a-z]/g, '') || i
          }@client.in`;

    const rawConfig = configIdx >= 0 ? cols[configIdx] || '' : '';
    const matchedConfig =
      CONFIGURATIONS.find((c) => c.toLowerCase() === rawConfig.toLowerCase()) ||
      CONFIGURATIONS.find((c) => rawConfig.toLowerCase().includes(c.toLowerCase())) ||
      '3 BHK';

    const rawBudget = budgetIdx >= 0 ? cols[budgetIdx] || '' : '';
    const matchedBudget =
      BUDGET_RANGES.find((b) => b.toLowerCase() === rawBudget.toLowerCase()) ||
      (rawBudget.includes('2Cr+')
        ? '₹2Cr+'
        : rawBudget.includes('1.2') || rawBudget.includes('1.5')
        ? '₹1.2Cr - ₹2Cr'
        : rawBudget.includes('60') || rawBudget.includes('70')
        ? '₹60L - ₹80L'
        : '₹80L - ₹1.2Cr');

    const targetLocation = locIdx >= 0 && cols[locIdx] ? cols[locIdx] : 'Baner';

    const rawSrc = srcIdx >= 0 ? cols[srcIdx] || '' : '';
    const matchedSource =
      LEAD_SOURCES.find((s) => s.toLowerCase() === rawSrc.toLowerCase()) ||
      (rawSrc.toLowerCase().includes('fb') ||
      rawSrc.toLowerCase().includes('meta') ||
      rawSrc.toLowerCase().includes('google') ||
      rawSrc.toLowerCase().includes('ig')
        ? 'Digital (FB/IG/Google)'
        : rawSrc.toLowerCase().includes('walk')
        ? 'Channel Partner Walk-in'
        : rawSrc.toLowerCase().includes('ref')
        ? 'Employee Reference'
        : rawSrc.toLowerCase().includes('cold')
        ? 'Cold Database'
        : 'Digital (FB/IG/Google)');

    const assignee =
      assignMode === 'round_robin'
        ? pool[(i - 1) % pool.length]
        : pool.find((m) => m.uid === assignMode) || fallbackUser;

    const remark =
      remarkIdx >= 0 && cols[remarkIdx]
        ? cols[remarkIdx]
        : `Imported from ${matchedSource} campaign CSV.`;

    parsed.push({
      firstName,
      lastName,
      mobileNumber,
      email,
      configuration: matchedConfig,
      budgetRange: matchedBudget,
      targetLocation,
      source: matchedSource,
      assignee,
      primaryStatus: 'Called & Follow-Up',
      subStatus: 'Call Later',
      subStatusDetails: {},
      employeeRemark: remark,
      managerRemark: 'New CSV-imported lead. Connect within 15 minutes.',
      nextFollowUp: followUpStr,
    });
  }

  return parsed;
}

export const SAMPLE_META_GOOGLE_CSV = `First Name,Last Name,Mobile Number,Email,Configuration,Budget Range,Target Location,Source,Remark
Ketan,Bapat,9881122334,ketan.bapat@synechron.com,3 BHK,₹1.2Cr - ₹2Cr,Wakad,Digital (FB/IG/Google),Meta Lead Form — Interested in 3 BHK near Mumbai-Pune Expressway
Aditi,Nene,9822665544,aditi.nene@barclays.com,2 BHK,₹80L - ₹1.2Cr,Mahalunge,Digital (FB/IG/Google),Google Search Ad — Looking for ready possession in Mahalunge
Rohan,Kamble,9765998811,rohan.kamble@deloitte.com,4 BHK,₹2Cr+,Baner,Digital (FB/IG/Google),Instagram Reel Lead — Wants luxury 4 BHK near Baner High Street
Snehal,Phadke,9890443322,snehal.phadke@kpmg.com,3 BHK,₹80L - ₹1.2Cr,Hinjewadi,Digital (FB/IG/Google),Meta Lead Ad — Enquired for Phase 2 gated community with clubhouse
Manish,Apte,9850119988,manish.apte@atlas.co.in,Commercial,₹1.2Cr - ₹2Cr,Balewadi,Digital (FB/IG/Google),Google Ads — Looking for 1200 sq.ft office space near Balewadi High Street`;

export function downloadSampleCsvTemplate(): void {
  const blob = new Blob([SAMPLE_META_GOOGLE_CSV], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'xenith_property_advisory_leads_template.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportLeadsToCsv(leads: Lead[]): void {
  const header = [
    'Lead ID',
    'First Name',
    'Last Name',
    'Mobile',
    'Email',
    'Configuration',
    'Budget',
    'Micro-Market',
    'Source',
    'Assigned Executive',
    'Assigned Email',
    'Primary Status',
    'Sub-Status',
    'Next Follow-Up',
    'Employee Remark',
    'Manager Remark',
  ];
  const escape = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
  const rows = leads.map((l) =>
    [
      l.id,
      l.firstName,
      l.lastName,
      l.mobileNumber,
      l.email,
      l.configuration,
      l.budgetRange,
      l.targetLocation,
      l.source,
      l.assignedToName,
      l.assignedToEmail,
      l.primaryStatus,
      l.subStatus,
      l.nextFollowUp,
      l.employeeRemark,
      l.managerRemark,
    ]
      .map(escape)
      .join(',')
  );

  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `xenith-property-advisory-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
