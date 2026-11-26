import React from 'react';
import { AppSection, COMPANY_NAME, QueueTab, UserProfile } from '../types/crm';
import {
  PhoneCall,
  Clock,
  MapPin,
  Users,
  BarChart3,
  Plus,
  Upload,
  Building2,
  LogOut,
  Shield,
  Globe,
  Inbox,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeSection: AppSection;
  activeTab: QueueTab;
  currentUser: UserProfile;
  counts: {
    today: number;
    overdue: number;
    siteVisits: number;
    all: number;
  };
  newInquiriesCount: number;
  onNavigateQueue: (tab: QueueTab) => void;
  onNavigateInquiries: () => void;
  onNavigateAnalytics: () => void;
  onNavigateTeam: () => void;
  onOpenWebsite: () => void;
  onOpenNewLead: () => void;
  onOpenCsvImport: () => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  activeTab,
  currentUser,
  counts,
  newInquiriesCount,
  onNavigateQueue,
  onNavigateInquiries,
  onNavigateAnalytics,
  onNavigateTeam,
  onOpenWebsite,
  onOpenNewLead,
  onOpenCsvImport,
  onSignOut,
}) => {
  const isAdmin = currentUser.role === 'admin';

  const navItems: {
    id: QueueTab;
    label: string;
    icon: React.ReactNode;
    count: number;
    urgent?: boolean;
  }[] = [
    {
      id: 'today',
      label: "Today's Follow-ups",
      icon: <PhoneCall className="w-4 h-4" />,
      count: counts.today,
    },
    {
      id: 'overdue',
      label: 'Overdue / Pending',
      icon: <Clock className="w-4 h-4" />,
      count: counts.overdue,
      urgent: counts.overdue > 0,
    },
    {
      id: 'site_visits',
      label: 'Scheduled Site Visits',
      icon: <MapPin className="w-4 h-4" />,
      count: counts.siteVisits,
    },
    {
      id: 'all',
      label: isAdmin ? 'All Team Leads' : 'My Leads',
      icon: <Users className="w-4 h-4" />,
      count: counts.all,
    },
  ];

  return (
    <>
      {/* Desktop Navy / Slate Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-200 border-r border-slate-800 z-30">
        {/* Brand Identity */}
        <div className="px-5 h-16 flex items-center gap-3 border-b border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white tracking-tight truncate">
              {COMPANY_NAME}
            </p>
            <p className="text-[11px] text-slate-400 truncate">Channel Partner CRM</p>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="p-4 space-y-2 border-b border-slate-800/80">
          <button
            type="button"
            onClick={onOpenNewLead}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Lead
          </button>
          <button
            type="button"
            onClick={onOpenCsvImport}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Meta / Google CSV
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <p className="px-2.5 text-[11px] font-semibold text-slate-400 mb-2">
              Calling &amp; Action Queue
            </p>
            <div className="space-y-1">
              {navItems.map((item) => {
                const active = activeSection === 'queue' && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateQueue(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-slate-800 text-white font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className={active ? 'text-blue-400' : 'text-slate-400'}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        item.urgent && !active
                          ? 'text-rose-400 font-semibold'
                          : active
                          ? 'text-white'
                          : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-2.5 text-[11px] font-semibold text-slate-400 mb-2">
              Intelligence &amp; Governance
            </p>
            <div className="space-y-1">
              {isAdmin && (
                <button
                  type="button"
                  onClick={onNavigateInquiries}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activeSection === 'inquiries'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Inbox
                      className={`w-4 h-4 ${
                        activeSection === 'inquiries' ? 'text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">Website Inquiries</span>
                  </span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      newInquiriesCount > 0 && activeSection !== 'inquiries'
                        ? 'text-emerald-400 font-semibold'
                        : activeSection === 'inquiries'
                        ? 'text-white'
                        : 'text-slate-400'
                    }`}
                  >
                    {newInquiriesCount}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onNavigateAnalytics}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  activeSection === 'analytics'
                    ? 'bg-slate-800 text-white font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <BarChart3
                  className={`w-4 h-4 ${
                    activeSection === 'analytics' ? 'text-blue-400' : 'text-slate-400'
                  }`}
                />
                <span>{isAdmin ? 'Manager Dashboard' : 'My Analytics'}</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={onNavigateTeam}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activeSection === 'team'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <Shield
                    className={`w-4 h-4 ${
                      activeSection === 'team' ? 'text-blue-400' : 'text-slate-400'
                    }`}
                  />
                  <span>Team &amp; Roles</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenWebsite}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white transition-colors"
              >
                <Globe className="w-4 h-4 text-slate-400" />
                <span>Public Website</span>
              </button>

              <PWAInstallButton variant="sidebar" />
            </div>
          </div>
        </nav>

        {/* Signed-in User Profile & Sign Out */}
        <div className="p-4 border-t border-slate-800 space-y-3 bg-slate-950/40">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {currentUser.displayName}
            </p>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">{currentUser.email}</p>
            <p className="text-[11px] font-medium text-blue-400 mt-1">
              {isAdmin ? 'Admin / Cluster Head' : 'Sales Executive'}
            </p>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation Bar (height 56px, within 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 px-2 grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => onNavigateQueue('today')}
          className={`flex flex-col items-center justify-center gap-0.5 h-full text-[11px] font-medium ${
            activeSection === 'queue' && activeTab === 'today'
              ? 'text-blue-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <PhoneCall className="w-4 h-4" />
          <span>Today</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateQueue('all')}
          className={`flex flex-col items-center justify-center gap-0.5 h-full text-[11px] font-medium ${
            activeSection === 'queue' && activeTab !== 'today'
              ? 'text-blue-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Leads</span>
        </button>
        <button
          type="button"
          onClick={onOpenNewLead}
          aria-label="Add new lead"
          className="flex flex-col items-center justify-center gap-0.5 h-full text-[11px] font-semibold text-blue-700"
        >
          <span className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center">
            <Plus className="w-4 h-4" />
          </span>
        </button>
        <button
          type="button"
          onClick={onNavigateAnalytics}
          className={`flex flex-col items-center justify-center gap-0.5 h-full text-[11px] font-medium ${
            activeSection === 'analytics'
              ? 'text-blue-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Analytics</span>
        </button>
        {isAdmin ? (
          <button
            type="button"
            onClick={onNavigateTeam}
            className={`flex flex-col items-center justify-center gap-0.5 h-full text-[11px] font-medium ${
              activeSection === 'team' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Team</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignOut}
            className="flex flex-col items-center justify-center gap-0.5 h-full text-[11px] font-medium text-slate-500"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        )}
      </nav>
    </>
  );
};
