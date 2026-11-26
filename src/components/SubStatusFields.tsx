import React from 'react';
import {
  DROPDOWN_SUB_STATUSES,
  POPULAR_PROJECTS,
  PrimaryStatus,
  SubStatusDetails,
} from '../types/crm';
import { formatINRCompact } from '../utils/crmUtils';
import { Star } from 'lucide-react';

interface SubStatusFieldsProps {
  primaryStatus: PrimaryStatus;
  selectedDropdown: string;
  onDropdownChange: (val: string) => void;
  details: SubStatusDetails;
  onDetailsChange: (next: SubStatusDetails) => void;
}

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

const labelClass = 'block text-xs font-medium text-slate-700 mb-1';

export const SubStatusFields: React.FC<SubStatusFieldsProps> = ({
  primaryStatus,
  selectedDropdown,
  onDropdownChange,
  details,
  onDetailsChange,
}) => {
  const dropdownOptions = DROPDOWN_SUB_STATUSES[primaryStatus];

  const updateField = <K extends keyof SubStatusDetails>(
    key: K,
    value: SubStatusDetails[K]
  ) => {
    const next = { ...details, [key]: value };
    if (key === 'agreementValue' || key === 'brokeragePercent') {
      const av = Number(key === 'agreementValue' ? value : next.agreementValue) || 0;
      const pct = Number(key === 'brokeragePercent' ? value : next.brokeragePercent) || 0;
      next.expectedRevenue = Math.round((av * pct) / 100);
    }
    onDetailsChange(next);
  };

  if (
    primaryStatus === 'Not Interested' ||
    primaryStatus === 'No Response' ||
    primaryStatus === 'Called & Follow-Up'
  ) {
    return (
      <div>
        <label className={labelClass}>Dependent Sub-Status *</label>
        <select
          value={selectedDropdown}
          onChange={(e) => onDropdownChange(e.target.value)}
          className={inputClass}
          required
        >
          {(dropdownOptions || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (primaryStatus === 'Site Visit Scheduled') {
    return (
      <div className="space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
        <p className="text-xs font-semibold text-slate-800">Site Visit Schedule Details</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Project Name *</label>
            <input
              type="text"
              list="xperia-projects-list"
              required
              placeholder="e.g., Godrej Hillside"
              value={details.projectName || ''}
              onChange={(e) => updateField('projectName', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Meeting Location *</label>
            <input
              type="text"
              required
              placeholder="e.g., Mahalunge Sales Lounge"
              value={details.meetingLocation || ''}
              onChange={(e) => updateField('meetingLocation', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>Visit Date &amp; Time *</label>
          <input
            type="datetime-local"
            required
            value={details.scheduledDateTime || ''}
            onChange={(e) => updateField('scheduledDateTime', e.target.value)}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>
        <datalist id="xperia-projects-list">
          {POPULAR_PROJECTS.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </div>
    );
  }

  if (primaryStatus === 'Site Visit Rescheduled') {
    return (
      <div className="space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
        <p className="text-xs font-semibold text-slate-800">Site Visit Reschedule Details</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>New Date &amp; Time *</label>
            <input
              type="datetime-local"
              required
              value={details.newDateTime || ''}
              onChange={(e) => updateField('newDateTime', e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Reschedule Reason *</label>
            <input
              type="text"
              required
              placeholder="e.g., Client work travel / rain"
              value={details.rescheduleReason || ''}
              onChange={(e) => updateField('rescheduleReason', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  if (primaryStatus === 'Meeting Scheduled') {
    return (
      <div className="space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
        <p className="text-xs font-semibold text-slate-800">Meeting Schedule Details</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Project Name / Office *</label>
            <input
              type="text"
              list="xperia-projects-list"
              required
              placeholder="e.g., Xenith Property Advisory Baner HQ"
              value={details.projectOrOffice || ''}
              onChange={(e) => updateField('projectOrOffice', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Meeting Date &amp; Time *</label>
            <input
              type="datetime-local"
              required
              value={details.scheduledDateTime || ''}
              onChange={(e) => updateField('scheduledDateTime', e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
        </div>
      </div>
    );
  }

  if (primaryStatus === 'Meeting Rescheduled') {
    return (
      <div className="space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
        <p className="text-xs font-semibold text-slate-800">Meeting Reschedule Details</p>
        <div>
          <label className={labelClass}>New Meeting Date &amp; Time *</label>
          <input
            type="datetime-local"
            required
            value={details.newDateTime || ''}
            onChange={(e) => updateField('newDateTime', e.target.value)}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>
      </div>
    );
  }

  if (primaryStatus === 'SV Done') {
    const score = details.feedbackScore ?? 4;
    return (
      <div className="space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
        <p className="text-xs font-semibold text-slate-800">Site Visit Outcome</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Project Name Visited *</label>
            <input
              type="text"
              list="xperia-projects-list"
              required
              placeholder="e.g., VTP Earth One"
              value={details.projectVisited || ''}
              onChange={(e) => updateField('projectVisited', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Client Feedback Score (1–5) *</label>
            <div className="flex items-center gap-1.5 pt-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateField('feedbackScore', n)}
                  className={`flex items-center justify-center gap-1 h-9 px-2.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                    score === n
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${score >= n ? 'fill-current' : ''}`} />
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (primaryStatus === 'Meeting Done') {
    return (
      <div className="space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
        <p className="text-xs font-semibold text-slate-800">Meeting Completion Summary</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Project Discussed *</label>
            <input
              type="text"
              list="xperia-projects-list"
              required
              placeholder="e.g., Rohan Ekam"
              value={details.projectDiscussed || ''}
              onChange={(e) => updateField('projectDiscussed', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Next Action *</label>
            <input
              type="text"
              required
              placeholder="e.g., Schedule family site visit"
              value={details.nextAction || ''}
              onChange={(e) => updateField('nextAction', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  if (primaryStatus === 'Negotiation') {
    return (
      <div className="space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200">
        <p className="text-xs font-semibold text-slate-800">Negotiation Stage</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Negotiation Milestone *</label>
            <select
              value={details.negotiationStage || selectedDropdown || 'Offered Rate/Discount'}
              onChange={(e) => {
                onDropdownChange(e.target.value);
                updateField('negotiationStage', e.target.value);
              }}
              className={inputClass}
              required
            >
              {(DROPDOWN_SUB_STATUSES.Negotiation || []).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Offer / Discount / Token Note</label>
            <input
              type="text"
              placeholder="e.g., ₹1.42Cr final ask, ₹50K token"
              value={details.negotiationDetail || ''}
              onChange={(e) => updateField('negotiationDetail', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // Booking
  const agreementValue = details.agreementValue ?? 0;
  const brokeragePercent = details.brokeragePercent ?? 2;
  const expectedRevenue = Math.round((agreementValue * brokeragePercent) / 100);

  return (
    <div className="space-y-3 rounded-lg bg-emerald-50/70 p-3.5 border border-emerald-200">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-emerald-900">Booking &amp; Brokerage Details</p>
        <span className="text-xs font-mono font-semibold text-emerald-800 tabular-nums">
          Expected Revenue: {formatINRCompact(expectedRevenue)}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Project Name *</label>
          <input
            type="text"
            list="xperia-projects-list"
            required
            placeholder="e.g., Kohinoor Westview"
            value={details.projectName || ''}
            onChange={(e) => updateField('projectName', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Unit No. *</label>
          <input
            type="text"
            required
            placeholder="e.g., Tower B - 1402"
            value={details.unitNo || ''}
            onChange={(e) => updateField('unitNo', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Agreement Value (₹) *</label>
          <input
            type="number"
            min={500000}
            step={50000}
            required
            placeholder="14500000"
            value={agreementValue || ''}
            onChange={(e) => updateField('agreementValue', Number(e.target.value))}
            className={`${inputClass} font-mono tabular-nums`}
          />
          {agreementValue > 0 && (
            <p className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
              = {formatINRCompact(agreementValue)}
            </p>
          )}
        </div>
        <div>
          <label className={labelClass}>Brokerage (%) *</label>
          <input
            type="number"
            min={0.25}
            max={10}
            step={0.1}
            required
            value={brokeragePercent}
            onChange={(e) => updateField('brokeragePercent', Number(e.target.value))}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>
      </div>
      <div className="pt-2 border-t border-emerald-200 flex items-center justify-between text-xs">
        <span className="text-emerald-900 font-medium">Auto-Calculated Expected Brokerage (₹)</span>
        <span className="font-mono font-bold text-emerald-900 text-sm tabular-nums">
          ₹{expectedRevenue.toLocaleString('en-IN')} ({formatINRCompact(expectedRevenue)})
        </span>
      </div>
    </div>
  );
};
