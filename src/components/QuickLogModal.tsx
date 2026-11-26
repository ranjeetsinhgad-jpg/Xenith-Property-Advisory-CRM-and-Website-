import React, { useState } from 'react';
import {
  DROPDOWN_SUB_STATUSES,
  Lead,
  PRIMARY_STATUS_LIST,
  PrimaryStatus,
  SubStatusDetails,
  UserRole,
} from '../types/crm';
import { formatSubStatusSummary } from '../utils/crmUtils';
import { SubStatusFields } from './SubStatusFields';
import { X, Phone, ShieldCheck, Lock } from 'lucide-react';

interface QuickLogModalProps {
  lead: Lead;
  userRole: UserRole;
  actorName: string;
  onClose: () => void;
  onSave: (
    lead: Lead,
    payload: {
      primaryStatus: PrimaryStatus;
      subStatus: string;
      subStatusDetails: SubStatusDetails;
      employeeRemark: string;
      managerRemark?: string;
      nextFollowUp: string;
    }
  ) => Promise<void>;
}

export const QuickLogModal: React.FC<QuickLogModalProps> = ({
  lead,
  userRole,
  actorName,
  onClose,
  onSave,
}) => {
  const [primaryStatus, setPrimaryStatus] = useState<PrimaryStatus>(lead.primaryStatus);
  const initialDropdown =
    DROPDOWN_SUB_STATUSES[lead.primaryStatus]?.includes(lead.subStatus)
      ? lead.subStatus
      : DROPDOWN_SUB_STATUSES[lead.primaryStatus]?.[0] || '';
  const [selectedDropdown, setSelectedDropdown] = useState<string>(initialDropdown);
  const [details, setDetails] = useState<SubStatusDetails>(lead.subStatusDetails || {});
  const [employeeRemark, setEmployeeRemark] = useState<string>('');
  const [managerRemark, setManagerRemark] = useState<string>(lead.managerRemark || '');
  const [nextFollowUp, setNextFollowUp] = useState<string>(lead.nextFollowUp || '');
  const [saving, setSaving] = useState(false);

  const isBookingLockedForExecutive =
    lead.primaryStatus === 'Booking' && userRole !== 'admin';

  const handleStatusChange = (newStatus: PrimaryStatus) => {
    setPrimaryStatus(newStatus);
    const defaultDrop = DROPDOWN_SUB_STATUSES[newStatus]?.[0] || '';
    setSelectedDropdown(defaultDrop);

    if (newStatus === 'Booking') {
      const av = details.agreementValue || 12000000;
      const pct = details.brokeragePercent || 2;
      setDetails({
        ...details,
        agreementValue: av,
        brokeragePercent: pct,
        expectedRevenue: Math.round((av * pct) / 100),
      });
    } else if (newStatus === 'Negotiation') {
      setDetails({
        ...details,
        negotiationStage: defaultDrop,
      });
    } else if (newStatus === 'SV Done' && !details.feedbackScore) {
      setDetails({ ...details, feedbackScore: 4 });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBookingLockedForExecutive) return;
    setSaving(true);
    try {
      const formattedSub = formatSubStatusSummary(primaryStatus, selectedDropdown, details);
      const computedFollowUp =
        primaryStatus === 'Site Visit Scheduled' && details.scheduledDateTime
          ? details.scheduledDateTime
          : primaryStatus === 'Site Visit Rescheduled' && details.newDateTime
          ? details.newDateTime
          : primaryStatus === 'Meeting Scheduled' && details.scheduledDateTime
          ? details.scheduledDateTime
          : primaryStatus === 'Meeting Rescheduled' && details.newDateTime
          ? details.newDateTime
          : nextFollowUp;

      await onSave(lead, {
        primaryStatus,
        subStatus: formattedSub,
        subStatusDetails: details,
        employeeRemark: employeeRemark.trim() || lead.employeeRemark,
        managerRemark: userRole === 'admin' ? managerRemark.trim() : undefined,
        nextFollowUp: primaryStatus === 'Not Interested' ? '' : computedFollowUp,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-log-title"
    >
      <div className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h2 id="quick-log-title" className="text-base font-bold text-slate-900 truncate">
              Log Call &amp; Update Status
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span className="font-medium text-slate-700">
                {lead.firstName} {lead.lastName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{lead.mobileNumber}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lead.configuration} · {lead.targetLocation}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`tel:${lead.mobileNumber}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              Call Now
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {isBookingLockedForExecutive ? (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Booked Lead Locked</p>
                <p className="mt-1 leading-relaxed text-emerald-800">
                  This lead has reached final <strong>Booking</strong> status and is locked to
                  preserve brokerage accounting integrity. Contact an Admin / Cluster Head to make
                  booking revisions.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Primary Lead Status *
              </label>
              <select
                value={primaryStatus}
                onChange={(e) => handleStatusChange(e.target.value as PrimaryStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {PRIMARY_STATUS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <SubStatusFields
              primaryStatus={primaryStatus}
              selectedDropdown={selectedDropdown}
              onDropdownChange={setSelectedDropdown}
              details={details}
              onDetailsChange={setDetails}
            />

            {primaryStatus !== 'Not Interested' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Next Follow-Up Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Call Outcome / Employee Remark *
              </label>
              <textarea
                required
                maxLength={1000}
                rows={3}
                value={employeeRemark}
                onChange={(e) => setEmployeeRemark(e.target.value)}
                placeholder="Summarize client discussion, floor/facing preference, loan readiness, or objections..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            {userRole === 'admin' && (
              <div>
                <label className="block text-xs font-medium text-blue-800 mb-1">
                  Cluster Head / Admin Coaching Note
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  value={managerRemark}
                  onChange={(e) => setManagerRemark(e.target.value)}
                  placeholder="Add deal strategy, pricing approval, or coaching note for executive..."
                  className="w-full rounded-lg border border-blue-200 bg-blue-50/40 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            )}

            <div className="flex items-start gap-2 text-xs text-slate-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Saving syncs live to Cloud Firestore and appends a permanent audit entry under{' '}
                <strong className="text-slate-700">{actorName}</strong>.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {saving ? 'Saving...' : 'Save & Append History'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
