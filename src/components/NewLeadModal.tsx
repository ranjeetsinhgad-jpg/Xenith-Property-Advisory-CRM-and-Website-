import React, { useState } from 'react';
import {
  BUDGET_RANGES,
  BudgetRange,
  COMPANY_NAME,
  CONFIGURATIONS,
  Configuration,
  DROPDOWN_SUB_STATUSES,
  LEAD_SOURCES,
  LeadSource,
  MICRO_MARKETS,
  PRIMARY_STATUS_LIST,
  PrimaryStatus,
  SubStatusDetails,
  UserProfile,
} from '../types/crm';
import { CreateLeadInput } from '../services/firestoreService';
import { formatSubStatusSummary } from '../utils/crmUtils';
import { SubStatusFields } from './SubStatusFields';
import { X, AlertCircle } from 'lucide-react';

interface NewLeadModalProps {
  currentUser: UserProfile;
  teamMembers: UserProfile[];
  onClose: () => void;
  onCreate: (payload: CreateLeadInput) => Promise<void>;
}

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

const labelClass = 'block text-xs font-medium text-slate-700 mb-1';

export const NewLeadModal: React.FC<NewLeadModalProps> = ({
  currentUser,
  teamMembers,
  onClose,
  onCreate,
}) => {
  const isAdmin = currentUser.role === 'admin';
  const assignableMembers =
    isAdmin && teamMembers.length > 0
      ? teamMembers.filter((m) => m.isActive)
      : [currentUser];

  const defaultFollow = (() => {
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  })();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [configuration, setConfiguration] = useState<Configuration>('3 BHK');
  const [budgetRange, setBudgetRange] = useState<BudgetRange>('₹80L - ₹1.2Cr');
  const [targetLocation, setTargetLocation] = useState<string>('Baner');
  const [source, setSource] = useState<LeadSource>('Digital (FB/IG/Google)');
  const [assigneeUid, setAssigneeUid] = useState<string>(currentUser.uid);
  const [primaryStatus, setPrimaryStatus] = useState<PrimaryStatus>('Called & Follow-Up');
  const [selectedDropdown, setSelectedDropdown] = useState<string>('Call Later');
  const [details, setDetails] = useState<SubStatusDetails>({});
  const [nextFollowUp, setNextFollowUp] = useState<string>(defaultFollow);
  const [employeeRemark, setEmployeeRemark] = useState('');
  const [managerRemark, setManagerRemark] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStatusChange = (status: PrimaryStatus) => {
    setPrimaryStatus(status);
    const defaultDrop = DROPDOWN_SUB_STATUSES[status]?.[0] || '';
    setSelectedDropdown(defaultDrop);
    if (status === 'Booking') {
      setDetails({
        projectName: '',
        unitNo: '',
        agreementValue: 12000000,
        brokeragePercent: 2,
        expectedRevenue: 240000,
      });
    } else if (status === 'SV Done') {
      setDetails({ projectVisited: '', feedbackScore: 4 });
    } else if (status === 'Negotiation') {
      setDetails({ negotiationStage: defaultDrop, negotiationDetail: '' });
    } else {
      setDetails({});
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanPhone = mobileNumber.replace(/\D/g, '');
    if (cleanPhone.length < 10 || cleanPhone.length > 12) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }

    const assignee =
      assignableMembers.find((m) => m.uid === assigneeUid) || currentUser;

    setSaving(true);
    try {
      const formattedSub = formatSubStatusSummary(primaryStatus, selectedDropdown, details);
      await onCreate({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        mobileNumber: cleanPhone.slice(-10),
        email: email.trim() || `${firstName.trim().toLowerCase() || 'lead'}@client.in`,
        configuration,
        budgetRange,
        targetLocation,
        source,
        assignee,
        primaryStatus,
        subStatus: formattedSub,
        subStatusDetails: details,
        employeeRemark: employeeRemark.trim(),
        managerRemark: isAdmin ? managerRemark.trim() : '',
        nextFollowUp: primaryStatus === 'Not Interested' ? '' : nextFollowUp,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save lead.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-lead-title"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="new-lead-title" className="text-base font-bold text-slate-900">
              Add New Real Estate Lead
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {COMPANY_NAME} · Stored live in Cloud Firestore with immutable audit history
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>First Name *</label>
              <input
                type="text"
                required
                maxLength={80}
                placeholder="e.g., Pravin"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Last Name *</label>
              <input
                type="text"
                required
                maxLength={80}
                placeholder="e.g., More"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Mobile Number *</label>
              <input
                type="tel"
                required
                maxLength={20}
                placeholder="10-digit number (e.g., 9822012345)"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={labelClass}>Email Address</label>
              <input
                type="email"
                maxLength={160}
                placeholder="client@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={labelClass}>Configuration *</label>
              <select
                value={configuration}
                onChange={(e) => setConfiguration(e.target.value as Configuration)}
                className={inputClass}
              >
                {CONFIGURATIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Budget Range *</label>
              <select
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value as BudgetRange)}
                className={inputClass}
              >
                {BUDGET_RANGES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Target Micro-Market *</label>
              <select
                value={targetLocation}
                onChange={(e) => setTargetLocation(e.target.value)}
                className={inputClass}
              >
                {MICRO_MARKETS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={labelClass}>Source of Lead *</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className={inputClass}
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Assigned Executive *</label>
              {isAdmin ? (
                <select
                  value={assigneeUid}
                  onChange={(e) => setAssigneeUid(e.target.value)}
                  className={inputClass}
                >
                  {assignableMembers.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.displayName} ({m.role === 'admin' ? 'Admin' : 'Exec'})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  disabled
                  value={`${currentUser.displayName} (You)`}
                  className={`${inputClass} bg-slate-100 text-slate-600 cursor-not-allowed`}
                />
              )}
            </div>
            <div>
              <label className={labelClass}>Next Follow-Up</label>
              <input
                type="datetime-local"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Primary Lead Status *</label>
            <select
              value={primaryStatus}
              onChange={(e) => handleStatusChange(e.target.value as PrimaryStatus)}
              className={`${inputClass} font-medium`}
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

          <div className={`grid grid-cols-1 ${isAdmin ? 'sm:grid-cols-2' : ''} gap-3.5`}>
            <div>
              <label className={labelClass}>Employee Remark *</label>
              <textarea
                required
                maxLength={1000}
                rows={2}
                placeholder="Client requirements, possession timeline, financing..."
                value={employeeRemark}
                onChange={(e) => setEmployeeRemark(e.target.value)}
                className={inputClass}
              />
            </div>
            {isAdmin && (
              <div>
                <label className={labelClass}>Cluster Head / Admin Coaching Note</label>
                <textarea
                  maxLength={1000}
                  rows={2}
                  placeholder="Coaching guidance or priority instructions..."
                  value={managerRemark}
                  onChange={(e) => setManagerRemark(e.target.value)}
                  className={inputClass}
                />
              </div>
            )}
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
              {saving ? 'Saving to Cloud...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
