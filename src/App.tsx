import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  AppSection,
  COMPANY_NAME,
  Lead,
  LeadFilters,
  PrimaryStatus,
  QueueTab,
  SubStatusDetails,
  UserProfile,
  UserRole,
  WebsiteInquiry,
} from './types/crm';
import {
  CreateLeadInput,
  bulkImportLeadsToFirestore,
  convertWebsiteInquiryToLead,
  createLeadWithActivity,
  dismissWebsiteInquiry,
  ensureUserProfile,
  logCallOutcome,
  reassignLead,
  subscribeToLeads,
  subscribeToOwnProfile,
  subscribeToTeamMembers,
  subscribeToWebsiteInquiries,
  toggleTeamMemberActive,
  updateManagerLeadFields,
  updateTeamMemberRole,
} from './services/firestoreService';
import { isOverdue, isToday } from './utils/crmUtils';
import { PublicWebsite } from './components/PublicWebsite';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { LeadQueueView } from './components/LeadQueueView';
import { WebsiteInquiriesView } from './components/WebsiteInquiriesView';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { TeamManagementView } from './components/TeamManagementView';
import { QuickLogModal } from './components/QuickLogModal';
import { NewLeadModal } from './components/NewLeadModal';
import { WhatsAppModal } from './components/WhatsAppModal';
import { CsvImportModal } from './components/CsvImportModal';
import { LeadDetailDrawer } from './components/LeadDetailDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  Building2,
  Plus,
  Upload,
  CheckCircle2,
  X,
  LogOut,
  Shield,
  UserCheck,
  Globe,
  Inbox,
} from 'lucide-react';

const DEFAULT_FILTERS: LeadFilters = {
  search: '',
  status: 'ALL',
  subStatus: 'ALL',
  configuration: 'ALL',
  budgetRange: 'ALL',
  agent: 'ALL',
  dateFrom: '',
  dateTo: '',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [verificationTick, setVerificationTick] = useState(0);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState<Error | null>(null);

  // Top-level surface mode: public real estate website vs team CRM portal
  const [viewMode, setViewMode] = useState<'website' | 'crm'>('website');

  // Live Firestore collections
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([]);
  const [websiteInquiries, setWebsiteInquiries] = useState<WebsiteInquiry[]>([]);

  // Navigation & Filters
  const [activeSection, setActiveSection] = useState<AppSection>('queue');
  const [activeTab, setActiveTab] = useState<QueueTab>('all');
  const [filters, setFilters] = useState<LeadFilters>(DEFAULT_FILTERS);

  // Modals & Drawers
  const [quickLogLeadId, setQuickLogLeadId] = useState<string | null>(null);
  const [whatsAppLeadId, setWhatsAppLeadId] = useState<string | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (profileError) {
    throw profileError;
  }

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  // 1. Firebase Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setViewMode('crm');
      } else {
        setCurrentUser(null);
        setLeads([]);
        setTeamMembers([]);
        setWebsiteInquiries([]);
        setFilters(DEFAULT_FILTERS);
        setActiveSection('queue');
        setViewMode('website');
      }
    });
    return () => unsub();
  }, []);

  // 2. Ensure Firestore user profile + subscribe to own profile role changes
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) {
      return;
    }

    let cancelled = false;
    let unsubProfile: (() => void) | undefined;

    ensureUserProfile(firebaseUser)
      .then((profile) => {
        if (cancelled) return;
        setCurrentUser(profile);
        setActiveSection(profile.role === 'admin' ? 'analytics' : 'queue');
        setActiveTab(profile.role === 'admin' ? 'all' : 'today');

        unsubProfile = subscribeToOwnProfile(
          profile.uid,
          (updated) => {
            setCurrentUser(updated);
          },
          (err) => setProfileError(err)
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setProfileError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
      if (unsubProfile) unsubProfile();
    };
  }, [authReady, firebaseUser, verificationTick]);

  // 3. Subscribe to real-time Leads collection (filtered by assignedTo for executives; full for admins)
  useEffect(() => {
    if (!currentUser) return;
    setLoadingLeads(true);

    const unsubLeads = subscribeToLeads(
      currentUser.role,
      currentUser.uid,
      (items) => {
        setLeads(items);
        setLoadingLeads(false);
      },
      (err) => setProfileError(err)
    );

    let unsubTeam: (() => void) | undefined;
    let unsubInquiries: (() => void) | undefined;
    if (currentUser.role === 'admin') {
      unsubTeam = subscribeToTeamMembers(
        (members) => setTeamMembers(members),
        (err) => setProfileError(err)
      );
      unsubInquiries = subscribeToWebsiteInquiries(
        (inquiries) => setWebsiteInquiries(inquiries),
        (err) => setProfileError(err)
      );
    } else {
      setTeamMembers([currentUser]);
      setWebsiteInquiries([]);
    }

    return () => {
      unsubLeads();
      if (unsubTeam) unsubTeam();
      if (unsubInquiries) unsubInquiries();
    };
  }, [currentUser?.uid, currentUser?.role]);

  // Scoped leads (Admin may filter by specific executive UID)
  const scopedLeads = useMemo(() => {
    if (currentUser?.role === 'admin' && filters.agent !== 'ALL') {
      return leads.filter((l) => l.assignedTo === filters.agent);
    }
    return leads;
  }, [leads, currentUser?.role, filters.agent]);

  const tabCounts = useMemo(() => {
    return {
      today: scopedLeads.filter(
        (l) =>
          isToday(l.nextFollowUp) &&
          l.primaryStatus !== 'Not Interested' &&
          l.primaryStatus !== 'Booking'
      ).length,
      overdue: scopedLeads.filter((l) => isOverdue(l.nextFollowUp, l.primaryStatus)).length,
      siteVisits: scopedLeads.filter(
        (l) =>
          l.primaryStatus === 'Site Visit Scheduled' ||
          l.primaryStatus === 'Site Visit Rescheduled' ||
          l.primaryStatus === 'SV Done'
      ).length,
      all: scopedLeads.length,
    };
  }, [scopedLeads]);

  const filteredLeads = useMemo(() => {
    return scopedLeads
      .filter((lead) => {
        if (activeTab === 'today') {
          if (
            !isToday(lead.nextFollowUp) ||
            lead.primaryStatus === 'Not Interested' ||
            lead.primaryStatus === 'Booking'
          ) {
            return false;
          }
        } else if (activeTab === 'overdue') {
          if (!isOverdue(lead.nextFollowUp, lead.primaryStatus)) {
            return false;
          }
        } else if (activeTab === 'site_visits') {
          if (
            lead.primaryStatus !== 'Site Visit Scheduled' &&
            lead.primaryStatus !== 'Site Visit Rescheduled' &&
            lead.primaryStatus !== 'SV Done'
          ) {
            return false;
          }
        }

        if (filters.search.trim()) {
          const q = filters.search.trim().toLowerCase();
          const searchable = [
            lead.firstName,
            lead.lastName,
            lead.mobileNumber,
            lead.email,
            lead.targetLocation,
            lead.configuration,
            lead.primaryStatus,
            lead.subStatus,
            lead.employeeRemark,
            lead.managerRemark,
            lead.assignedToName,
            lead.assignedToEmail,
          ]
            .join(' ')
            .toLowerCase();
          if (!searchable.includes(q)) return false;
        }

        if (filters.status !== 'ALL' && lead.primaryStatus !== filters.status) return false;
        if (filters.subStatus !== 'ALL' && !lead.subStatus.includes(filters.subStatus)) {
          return false;
        }
        if (filters.configuration !== 'ALL' && lead.configuration !== filters.configuration) {
          return false;
        }
        if (filters.budgetRange !== 'ALL' && lead.budgetRange !== filters.budgetRange) {
          return false;
        }

        if (filters.dateFrom || filters.dateTo) {
          if (!lead.nextFollowUp) return false;
          const leadDateOnly = lead.nextFollowUp.slice(0, 10);
          if (filters.dateFrom && leadDateOnly < filters.dateFrom) return false;
          if (filters.dateTo && leadDateOnly > filters.dateTo) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (a.nextFollowUp && b.nextFollowUp) {
          return a.nextFollowUp.localeCompare(b.nextFollowUp);
        }
        if (a.nextFollowUp) return -1;
        if (b.nextFollowUp) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [scopedLeads, activeTab, filters]);

  const quickLogLead = useMemo(
    () => leads.find((l) => l.id === quickLogLeadId) || null,
    [leads, quickLogLeadId]
  );
  const whatsAppLead = useMemo(
    () => leads.find((l) => l.id === whatsAppLeadId) || null,
    [leads, whatsAppLeadId]
  );
  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  const newInquiriesCount = useMemo(
    () => websiteInquiries.filter((i) => i.status === 'new').length,
    [websiteInquiries]
  );

  // Loading auth state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center mx-auto">
            <Building2 className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-slate-600">
            Loading {COMPANY_NAME}...
          </p>
        </div>
      </div>
    );
  }

  // Public Website Mode (default for visitors; accessible anytime for signed-in staff)
  if (viewMode === 'website') {
    return (
      <PublicWebsite
        isAuthenticated={Boolean(firebaseUser && firebaseUser.emailVerified && currentUser)}
        isAdmin={currentUser?.role === 'admin'}
        onOpenCrm={() => setViewMode('crm')}
        onOpenAdminInquiries={() => {
          setActiveSection('inquiries');
          setViewMode('crm');
        }}
      />
    );
  }

  // Auth Gate: unauthenticated OR unverified email
  if (!firebaseUser) {
    return (
      <AuthScreen
        unverifiedUser={null}
        onVerificationConfirmed={() => setVerificationTick((v) => v + 1)}
        onBackToWebsite={() => setViewMode('website')}
      />
    );
  }

  if (!firebaseUser.emailVerified) {
    return (
      <AuthScreen
        unverifiedUser={firebaseUser}
        onVerificationConfirmed={() => setVerificationTick((v) => v + 1)}
        onBackToWebsite={() => setViewMode('website')}
      />
    );
  }

  // Loading user profile from Firestore
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center mx-auto animate-pulse">
            <Building2 className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-slate-600">
            Loading workspace permissions for {firebaseUser.email}...
          </p>
        </div>
      </div>
    );
  }

  const isAdmin = currentUser.role === 'admin';

  // Firestore mutation handlers
  const handleCreateLead = async (payload: CreateLeadInput) => {
    await createLeadWithActivity(payload, currentUser);
    setShowNewLeadModal(false);
    setActiveSection('queue');
    setActiveTab('all');
    showToast(`Saved ${payload.firstName} ${payload.lastName} to Cloud Firestore.`);
  };

  const handleBulkImport = async (items: CreateLeadInput[]) => {
    const count = await bulkImportLeadsToFirestore(items, currentUser);
    setShowCsvImportModal(false);
    setActiveSection('queue');
    setActiveTab('all');
    showToast(`Imported ${count} leads live into Cloud Firestore.`);
  };

  const handleSaveQuickLog = async (
    lead: Lead,
    payload: {
      primaryStatus: PrimaryStatus;
      subStatus: string;
      subStatusDetails: SubStatusDetails;
      employeeRemark: string;
      managerRemark?: string;
      nextFollowUp: string;
    }
  ) => {
    await logCallOutcome(lead, payload, currentUser);
    setQuickLogLeadId(null);
    showToast('Call outcome synced live & appended to immutable audit history.');
  };

  const handleInlineReassign = async (lead: Lead, targetMember: UserProfile) => {
    await reassignLead(lead, targetMember, currentUser);
    showToast(`Reassigned ${lead.firstName} ${lead.lastName} to ${targetMember.displayName}.`);
  };

  const handleUpdateManagerFields = async (
    lead: Lead,
    targetMember: UserProfile | undefined,
    managerRemark: string
  ) => {
    await updateManagerLeadFields(lead, targetMember, managerRemark, currentUser);
    showToast('Manager coaching note and assignment synced to Firestore.');
  };

  const handleChangeMemberRole = async (member: UserProfile, newRole: UserRole) => {
    await updateTeamMemberRole(member, newRole, currentUser.uid);
    showToast(`Updated ${member.displayName} role to ${newRole === 'admin' ? 'Admin / Cluster Head' : 'Sales Executive'}.`);
  };

  const handleToggleMemberActive = async (member: UserProfile, isActive: boolean) => {
    await toggleTeamMemberActive(member, isActive);
    showToast(`${member.displayName} marked as ${isActive ? 'Active' : 'Inactive'}.`);
  };

  const handleDrillDownAgent = (agentUid: string) => {
    if (!isAdmin) return;
    setFilters({ ...DEFAULT_FILTERS, agent: agentUid });
    setActiveSection('queue');
    setActiveTab('all');
  };

  const handleConvertWebsiteInquiry = async (
    inquiry: WebsiteInquiry,
    assignee: UserProfile
  ) => {
    await convertWebsiteInquiryToLead(inquiry, assignee, currentUser);
    showToast(
      `Pushed ${inquiry.firstName} ${inquiry.lastName} to CRM and assigned to ${assignee.displayName}.`
    );
  };

  const handleDismissWebsiteInquiry = async (inquiry: WebsiteInquiry) => {
    await dismissWebsiteInquiry(inquiry.id);
    showToast(`Dismissed inquiry from ${inquiry.firstName} ${inquiry.lastName}.`);
  };

  const handleOpenConvertedLead = (leadId: string) => {
    setActiveSection('queue');
    setActiveTab('all');
    setSelectedLeadId(leadId);
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        activeTab={activeTab}
        currentUser={currentUser}
        counts={tabCounts}
        newInquiriesCount={newInquiriesCount}
        onNavigateQueue={(tab) => {
          setActiveSection('queue');
          setActiveTab(tab);
        }}
        onNavigateInquiries={() => isAdmin && setActiveSection('inquiries')}
        onNavigateAnalytics={() => setActiveSection('analytics')}
        onNavigateTeam={() => isAdmin && setActiveSection('team')}
        onOpenWebsite={() => setViewMode('website')}
        onOpenNewLead={() => setShowNewLeadModal(true)}
        onOpenCsvImport={() => setShowCsvImportModal(true)}
        onSignOut={handleSignOut}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Top Enterprise Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden w-7 h-7 rounded-md bg-slate-900 flex items-center justify-center text-white shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-bold text-slate-900 whitespace-nowrap truncate">
                {COMPANY_NAME}
              </span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="hidden sm:inline font-medium text-slate-600 truncate">
                {activeSection === 'inquiries'
                  ? 'Website Inquiries Inbox'
                  : activeSection === 'analytics'
                  ? isAdmin
                    ? 'Manager Dashboard & MIS'
                    : 'Personal Analytics'
                  : activeSection === 'team'
                  ? 'Team & Role Management'
                  : activeTab === 'today'
                  ? "Today's Follow-ups"
                  : activeTab === 'overdue'
                  ? 'Overdue / Pending'
                  : activeTab === 'site_visits'
                  ? 'Scheduled Site Visits'
                  : isAdmin
                  ? 'All Team Leads'
                  : 'My Assigned Leads'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setViewMode('website')}
              title="Open Public Website"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-blue-700" />
              <span className="hidden md:inline">Website</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveSection('inquiries')}
                title="Website Inquiries Inbox"
                aria-label="Website Inquiries Inbox"
                className={`lg:hidden inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-semibold ${
                  activeSection === 'inquiries'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <Inbox className="w-3.5 h-3.5" />
                {newInquiriesCount > 0 && (
                  <span className="font-mono text-[11px] tabular-nums">{newInquiriesCount}</span>
                )}
              </button>
            )}
            {/* Authenticated Role Indicator */}
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 pr-2 border-r border-slate-200">
              {isAdmin ? (
                <Shield className="w-3.5 h-3.5 text-blue-700" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span className="font-semibold text-slate-900 whitespace-nowrap">
                {currentUser.displayName}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 whitespace-nowrap">
                {isAdmin ? 'Admin' : 'Sales Executive'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowCsvImportModal(true)}
              title="Bulk CSV Import"
              aria-label="Bulk CSV Import"
              className="lg:hidden p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <Upload className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowNewLeadModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Lead
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="lg:hidden p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {activeSection === 'queue' && (
            <LeadQueueView
              leads={filteredLeads}
              allVisibleLeads={leads}
              loadingLeads={loadingLeads}
              activeTab={activeTab}
              currentUser={currentUser}
              teamMembers={teamMembers}
              filters={filters}
              counts={tabCounts}
              onTabChange={setActiveTab}
              onFiltersChange={setFilters}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
              onOpenQuickLog={(lead) => setQuickLogLeadId(lead.id)}
              onOpenWhatsApp={(lead) => setWhatsAppLeadId(lead.id)}
              onSelectLead={(lead) => setSelectedLeadId(lead.id)}
              onOpenNewLead={() => setShowNewLeadModal(true)}
              onOpenCsvImport={() => setShowCsvImportModal(true)}
              onInlineReassign={handleInlineReassign}
            />
          )}

          {activeSection === 'inquiries' && isAdmin && (
            <WebsiteInquiriesView
              inquiries={websiteInquiries}
              teamMembers={teamMembers}
              currentUser={currentUser}
              onConvertInquiry={handleConvertWebsiteInquiry}
              onDismissInquiry={handleDismissWebsiteInquiry}
              onOpenConvertedLead={handleOpenConvertedLead}
              onOpenWebsite={() => setViewMode('website')}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsDashboard
              leads={leads}
              currentUser={currentUser}
              teamMembers={teamMembers}
              onDrillDownAgent={handleDrillDownAgent}
            />
          )}

          {activeSection === 'team' && isAdmin && (
            <TeamManagementView
              currentUser={currentUser}
              teamMembers={teamMembers}
              leads={leads}
              onChangeRole={handleChangeMemberRole}
              onToggleActive={handleToggleMemberActive}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2.5 text-xs font-medium max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Modals & Drawers */}
      {quickLogLead && (
        <QuickLogModal
          lead={quickLogLead}
          userRole={currentUser.role}
          actorName={currentUser.displayName}
          onClose={() => setQuickLogLeadId(null)}
          onSave={handleSaveQuickLog}
        />
      )}

      {showNewLeadModal && (
        <NewLeadModal
          currentUser={currentUser}
          teamMembers={teamMembers}
          onClose={() => setShowNewLeadModal(false)}
          onCreate={handleCreateLead}
        />
      )}

      {whatsAppLead && (
        <WhatsAppModal
          lead={whatsAppLead}
          senderName={currentUser.displayName}
          onClose={() => setWhatsAppLeadId(null)}
        />
      )}

      {showCsvImportModal && (
        <CsvImportModal
          currentUser={currentUser}
          teamMembers={teamMembers}
          onClose={() => setShowCsvImportModal(false)}
          onImport={handleBulkImport}
        />
      )}

      {selectedLead && (
        <LeadDetailDrawer
          lead={selectedLead}
          currentUser={currentUser}
          teamMembers={teamMembers}
          onClose={() => setSelectedLeadId(null)}
          onOpenQuickLog={(lead) => setQuickLogLeadId(lead.id)}
          onOpenWhatsApp={(lead) => setWhatsAppLeadId(lead.id)}
          onUpdateManagerFields={handleUpdateManagerFields}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
