import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {ArrowUpRight, AlertTriangle, CheckCircle2, Clock} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {addDaysISO, daysUntil, formatINR, formatTimeShort, todayISO} from '../../lib/utils';

interface AdminOverviewProps {
  onNavigate: (tab: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({onNavigate}) => {
  const {
    state,
    getMemberEffectiveStatus,
    getMemberLatestMembership,
    getPlanById,
    getMemberById,
  } = useGym();

  const today = todayISO();
  const totalMembers = state.members.length;
  const activeMembers = state.members.filter((m) => getMemberEffectiveStatus(m.id) === 'active').length;
  const expiredMembers = state.members.filter((m) => getMemberEffectiveStatus(m.id) === 'expired').length;
  const pendingPayments = state.payments.filter((p) => p.status === 'pending');
  const todayAttendance = state.attendance.filter((a) => a.attendanceDate === today);

  const approvedRevenue = state.payments
    .filter((p) => p.status === 'approved')
    .reduce((sum, p) => sum + p.amountInr, 0);

  const expiringSoon = state.members
    .map((m) => {
      const ms = getMemberLatestMembership(m.id);
      if (!ms || ms.status !== 'active' || !ms.expiryDate) return null;
      const d = daysUntil(ms.expiryDate);
      if (d >= 0 && d <= state.settings.expiryReminderDays) {
        return {member: m, daysLeft: d, expiryDate: ms.expiryDate};
      }
      return null;
    })
    .filter(Boolean) as {member: (typeof state.members)[number]; daysLeft: number; expiryDate: string}[];

  // Last 7 days attendance chart data
  const attendanceChart = Array.from({length: 7}, (_, idx) => {
    const date = addDaysISO(today, idx - 6);
    const count = state.attendance.filter((a) => a.attendanceDate === date).length;
    const label = new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'short',
    });
    return {day: label, checkIns: count};
  });

  // Revenue by plan chart data
  const planRevenueChart = state.plans.map((plan) => ({
    plan: plan.name.replace(' Premium', ''),
    revenue: state.payments
      .filter((p) => p.status === 'approved' && p.planId === plan.id)
      .reduce((sum, p) => sum + p.amountInr, 0),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            Admin Dashboard
          </h2>
          <p className="text-sm text-[#a1a6b0]">
            Daily gym operations, approvals, attendance, and revenue snapshot.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#dc2626] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open QR Scanner
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="rounded-xl border border-white/[0.08] bg-[#121316] p-4 text-left hover:border-white/20 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#a1a6b0]">Total Members</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-white">{totalMembers}</p>
          <p className="mt-1 text-[11px] text-[#707582]">Registered profiles</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="rounded-xl border border-white/[0.08] bg-[#121316] p-4 text-left hover:border-emerald-500/40 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#a1a6b0]">Active Members</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-emerald-400">
            {activeMembers}
          </p>
          <p className="mt-1 text-[11px] text-[#707582]">Verified &amp; current</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="rounded-xl border border-white/[0.08] bg-[#121316] p-4 text-left hover:border-red-500/40 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#a1a6b0]">Expired Members</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-red-400">
            {expiredMembers}
          </p>
          <p className="mt-1 text-[11px] text-[#707582]">Needs renewal</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('payments')}
          className="rounded-xl border border-white/[0.08] bg-[#121316] p-4 text-left hover:border-amber-500/40 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#a1a6b0]">Pending Payments</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-amber-400">
            {pendingPayments.length}
          </p>
          <p className="mt-1 text-[11px] text-[#707582]">Awaiting approval</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="rounded-xl border border-white/[0.08] bg-[#121316] p-4 text-left hover:border-[#d4a03a]/50 transition-colors cursor-pointer col-span-2 sm:col-span-1"
        >
          <p className="text-xs text-[#a1a6b0]">Today&apos;s Attendance</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#d4a03a]">
            {todayAttendance.length}
          </p>
          <p className="mt-1 text-[11px] text-[#707582]">Check-ins logged</p>
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">Weekly Attendance Trend</h3>
              <p className="text-xs text-[#707582]">Daily QR &amp; manual check-ins (last 7 days)</p>
            </div>
            <span className="font-mono-tabular text-xs text-[#a1a6b0]">
              {state.attendance.length} total logs
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#707582" fontSize={12} tickLine={false} />
                <YAxis stroke="#707582" fontSize={12} allowDecimals={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#181a1f',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="checkIns" name="Check-ins" fill="#dc2626" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">Approved Revenue by Plan</h3>
              <p className="text-xs text-[#707582]">Verified UPI payments only</p>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-[#d4a03a]">
              {formatINR(approvedRevenue)}
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planRevenueChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="plan" stroke="#707582" fontSize={12} tickLine={false} />
                <YAxis stroke="#707582" fontSize={12} tickLine={false} />
                <Tooltip
                  formatter={(v) => [formatINR(Number(v || 0)), 'Revenue']}
                  contentStyle={{
                    background: '#181a1f',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#d4a03a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Payments Queue */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Pending Payment Approvals</h3>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-medium text-[#d4a03a] hover:underline cursor-pointer"
            >
              Review all
            </button>
          </div>
          {pendingPayments.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#707582] flex flex-col items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-emerald-500/70" />
              All UPI payments have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {pendingPayments.slice(0, 4).map((p) => {
                const member = getMemberById(p.memberId);
                const plan = getPlanById(p.planId);
                return (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {member?.fullName || 'Unknown Member'}
                      </p>
                      <p className="text-xs text-[#a1a6b0] truncate">
                        {plan?.name} · UTR <span className="font-mono-tabular">{p.utrNumber}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular text-sm font-semibold text-amber-300">
                        {formatINR(p.amountInr)}
                      </p>
                      <p className="text-[11px] text-[#707582]">Pending</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Expiry Reminders + Today Check-ins */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-white">Expiring Soon</h3>
              <span className="text-xs text-[#707582]">
                Next {state.settings.expiryReminderDays} days
              </span>
            </div>
            {expiringSoon.length === 0 ? (
              <p className="text-xs text-[#707582]">No active memberships expiring this week.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {expiringSoon.map((item) => (
                  <div key={item.member.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {item.member.fullName}
                        </p>
                        <p className="text-xs font-mono-tabular text-[#707582]">
                          {item.member.memberCode} · Ends {item.expiryDate}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-amber-300 whitespace-nowrap shrink-0">
                      {item.daysLeft}d left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/[0.06]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">Latest Check-Ins Today</h3>
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="text-xs text-[#d4a03a] hover:underline cursor-pointer"
              >
                View log
              </button>
            </div>
            <div className="space-y-2">
              {todayAttendance.slice(0, 3).map((att) => {
                const mem = getMemberById(att.memberId);
                return (
                  <div key={att.id} className="flex items-center justify-between text-xs">
                    <span className="text-[#e5e7eb] truncate">
                      {mem?.fullName || 'Member'} ·{' '}
                      <span className="font-mono-tabular text-[#707582]">{mem?.memberCode}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[#a1a6b0] shrink-0">
                      <Clock className="h-3 w-3" />
                      {formatTimeShort(att.checkInTime)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
