import React, { useEffect, useState } from 'react';
import { Lead, LeadActivityEntry, UserProfile } from '../types/crm';
import { subscribeToLeadActivities } from '../services/firestoreService';
import {
  buildGoogleCalendarUrl,
  downloadLeadIcsFile,
  formatINRCompact,
  formatShortDateTime,
  getLeadBookingRevenue,
  getStatusStyle,
  isOverdue,
} from '../utils/crmUtils';
import {
  X,
  Phone,
  MessageCircle,
  Calendar,
  Download,
  ClipboardEdit,
  ArrowRight,
  Lock,
  Mail,
  MapPin,
  Building2,
  UserCheck,
  Clock,
} from 'lucide-react';

interface LeadDetailDrawerProps {
  lead: Lead;
  currentUser: UserProfile;
  teamMembers: UserProfile[];
  onClose: () => void;
  onOpenQuickLog: (lead: Lead) => void;
  onOpenWhatsApp: (lead: Lead) => void;
  onUpdateManagerFields: (
    lead: Lead,
    targetMember: UserProfile | undefined,
    managerRemark: string
  ) => Promise<void>;
}

export const LeadDetailDrawer: React.FC<LeadDetailDrawerProps> = ({
  lead,
  currentUser,
  teamMembers,
  onClose,
  onOpenQuickLog,
  onOpenWhatsApp,
  onUpdateManagerFields,
}) => {
  const isAdmin = currentUser.role === 'admin';
  const [managerNote, setManagerNote] = useState(lead.managerRemark || '');
  const [assigneeUid, setAssigneeUid] = useState(lead.assignedTo);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [activities, setActivities] = useState<LeadActivityEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    setManagerNote(lead.managerRemark || '');
    setAssigneeUid(lead.assignedTo);
  }, [lead.id, lead.managerRemark, lead.assignedTo]);

  useEffect(() => {
    setLoadingHistory(true);
    const unsub = subscribeToLeadActivities(
      lead.id,
      (entries) => {
        setActivities(entries);
        setLoadingHistory(false);
      },
      (err) => {
        console.error('Activity subscription error:', err);
        setLoadingHistory(false);
      }
    );
    return () => unsub();
  }, [lead.id]);

  const style = getStatusStyle(lead.primaryStatus);
  const overdue = isOverdue(lead.nextFollowUp, lead.primaryStatus);
  const gcalUrl = buildGoogleCalendarUrl(lead);
  const bookingRevenue = getLeadBookingRevenue(lead);

  const assignableMembers =
    teamMembers.length > 0 ? teamMembers.filter((m) => m.isActive || m.uid === lead.assignedTo) : [currentUser];

  const handleSaveManager = async () => {
    setSaving(true);
    try {
      const targetMember = assignableMembers.find((m) => m.uid === assigneeUid);
      await onUpdateManagerFields(lead, targetMember, managerNote.trim());
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-lead-name"
    >
      <div className="bg-white w-full max-w-xl h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
        {/* Top Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 id="drawer-lead-name" className="text-lg font-bold text-slate-900 truncate">
                {lead.firstName} {lead.lastName}
              </h2>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${style.badgeBg} ${style.badgeText} ${style.badgeBorder}`}
              >
                {lead.primaryStatus}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
              <span className="font-mono tabular-nums text-slate-600">
                ID: {lead.id.slice(0, 8)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{lead.source}</span>
              <span aria-hidden="true">·</span>
              <span>Added {formatShortDateTime(lead.createdAt)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lead details"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Action Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 flex-wrap">
          <a
            href={`tel:${lead.mobileNumber}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5" />
            Call {lead.mobileNumber}
          </a>
          <button
            type="button"
            onClick={() => onOpenWhatsApp(lead)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp
          </button>
          <a
            href={gcalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5" />
            Google Cal
          </a>
          <button
            type="button"
            onClick={() => downloadLeadIcsFile(lead)}
            title="Download .ics calendar invite"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            .ICS
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickLog(lead)}
            className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <ClipboardEdit className="w-3.5 h-3.5" />
            Log Update
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Client Requirement Grid */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 mb-3">
              Client Profile &amp; Property Requirement
            </h3>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Configuration &amp; Budget</p>
                <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {lead.configuration} · <span className="tabular-nums">{lead.budgetRange}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Target Micro-Market</p>
                <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {lead.targetLocation}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email Address</p>
                <p className="text-slate-800 mt-0.5 flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{lead.email}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Next Follow-Up</p>
                <p
                  className={`font-mono text-xs font-semibold mt-1 flex items-center gap-1.5 tabular-nums ${
                    overdue ? 'text-rose-700' : 'text-slate-800'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {formatShortDateTime(lead.nextFollowUp)}
                  {overdue && <span className="font-sans text-[11px] font-bold">(Overdue)</span>}
                </p>
              </div>
            </div>
          </section>

          {/* Current Sub-Status & Booking Economics */}
          <section className="space-y-3 pb-4 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-xs font-semibold text-slate-500">
                Current Status &amp; Dependent Outcome
              </h3>
              <span className="text-xs font-medium text-slate-600">
                Assigned: <strong className="text-slate-900">{lead.assignedToName}</strong>{' '}
                <span className="text-slate-400">({lead.assignedToEmail})</span>
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-900">{lead.subStatus}</p>

            {lead.primaryStatus === 'Booking' && lead.subStatusDetails && (
              <div className="grid grid-cols-3 gap-3 rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 text-xs">
                <div>
                  <p className="text-emerald-700">Agreement Value</p>
                  <p className="font-mono font-bold text-emerald-950 text-sm tabular-nums mt-0.5">
                    {formatINRCompact(lead.subStatusDetails.agreementValue || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-emerald-700">Brokerage Rate</p>
                  <p className="font-mono font-bold text-emerald-950 text-sm tabular-nums mt-0.5">
                    {lead.subStatusDetails.brokeragePercent ?? 2}%
                  </p>
                </div>
                <div>
                  <p className="text-emerald-700">Expected Revenue</p>
                  <p className="font-mono font-bold text-emerald-950 text-sm tabular-nums mt-0.5">
                    {formatINRCompact(bookingRevenue)}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div>
                <p className="text-xs font-medium text-slate-500">Latest Executive Remark</p>
                <p className="text-sm text-slate-800 mt-0.5 leading-relaxed">
                  {lead.employeeRemark || 'No executive remark recorded yet.'}
                </p>
              </div>
              {lead.managerRemark && !isAdmin && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-medium text-blue-700">
                    Cluster Head / Admin Coaching Note
                  </p>
                  <p className="text-sm text-slate-800 mt-0.5 leading-relaxed">
                    {lead.managerRemark}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Admin Coaching & Reassignment Controls */}
          {isAdmin && (
            <section className="space-y-3 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-blue-800 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  Cluster Head / Admin Controls
                </h3>
                {savedFlag && (
                  <span className="text-xs font-semibold text-emerald-700">Synced to Firestore</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Reassign Executive
                  </label>
                  <select
                    value={assigneeUid}
                    onChange={(e) => setAssigneeUid(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {assignableMembers.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.displayName} ({m.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveManager}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                  >
                    {saving ? 'Updating...' : 'Update Assignment & Note'}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Manager Coaching / Deal Guidance Note
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={managerNote}
                  onChange={(e) => setManagerNote(e.target.value)}
                  placeholder="Provide discount authorization, site-visit tips, or escalation guidance..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </section>
          )}

          {/* Immutable Activity History Trail (Live Subcollection) */}
          <section>
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Immutable Activity History ({activities.length})
              </h3>
              <span className="text-[11px] text-slate-500">Firestore append-only · Non-deletable</span>
            </div>

            {loadingHistory ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-16 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : activities.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No activity history recorded yet.</p>
            ) : (
              <ol className="relative border-l border-slate-200 ml-2 space-y-4">
                {activities.map((entry) => (
                  <li key={entry.id} className="pl-5 relative">
                    <span
                      className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white"
                      aria-hidden="true"
                    />
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{entry.agentName}</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatShortDateTime(entry.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap text-xs">
                      <span className="text-slate-500">{entry.oldStatus}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-900">{entry.newStatus}</span>
                      {entry.subStatus && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-600">{entry.subStatus}</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700 leading-relaxed bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                      {entry.remark}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
