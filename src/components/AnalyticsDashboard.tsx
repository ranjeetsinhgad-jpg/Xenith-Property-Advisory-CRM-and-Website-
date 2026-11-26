import React, { useMemo, useState } from 'react';
import { COMPANY_NAME, Lead, UserProfile } from '../types/crm';
import { computeAnalytics, formatINRCompact } from '../utils/crmUtils';
import {
  Users,
  PhoneCall,
  MapPin,
  Handshake,
  IndianRupee,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';

interface AnalyticsDashboardProps {
  leads: Lead[];
  currentUser: UserProfile;
  teamMembers: UserProfile[];
  onDrillDownAgent: (agentUid: string) => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  leads,
  currentUser,
  teamMembers,
  onDrillDownAgent,
}) => {
  const [svPeriod, setSvPeriod] = useState<7 | 30>(30);
  const isAdmin = currentUser.role === 'admin';

  const stats = useMemo(
    () => computeAnalytics(leads, svPeriod, isAdmin ? teamMembers : [currentUser]),
    [leads, svPeriod, isAdmin, teamMembers, currentUser]
  );

  const maxSourceTotal = Math.max(...stats.sourceBreakdown.map((s) => s.total), 1);

  return (
    <div className="space-y-6">
      {/* Header Row with Weekly / Monthly Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {isAdmin
              ? `${COMPANY_NAME} · Cluster Performance & MIS`
              : `${currentUser.displayName} · Personal Sales Analytics`}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin
              ? 'Live real-time Firestore telemetry across all executives, lead sources, and projected brokerage'
              : 'Your real-time personal calling performance, conversion funnel, and brokerage progress'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSvPeriod(7)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              svPeriod === 7
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Weekly (7d)
          </button>
          <button
            type="button"
            onClick={() => setSvPeriod(30)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              svPeriod === 30
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly (30d)
          </button>
        </div>
      </div>

      {/* 1. Top 5 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Leads Received</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.totalLeads}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {isAdmin ? 'Synced across all executives' : 'Assigned to your queue'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Calls Completed Today</span>
            <PhoneCall className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.callsCompletedToday}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Logged to immutable audit trail
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">
              Site Visits ({svPeriod === 7 ? 'Weekly' : 'Monthly'})
            </span>
            <MapPin className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.svScheduledCount}{' '}
              <span className="text-sm font-normal text-slate-400">/</span>{' '}
              <span className="text-emerald-700">{stats.svDoneCount}</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Scheduled vs. Completed visits
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Active Negotiations</span>
            <Handshake className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums">
              {stats.activeNegotiations}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Rate discussion &amp; token stage
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Bookings &amp; Brokerage</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
              {formatINRCompact(stats.projectedBrokerageRevenue)}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              {stats.totalBookings} bookings · GMV {formatINRCompact(stats.totalAgreementValue)}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Funnel Visualizer & Source Efficiency */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Pipeline Conversion Funnel
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Stage-by-stage progression from lead ingestion to unit booking
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
              Overall:{' '}
              {stats.totalLeads > 0
                ? ((stats.totalBookings / stats.totalLeads) * 100).toFixed(1)
                : '0.0'}
              %
            </span>
          </div>

          <div className="mt-5 space-y-4 flex-1 flex flex-col justify-center">
            {stats.funnel.map((stage, idx) => {
              const barColors = [
                'bg-slate-800',
                'bg-blue-700',
                'bg-amber-500',
                'bg-amber-600',
                'bg-emerald-600',
              ];
              return (
                <div key={stage.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      0{idx + 1}. {stage.label}
                    </span>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      {idx > 0 && (
                        <span className="text-[11px] text-slate-500">
                          Step: {stage.stepConversion}%
                        </span>
                      )}
                      <span className="font-bold text-slate-900">
                        {stage.count}{' '}
                        <span className="font-normal text-slate-500">
                          ({stage.percentOfTotal}%)
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-md overflow-hidden">
                    <div
                      className={`h-full rounded-md transition-all duration-300 ${barColors[idx]}`}
                      style={{
                        width: `${Math.max(stage.percentOfTotal, stage.count > 0 ? 4 : 0)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Source Efficiency &amp; Lead Quality
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Lead volume, site visit qualification, and booking conversion by acquisition channel
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>

          <div className="mt-4 divide-y divide-slate-100 flex-1">
            {stats.sourceBreakdown.map((item) => {
              const widthPct = Math.round((item.total / maxSourceTotal) * 100);
              return (
                <div key={item.source} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 truncate">{item.source}</span>
                    <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                      <span className="text-slate-600">{item.total} leads</span>
                      <span className="text-slate-500">{item.svDone} SV</span>
                      <span className="font-bold text-emerald-700">
                        {item.bookings} booked ({item.conversionRate}%)
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(widthPct, item.total > 0 ? 5 : 0)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-slate-600 tabular-nums w-16 text-right">
                      {formatINRCompact(item.revenue)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 3. Team Leader / Agent Performance Table + Micro-Market Demand */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Sales Executive Performance Matrix
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAdmin
                  ? 'Click any executive row to drill down into their live calling pipeline'
                  : 'Your current conversion metrics'}
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {stats.agentPerformance.length}{' '}
              {stats.agentPerformance.length === 1 ? 'Executive' : 'Executives'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Agent Name</th>
                  <th className="py-3 px-3 font-semibold text-right">Leads</th>
                  <th className="py-3 px-3 font-semibold text-right">Calls Logged</th>
                  <th className="py-3 px-3 font-semibold text-right">SVs Sched</th>
                  <th className="py-3 px-3 font-semibold text-right">SVs Done</th>
                  <th className="py-3 px-3 font-semibold text-right">Bookings</th>
                  <th className="py-3 px-3 font-semibold text-right">Conv. %</th>
                  <th className="py-3 px-4 font-semibold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.agentPerformance.map((row) => (
                  <tr
                    key={row.agentUid}
                    onClick={() => isAdmin && onDrillDownAgent(row.agentUid)}
                    className={`${
                      isAdmin ? 'hover:bg-blue-50/50 cursor-pointer' : ''
                    } transition-colors group`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <div>
                          <p className="font-semibold text-slate-900">{row.agentName}</p>
                          {row.agentEmail && (
                            <p className="text-[11px] text-slate-400">{row.agentEmail}</p>
                          )}
                        </div>
                        {isAdmin && (
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.leadsAssigned}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.callsLogged}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700 font-medium">
                      {row.svScheduled}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 font-medium">
                      {row.svDone}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                      {row.bookings}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.conversionRate}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                      {formatINRCompact(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Micro-Market Demand</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active enquiries and closures by micro-market
            </p>
          </div>
          {stats.microMarketDemand.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Add or import leads to view micro-market demand.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {stats.microMarketDemand.map((loc) => (
                <div
                  key={loc.location}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-slate-800">{loc.location}</span>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="text-slate-600">{loc.count} leads</span>
                    <span className="font-semibold text-emerald-700 w-16 text-right">
                      {loc.bookings} booked
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
