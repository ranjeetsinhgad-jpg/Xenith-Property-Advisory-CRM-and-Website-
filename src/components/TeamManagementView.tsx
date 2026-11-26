import React, { useState } from 'react';
import { COMPANY_NAME, Lead, UserProfile, UserRole } from '../types/crm';
import { formatShortDateTime } from '../utils/crmUtils';
import { Shield, UserCheck, Users, Copy, Check } from 'lucide-react';

interface TeamManagementViewProps {
  currentUser: UserProfile;
  teamMembers: UserProfile[];
  leads: Lead[];
  onChangeRole: (member: UserProfile, newRole: UserRole) => Promise<void>;
  onToggleActive: (member: UserProfile, nextActive: boolean) => Promise<void>;
}

export const TeamManagementView: React.FC<TeamManagementViewProps> = ({
  currentUser,
  teamMembers,
  leads,
  onChangeRole,
  onToggleActive,
}) => {
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleRoleSelect = async (member: UserProfile, nextRole: UserRole) => {
    if (member.uid === currentUser.uid) return;
    setUpdatingUid(member.uid);
    try {
      await onChangeRole(member, nextRole);
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleActiveToggle = async (member: UserProfile) => {
    if (member.uid === currentUser.uid) return;
    setUpdatingUid(member.uid);
    try {
      await onToggleActive(member, !member.isActive);
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {COMPANY_NAME} · Team &amp; Role Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Promote Cluster Heads (Admin) or manage Sales Executive accounts in real time
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyInviteLink}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          {copiedUrl ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-700">Workspace URL Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Team Sign-Up Link</span>
            </>
          )}
        </button>
      </div>

      {/* Onboarding Note */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-start gap-2.5">
          <Users className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Share the workspace link with your executives. When they sign in with Google or
            Email/Password, their account appears here automatically as a{' '}
            <strong className="text-slate-900">Sales Executive</strong> with strict lead isolation
            to their own assigned leads.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
          {teamMembers.length} {teamMembers.length === 1 ? 'member' : 'members'}
        </span>
      </div>

      {/* Team Members Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Team Member</th>
                <th className="py-3 px-3 font-semibold">Email</th>
                <th className="py-3 px-3 font-semibold text-right">Assigned Leads</th>
                <th className="py-3 px-3 font-semibold">Joined</th>
                <th className="py-3 px-3 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teamMembers.map((member) => {
                const isSelf = member.uid === currentUser.uid;
                const leadCount = leads.filter((l) => l.assignedTo === member.uid).length;
                const isBusy = updatingUid === member.uid;

                return (
                  <tr key={member.uid} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {member.role === 'admin' ? (
                          <Shield className="w-4 h-4 text-blue-700 shrink-0" />
                        ) : (
                          <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">
                            {member.displayName}{' '}
                            {isSelf && (
                              <span className="text-[11px] font-normal text-slate-500">(You)</span>
                            )}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">
                            {member.uid.slice(0, 10)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                      {member.email}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {leadCount}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap">
                      {formatShortDateTime(member.createdAt)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {isSelf ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                          Admin / Cluster Head
                        </span>
                      ) : (
                        <select
                          disabled={isBusy}
                          value={member.role}
                          onChange={(e) =>
                            handleRoleSelect(member, e.target.value as UserRole)
                          }
                          aria-label={`Role for ${member.displayName}`}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none disabled:opacity-50"
                        >
                          <option value="executive">Sales Executive</option>
                          <option value="admin">Admin / Cluster Head</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {isSelf ? (
                        <span className="text-xs font-semibold text-emerald-700">Active</span>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleActiveToggle(member)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-50 ${
                            member.isActive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {member.isActive ? 'Active' : 'Inactive'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
