import React, { useMemo, useState } from 'react';
import {
  BUDGET_RANGES,
  COMPANY_NAME,
  CONFIGURATIONS,
  DROPDOWN_SUB_STATUSES,
  Lead,
  LeadFilters,
  PRIMARY_STATUS_LIST,
  PrimaryStatus,
  QueueTab,
  UserProfile,
} from '../types/crm';
import {
  buildGoogleCalendarUrl,
  exportLeadsToCsv,
  formatINRCompact,
  formatShortDateTime,
  getLeadBookingRevenue,
  getLocalDateKey,
  getStatusStyle,
  isOverdue,
} from '../utils/crmUtils';
import {
  Phone,
  MessageCircle,
  Calendar,
  ClipboardEdit,
  History,
  Search,
  SlidersHorizontal,
  X,
  Download,
  LayoutGrid,
  Table2,
  Plus,
  Upload,
} from 'lucide-react';

interface LeadQueueViewProps {
  leads: Lead[];
  allVisibleLeads: Lead[];
  loadingLeads: boolean;
  activeTab: QueueTab;
  currentUser: UserProfile;
  teamMembers: UserProfile[];
  filters: LeadFilters;
  counts: {
    today: number;
    overdue: number;
    siteVisits: number;
    all: number;
  };
  onTabChange: (tab: QueueTab) => void;
  onFiltersChange: (next: LeadFilters) => void;
  onResetFilters: () => void;
  onOpenQuickLog: (lead: Lead) => void;
  onOpenWhatsApp: (lead: Lead) => void;
  onSelectLead: (lead: Lead) => void;
  onOpenNewLead: () => void;
  onOpenCsvImport: () => void;
  onInlineReassign: (lead: Lead, targetMember: UserProfile) => Promise<void>;
}

export const LeadQueueView: React.FC<LeadQueueViewProps> = ({
  leads,
  allVisibleLeads,
  loadingLeads,
  activeTab,
  currentUser,
  teamMembers,
  filters,
  counts,
  onTabChange,
  onFiltersChange,
  onResetFilters,
  onOpenQuickLog,
  onOpenWhatsApp,
  onSelectLead,
  onOpenNewLead,
  onOpenCsvImport,
  onInlineReassign,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [showFilters, setShowFilters] = useState(false);
  const [reassigningId, setReassigningId] = useState<string | null>(null);

  const isAdmin = currentUser.role === 'admin';
  const assignableMembers = useMemo(
    () => (teamMembers.length > 0 ? teamMembers.filter((m) => m.isActive) : [currentUser]),
    [teamMembers, currentUser]
  );

  const summary = useMemo(() => {
    const todayKey = getLocalDateKey();
    const callsToday = allVisibleLeads.reduce(
      (sum, l) => sum + (l.lastCallDate === todayKey ? l.callsTodayCount || 0 : 0),
      0
    );
    const svScheduled = allVisibleLeads.filter(
      (l) =>
        l.primaryStatus === 'Site Visit Scheduled' ||
        l.primaryStatus === 'Site Visit Rescheduled'
    ).length;
    const negotiations = allVisibleLeads.filter((l) => l.primaryStatus === 'Negotiation').length;
    const bookings = allVisibleLeads.filter((l) => l.primaryStatus === 'Booking');
    const revenue = bookings.reduce((sum, l) => sum + getLeadBookingRevenue(l), 0);
    return {
      total: allVisibleLeads.length,
      callsToday,
      svScheduled,
      negotiations,
      bookings: bookings.length,
      revenue,
    };
  }, [allVisibleLeads]);

  const subStatusOptions = useMemo(() => {
    if (filters.status !== 'ALL') {
      const staticOpts = DROPDOWN_SUB_STATUSES[filters.status as PrimaryStatus] || [];
      const fromData = Array.from(
        new Set(
          allVisibleLeads
            .filter((l) => l.primaryStatus === filters.status)
            .map((l) => l.subStatus)
            .filter(Boolean)
        )
      );
      return Array.from(new Set([...staticOpts, ...fromData]));
    }
    return Array.from(new Set(allVisibleLeads.map((l) => l.subStatus).filter(Boolean)));
  }, [filters.status, allVisibleLeads]);

  const activeFilterCount = [
    filters.status !== 'ALL',
    filters.subStatus !== 'ALL',
    filters.configuration !== 'ALL',
    filters.budgetRange !== 'ALL',
    isAdmin && filters.agent !== 'ALL',
    Boolean(filters.dateFrom),
    Boolean(filters.dateTo),
  ].filter(Boolean).length;

  const updateFilter = <K extends keyof LeadFilters>(key: K, value: LeadFilters[K]) => {
    const next = { ...filters, [key]: value };
    if (key === 'status') {
      next.subStatus = 'ALL';
    }
    onFiltersChange(next);
  };

  const handleReassignChange = async (lead: Lead, targetUid: string) => {
    const target = teamMembers.find((m) => m.uid === targetUid);
    if (!target || target.uid === lead.assignedTo) return;
    setReassigningId(lead.id);
    try {
      await onInlineReassign(lead, target);
    } finally {
      setReassigningId(null);
    }
  };

  const tabs: { id: QueueTab; label: string; count: number; alert?: boolean }[] = [
    { id: 'today', label: "Today's Follow-ups", count: counts.today },
    { id: 'overdue', label: 'Overdue / Pending', count: counts.overdue, alert: counts.overdue > 0 },
    { id: 'site_visits', label: 'Scheduled Site Visits', count: counts.siteVisits },
    { id: 'all', label: 'All Leads', count: counts.all },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Top Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">
            {isAdmin ? 'All Team Leads' : 'My Assigned Leads'}
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.total}
            <span className="ml-2 text-xs font-sans font-normal text-slate-500">
              · {summary.callsToday} calls today
            </span>
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Site Visits Scheduled</p>
          <p className="mt-1 text-xl font-bold text-amber-700 font-mono tabular-nums">
            {summary.svScheduled}
            <span className="ml-2 text-xs font-sans font-normal text-slate-500">
              upcoming visits
            </span>
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Active Negotiations</p>
          <p className="mt-1 text-xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.negotiations}
            <span className="ml-2 text-xs font-sans font-normal text-slate-500">
              closing stage
            </span>
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Bookings &amp; Brokerage</p>
          <p className="mt-1 text-xl font-bold text-emerald-700 font-mono tabular-nums">
            {formatINRCompact(summary.revenue)}
            <span className="ml-2 text-xs font-sans font-normal text-slate-500">
              · {summary.bookings} closed
            </span>
          </p>
        </div>
      </div>

      {/* Priority Queue Tabs + Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 pt-3 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                    isActive
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      tab.alert && !isActive
                        ? 'text-rose-600 font-bold'
                        : isActive
                        ? 'text-blue-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-2 pb-2.5 shrink-0">
            <button
              type="button"
              disabled={leads.length === 0}
              onClick={() => exportLeadsToCsv(leads)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <div className="flex items-center p-0.5 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Card view"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'cards'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Search & Multi-Filter Controls */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search client name, mobile, micro-market, project, or remark..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => updateFilter('search', '')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  showFilters || activeFilterCount > 0
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="font-mono tabular-nums">({activeFilterCount})</span>
                )}
              </button>

              {(activeFilterCount > 0 || filters.search) && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {showFilters && (
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${
                isAdmin ? 'xl:grid-cols-7' : 'xl:grid-cols-6'
              } gap-2.5 pt-2 border-t border-slate-200`}
            >
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Primary Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => updateFilter('status', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  {PRIMARY_STATUS_LIST.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sub-Status
                </label>
                <select
                  value={filters.subStatus}
                  onChange={(e) => updateFilter('subStatus', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Sub-Statuses</option>
                  {subStatusOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Configuration
                </label>
                <select
                  value={filters.configuration}
                  onChange={(e) => updateFilter('configuration', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Configs</option>
                  {CONFIGURATIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Budget Range
                </label>
                <select
                  value={filters.budgetRange}
                  onChange={(e) => updateFilter('budgetRange', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Budgets</option>
                  {BUDGET_RANGES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Assigned Executive
                  </label>
                  <select
                    value={filters.agent}
                    onChange={(e) => updateFilter('agent', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="ALL">All Executives</option>
                    {teamMembers.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Follow-up From
                </label>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => updateFilter('dateFrom', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Follow-up To
                </label>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => updateFilter('dateTo', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Loading Skeleton State */}
        {loadingLeads ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : leads.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-sm font-semibold text-slate-900">
              {allVisibleLeads.length === 0
                ? `Welcome to ${COMPANY_NAME} Cloud CRM`
                : 'No leads match this queue or filter selection'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
              {allVisibleLeads.length === 0
                ? isAdmin
                  ? 'Your Firestore database is live and ready. Add your first real estate lead or bulk-import a Meta / Google Ads CSV batch.'
                  : 'You currently have no leads assigned to your account. Add a self-sourced lead or wait for your Cluster Head to assign leads to you.'
                : 'Switch priority tabs or reset your active filters to view your other leads.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
              {(activeFilterCount > 0 || filters.search) && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={onOpenNewLead}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add New Lead
              </button>
              <button
                type="button"
                onClick={onOpenCsvImport}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Import CSV Batch
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE VIEW */}
            <div className={viewMode === 'table' ? 'hidden md:block overflow-x-auto' : 'hidden'}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 pl-4 pr-3">Lead &amp; Contact</th>
                    <th className="py-3 px-3">Requirement &amp; Market</th>
                    <th className="py-3 px-3">Status &amp; Sub-Status</th>
                    <th className="py-3 px-3">Latest Remark &amp; TL Note</th>
                    <th className="py-3 px-3">
                      {isAdmin ? 'Follow-Up & Reassign' : 'Follow-Up'}
                    </th>
                    <th className="py-3 pl-3 pr-4 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {leads.map((lead) => {
                    const style = getStatusStyle(lead.primaryStatus);
                    const overdue = isOverdue(lead.nextFollowUp, lead.primaryStatus);
                    const gcalUrl = buildGoogleCalendarUrl(lead);

                    return (
                      <tr
                        key={lead.id}
                        className="hover:bg-slate-50/90 transition-colors align-top"
                      >
                        <td className="py-3.5 pl-4 pr-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectLead(lead)}
                            className="text-left group"
                          >
                            <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                              {lead.firstName} {lead.lastName}
                            </p>
                            <p className="font-mono text-xs text-slate-600 tabular-nums mt-0.5">
                              {lead.mobileNumber}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{lead.source}</p>
                          </button>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <p className="font-semibold text-slate-900">
                            {lead.configuration} · {lead.targetLocation}
                          </p>
                          <p className="font-mono text-xs text-slate-600 tabular-nums mt-0.5">
                            {lead.budgetRange}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 max-w-[230px]">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${style.badgeBg} ${style.badgeText} ${style.badgeBorder}`}
                          >
                            {lead.primaryStatus}
                          </span>
                          <p
                            className="text-xs text-slate-600 mt-1 line-clamp-2"
                            title={lead.subStatus}
                          >
                            {lead.subStatus}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 max-w-[260px]">
                          <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
                            {lead.employeeRemark}
                          </p>
                          {lead.managerRemark && (
                            <p className="text-[11px] text-blue-700 mt-1 line-clamp-1">
                              <span className="font-semibold">TL:</span> {lead.managerRemark}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <p
                            className={`font-mono text-xs tabular-nums ${
                              overdue ? 'text-rose-700 font-semibold' : 'text-slate-700'
                            }`}
                          >
                            {formatShortDateTime(lead.nextFollowUp)}
                          </p>
                          {overdue && (
                            <p className="text-[11px] font-semibold text-rose-600 mt-0.5">
                              Overdue
                            </p>
                          )}

                          {/* Admin Inline Reassignment Dropdown */}
                          {isAdmin ? (
                            <div className="mt-1.5">
                              <select
                                aria-label={`Reassign ${lead.firstName} ${lead.lastName}`}
                                disabled={reassigningId === lead.id}
                                value={lead.assignedTo}
                                onChange={(e) => handleReassignChange(lead, e.target.value)}
                                className="max-w-[175px] rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 focus:border-blue-600 focus:outline-none disabled:opacity-50"
                              >
                                {!assignableMembers.some((m) => m.uid === lead.assignedTo) && (
                                  <option value={lead.assignedTo}>{lead.assignedToName}</option>
                                )}
                                {assignableMembers.map((member) => (
                                  <option key={member.uid} value={member.uid}>
                                    {member.displayName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 mt-1">
                              {lead.assignedToName}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 pl-3 pr-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1">
                            <a
                              href={`tel:${lead.mobileNumber}`}
                              title={`Call ${lead.mobileNumber}`}
                              aria-label={`Call ${lead.firstName} ${lead.lastName}`}
                              className="p-2 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenWhatsApp(lead)}
                              title="Send WhatsApp template (English / Marathi / Hindi)"
                              aria-label={`WhatsApp ${lead.firstName} ${lead.lastName}`}
                              className="p-2 rounded-lg text-slate-700 bg-white hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={gcalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Add to Google Calendar"
                              aria-label={`Sync ${lead.firstName} ${lead.lastName} to Calendar`}
                              className="p-2 rounded-lg text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenQuickLog(lead)}
                              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
                            >
                              <ClipboardEdit className="w-3.5 h-3.5" />
                              <span>Log</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectLead(lead)}
                              title={`View lead & immutable history (${lead.callCount})`}
                              aria-label={`View history for ${lead.firstName} ${lead.lastName}`}
                              className="inline-flex items-center gap-1 px-2 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-mono tabular-nums transition-colors"
                            >
                              <History className="w-3.5 h-3.5" />
                              <span>{lead.callCount}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE & CARD GRID VIEW */}
            <div
              className={
                viewMode === 'cards'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4'
                  : 'md:hidden divide-y divide-slate-200'
              }
            >
              {leads.map((lead) => {
                const style = getStatusStyle(lead.primaryStatus);
                const overdue = isOverdue(lead.nextFollowUp, lead.primaryStatus);
                const gcalUrl = buildGoogleCalendarUrl(lead);

                return (
                  <article
                    key={lead.id}
                    className={`bg-white p-4 space-y-3 ${
                      viewMode === 'cards'
                        ? 'rounded-xl border border-slate-200 flex flex-col justify-between'
                        : ''
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectLead(lead)}
                          className="text-left min-w-0"
                        >
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {lead.firstName} {lead.lastName}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-700">
                              {lead.configuration}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{lead.targetLocation}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{lead.budgetRange}</span>
                          </p>
                        </button>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0 whitespace-nowrap ${style.badgeBg} ${style.badgeText} ${style.badgeBorder}`}
                        >
                          {lead.primaryStatus}
                        </span>
                      </div>

                      <div className="text-xs space-y-1.5 pt-2 border-t border-slate-100">
                        <p className="font-medium text-slate-800">{lead.subStatus}</p>
                        <p className="text-slate-600 line-clamp-2 leading-relaxed">
                          {lead.employeeRemark}
                        </p>
                        {lead.managerRemark && (
                          <p className="text-blue-700 text-[11px] leading-relaxed">
                            <span className="font-semibold">Manager Note:</span>{' '}
                            {lead.managerRemark}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 flex-wrap">
                        <span
                          className={`font-mono tabular-nums ${
                            overdue ? 'text-rose-700 font-semibold' : 'text-slate-600'
                          }`}
                        >
                          {formatShortDateTime(lead.nextFollowUp)}
                          {overdue ? ' · Overdue' : ''}
                        </span>
                        {isAdmin ? (
                          <select
                            aria-label={`Reassign ${lead.firstName} ${lead.lastName}`}
                            disabled={reassigningId === lead.id}
                            value={lead.assignedTo}
                            onChange={(e) => handleReassignChange(lead, e.target.value)}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                          >
                            {!assignableMembers.some((m) => m.uid === lead.assignedTo) && (
                              <option value={lead.assignedTo}>{lead.assignedToName}</option>
                            )}
                            {assignableMembers.map((member) => (
                              <option key={member.uid} value={member.uid}>
                                {member.displayName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="truncate">
                            {lead.assignedToName} · {lead.source}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 pt-2.5 border-t border-slate-100">
                      <a
                        href={`tel:${lead.mobileNumber}`}
                        className="h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenWhatsApp(lead)}
                        className="h-11 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </button>
                      <a
                        href={gcalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-11 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Calendar</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenQuickLog(lead)}
                        className="h-11 rounded-lg bg-blue-700 hover:bg-blue-800 text-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors"
                      >
                        <ClipboardEdit className="w-3.5 h-3.5" />
                        <span>Log</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectLead(lead)}
                        className="h-11 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">{lead.callCount}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
