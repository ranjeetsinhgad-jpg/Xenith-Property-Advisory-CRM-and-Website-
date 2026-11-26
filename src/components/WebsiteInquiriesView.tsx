import React, { useMemo, useState } from 'react';
import { UserProfile, WebsiteInquiry, WebsiteInquiryStatus } from '../types/crm';
import { formatShortDateTime } from '../utils/crmUtils';
import {
  CheckCircle2,
  Globe,
  Phone,
  UserPlus,
  XCircle,
  ExternalLink,
  Mail,
} from 'lucide-react';

interface WebsiteInquiriesViewProps {
  inquiries: WebsiteInquiry[];
  teamMembers: UserProfile[];
  currentUser: UserProfile;
  onConvertInquiry: (inquiry: WebsiteInquiry, assignee: UserProfile) => Promise<void>;
  onDismissInquiry: (inquiry: WebsiteInquiry) => Promise<void>;
  onOpenConvertedLead: (leadId: string) => void;
  onOpenWebsite: () => void;
}

export const WebsiteInquiriesView: React.FC<WebsiteInquiriesViewProps> = ({
  inquiries,
  teamMembers,
  currentUser,
  onConvertInquiry,
  onDismissInquiry,
  onOpenConvertedLead,
  onOpenWebsite,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | WebsiteInquiryStatus>('new');
  const [selectedAssignees, setSelectedAssignees] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeMembers = useMemo(
    () => teamMembers.filter((m) => m.isActive),
    [teamMembers]
  );

  const defaultAssigneeUid = useMemo(() => {
    const firstExec = activeMembers.find((m) => m.role === 'executive');
    return firstExec?.uid || activeMembers[0]?.uid || currentUser.uid;
  }, [activeMembers, currentUser.uid]);

  const counts = useMemo(() => {
    return {
      new: inquiries.filter((i) => i.status === 'new').length,
      converted: inquiries.filter((i) => i.status === 'converted').length,
      dismissed: inquiries.filter((i) => i.status === 'dismissed').length,
      all: inquiries.length,
    };
  }, [inquiries]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return inquiries;
    return inquiries.filter((i) => i.status === statusFilter);
  }, [inquiries, statusFilter]);

  const handleConvert = async (inquiry: WebsiteInquiry) => {
    const targetUid = selectedAssignees[inquiry.id] || defaultAssigneeUid;
    const assignee =
      activeMembers.find((m) => m.uid === targetUid) ||
      teamMembers.find((m) => m.uid === targetUid) ||
      currentUser;
    setBusyId(inquiry.id);
    try {
      await onConvertInquiry(inquiry, assignee);
    } finally {
      setBusyId(null);
    }
  };

  const handleDismiss = async (inquiry: WebsiteInquiry) => {
    setBusyId(inquiry.id);
    try {
      await onDismissInquiry(inquiry);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Website Inquiries Inbox
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live site-visit and property inquiries from the Xenith Property Advisory public website.
            Assign an executive to push directly into the CRM pipeline.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWebsite}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Globe className="w-3.5 h-3.5 text-blue-700" />
          Open Public Website
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: 'new', label: 'New Inquiries', count: counts.new },
            { id: 'converted', label: 'Converted to CRM', count: counts.converted },
            { id: 'dismissed', label: 'Dismissed', count: counts.dismissed },
            { id: 'all', label: 'All Submissions', count: counts.all },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Globe className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              No {statusFilter === 'all' ? '' : statusFilter} website inquiries yet
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Whenever a homebuyer submits the site-visit form on your public website, it appears
              here instantaneously for assignment.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenWebsite}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
          >
            Preview Website Form
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inquiry) => {
            const isBusy = busyId === inquiry.id;
            const selectedUid = selectedAssignees[inquiry.id] || defaultAssigneeUid;

            return (
              <div
                key={inquiry.id}
                className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left Details */}
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="text-sm font-bold text-slate-900">
                      {inquiry.firstName} {inquiry.lastName}
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">
                      #{inquiry.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs text-slate-500">
                      {formatShortDateTime(inquiry.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
                    <a
                      href={`tel:${inquiry.mobileNumber}`}
                      className="inline-flex items-center gap-1 font-mono font-medium text-blue-700 hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {inquiry.mobileNumber}
                    </a>
                    {inquiry.email && (
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {inquiry.email}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">{inquiry.configuration}</span> ·{' '}
                    <span className="font-mono font-medium text-slate-800">
                      {inquiry.budgetRange}
                    </span>{' '}
                    · <span>{inquiry.targetLocation}</span>
                    {inquiry.projectInterest && (
                      <>
                        {' '}
                        · <span className="font-medium text-slate-900">{inquiry.projectInterest}</span>
                      </>
                    )}
                  </p>

                  {inquiry.notes && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
                      {inquiry.notes}
                    </p>
                  )}
                </div>

                {/* Right Action Area */}
                <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-2.5 lg:min-w-[320px] lg:justify-end">
                  {inquiry.status === 'new' && (
                    <>
                      <select
                        aria-label={`Assign ${inquiry.firstName} ${inquiry.lastName} to executive`}
                        value={selectedUid}
                        disabled={isBusy}
                        onChange={(e) =>
                          setSelectedAssignees((prev) => ({
                            ...prev,
                            [inquiry.id]: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      >
                        {activeMembers.map((m) => (
                          <option key={m.uid} value={m.uid}>
                            {m.displayName} ({m.role === 'admin' ? 'Admin' : 'Exec'})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleConvert(inquiry)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        {isBusy ? 'Converting...' : 'Assign & Push to CRM'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDismiss(inquiry)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    </>
                  )}

                  {inquiry.status === 'converted' && (
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Assigned to {inquiry.assignedToName || 'Executive'}
                      </span>
                      {inquiry.convertedLeadId && (
                        <button
                          type="button"
                          onClick={() => onOpenConvertedLead(inquiry.convertedLeadId)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap"
                        >
                          View Lead
                        </button>
                      )}
                    </div>
                  )}

                  {inquiry.status === 'dismissed' && (
                    <span className="text-xs font-medium text-slate-400">Dismissed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
