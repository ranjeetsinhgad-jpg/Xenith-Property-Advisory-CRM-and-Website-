export const COMPANY_NAME = 'Xenith Property Advisory';

export const CONFIGURATIONS = [
  '2 BHK',
  '3 BHK',
  '4 BHK',
  'Plot',
  'Duplex',
  'Villa',
  'Commercial',
] as const;

export type Configuration = (typeof CONFIGURATIONS)[number];

export const BUDGET_RANGES = [
  '₹60L - ₹80L',
  '₹80L - ₹1.2Cr',
  '₹1.2Cr - ₹2Cr',
  '₹2Cr+',
] as const;

export type BudgetRange = (typeof BUDGET_RANGES)[number];

export const MICRO_MARKETS = [
  'Mahalunge',
  'Hinjewadi',
  'Baner',
  'Wakad',
  'Balewadi',
  'Ravet',
  'Kharadi',
  'Kothrud',
  'Punawale',
] as const;

export type MicroMarket = (typeof MICRO_MARKETS)[number];

export const LEAD_SOURCES = [
  'Digital (FB/IG/Google)',
  'Self Sourced',
  'Cold Database',
  'Employee Reference',
  'Channel Partner Walk-in',
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const PRIMARY_STATUS_LIST = [
  'Not Interested',
  'No Response',
  'Called & Follow-Up',
  'Site Visit Scheduled',
  'Site Visit Rescheduled',
  'Meeting Scheduled',
  'Meeting Rescheduled',
  'SV Done',
  'Meeting Done',
  'Negotiation',
  'Booking',
] as const;

export type PrimaryStatus = (typeof PRIMARY_STATUS_LIST)[number];

export const DROPDOWN_SUB_STATUSES: Partial<Record<PrimaryStatus, readonly string[]>> = {
  'Not Interested': [
    'Invalid / Wrong No.',
    'Not in Service',
    'Plan Cancelled',
    'Plan on Hold',
    'Not Looking',
    'No Response in Multiple Follow-ups',
  ],
  'No Response': ['Ringing', 'Not Reachable', 'Voice Mail', 'Busy'],
  'Called & Follow-Up': [
    'Call Later',
    'Outstation / Travelling',
    'Brochure Sent',
    'Need Discussion with Family',
  ],
  Negotiation: [
    'Offered Rate/Discount',
    'Developer Discussion',
    'Token Requested',
  ],
};

export const POPULAR_PROJECTS = [
  'Godrej Hillside (Mahalunge)',
  'VTP Earth One (Mahalunge)',
  'Kohinoor Westview (Baner)',
  'Lodha Panache (Hinjewadi)',
  'Kolte Patil Life Republic (Hinjewadi)',
  'Supreme Estia (Baner)',
  'Rohan Ekam (Balewadi)',
  'Pride World City (Charholi)',
  'Kasturi Eon Homes (Hinjewadi)',
  'Xenith Property Advisory Baner HQ',
] as const;

export type UserRole = 'executive' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubStatusDetails {
  projectName?: string;
  meetingLocation?: string;
  scheduledDateTime?: string;
  newDateTime?: string;
  rescheduleReason?: string;
  projectOrOffice?: string;
  projectVisited?: string;
  feedbackScore?: number;
  projectDiscussed?: string;
  nextAction?: string;
  negotiationStage?: string;
  negotiationDetail?: string;
  unitNo?: string;
  agreementValue?: number;
  brokeragePercent?: number;
  expectedRevenue?: number;
}

export interface LeadActivityEntry {
  id: string;
  leadId: string;
  agentUid: string;
  agentName: string;
  oldStatus: string;
  newStatus: string;
  subStatus: string;
  remark: string;
  createdAt: string; // ISO string converted from Firestore Timestamp
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string;
  configuration: Configuration;
  budgetRange: BudgetRange;
  targetLocation: string;
  source: LeadSource;
  assignedTo: string; // User UID (strict RBAC isolation key)
  assignedToEmail: string;
  assignedToName: string;
  createdByUid: string;
  primaryStatus: PrimaryStatus;
  subStatus: string;
  subStatusDetails: SubStatusDetails;
  employeeRemark: string;
  managerRemark: string;
  nextFollowUp: string;
  callCount: number;
  lastCallDate: string; // YYYY-MM-DD
  callsTodayCount: number;
  hadSvDone: boolean;
  hadNegotiation: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WebsiteInquiryStatus = 'new' | 'converted' | 'dismissed';

export interface WebsiteInquiry {
  id: string;
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string;
  configuration: Configuration;
  budgetRange: BudgetRange;
  targetLocation: string;
  projectInterest: string;
  notes: string;
  status: WebsiteInquiryStatus;
  convertedLeadId: string;
  assignedToName: string;
  createdAt: string;
  updatedAt: string;
}

export type QueueTab = 'today' | 'overdue' | 'site_visits' | 'all';

export type AppSection = 'queue' | 'inquiries' | 'analytics' | 'team';

export interface LeadFilters {
  search: string;
  status: string;
  subStatus: string;
  configuration: string;
  budgetRange: string;
  agent: string; // 'ALL' or User UID
  dateFrom: string;
  dateTo: string;
}
