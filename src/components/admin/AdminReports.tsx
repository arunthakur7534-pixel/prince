import React, {useState} from 'react';
import {Download, FileSpreadsheet} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {exportToExcelCSV, formatDateShort, formatINR, formatTimeShort, todayISO} from '../../lib/utils';

type ReportKey = 'all_members' | 'active_expired' | 'daily_attendance' | 'payments' | 'pending_payments';

export const AdminReports: React.FC = () => {
  const {
    state,
    getMemberEffectiveStatus,
    getMemberLatestMembership,
    getPlanById,
    getTrainerById,
    getMemberById,
    notify,
  } = useGym();

  const [reportDate, setReportDate] = useState(todayISO());

  const reports: {
    key: ReportKey;
    title: string;
    description: string;
    countLabel: string;
    onExport: () => void;
  }[] = [
    {
      key: 'all_members',
      title: 'Total Members Report',
      description: 'Complete member directory with unique IDs, contact numbers, assigned trainers, and current plan status.',
      countLabel: `${state.members.length} members`,
      onExport: () => {
        exportToExcelCSV(
          'rbss-total-members.csv',
          ['Member ID', 'Name', 'Phone', 'Email', 'Trainer', 'Plan', 'Status', 'Start Date', 'Expiry Date', 'Joined'],
          state.members.map((m) => {
            const ms = getMemberLatestMembership(m.id);
            const plan = ms ? getPlanById(ms.planId) : undefined;
            const trainer = getTrainerById(m.assignedTrainerId);
            return [
              m.memberCode,
              m.fullName,
              m.phone,
              m.email,
              trainer?.fullName || 'Unassigned',
              plan?.name || 'None',
              getMemberEffectiveStatus(m.id).toUpperCase(),
              ms?.startDate || '',
              ms?.expiryDate || '',
              m.joinedDate,
            ];
          })
        );
        notify('Downloaded Total Members CSV', 'success');
      },
    },
    {
      key: 'active_expired',
      title: 'Active & Expired Memberships Report',
      description: 'Membership validity audit comparing active members against expired accounts needing follow-up.',
      countLabel: `${
        state.members.filter((m) => {
          const s = getMemberEffectiveStatus(m.id);
          return s === 'active' || s === 'expired';
        }).length
      } records`,
      onExport: () => {
        exportToExcelCSV(
          'rbss-active-expired-memberships.csv',
          ['Member ID', 'Name', 'Phone', 'Status', 'Plan', 'Start Date', 'Expiry Date'],
          state.members
            .filter((m) => {
              const s = getMemberEffectiveStatus(m.id);
              return s === 'active' || s === 'expired';
            })
            .map((m) => {
              const ms = getMemberLatestMembership(m.id);
              const plan = ms ? getPlanById(ms.planId) : undefined;
              return [
                m.memberCode,
                m.fullName,
                m.phone,
                getMemberEffectiveStatus(m.id).toUpperCase(),
                plan?.name || 'None',
                ms?.startDate || '',
                ms?.expiryDate || '',
              ];
            })
        );
        notify('Downloaded Active & Expired Memberships CSV', 'success');
      },
    },
    {
      key: 'daily_attendance',
      title: 'Daily Attendance Report',
      description: `All QR and manual check-ins logged on ${formatDateShort(reportDate)}.`,
      countLabel: `${state.attendance.filter((a) => a.attendanceDate === reportDate).length} check-ins`,
      onExport: () => {
        exportToExcelCSV(
          `rbss-daily-attendance-${reportDate}.csv`,
          ['Date', 'Time', 'Member ID', 'Member Name', 'Method', 'Recorded By'],
          state.attendance
            .filter((a) => a.attendanceDate === reportDate)
            .map((a) => {
              const m = getMemberById(a.memberId);
              return [
                a.attendanceDate,
                formatTimeShort(a.checkInTime),
                m?.memberCode || '',
                m?.fullName || 'Unknown',
                a.checkInMethod.toUpperCase(),
                a.recordedBy,
              ];
            })
        );
        notify(`Downloaded Daily Attendance CSV for ${reportDate}`, 'success');
      },
    },
    {
      key: 'payments',
      title: 'Complete Payment Report',
      description: 'Every approved, pending, and rejected UPI transaction with UTR numbers and review timestamps.',
      countLabel: `${state.payments.length} transactions`,
      onExport: () => {
        exportToExcelCSV(
          'rbss-payments-report.csv',
          ['Date', 'Member ID', 'Member Name', 'Plan', 'Amount INR', 'Method', 'UTR Number', 'Status', 'Reviewed By', 'Rejection Reason'],
          state.payments.map((p) => {
            const m = getMemberById(p.memberId);
            const plan = getPlanById(p.planId);
            return [
              p.submittedAt.slice(0, 10),
              m?.memberCode || '',
              m?.fullName || 'Unknown',
              plan?.name || '',
              p.amountInr,
              p.paymentMethod,
              p.utrNumber,
              p.status.toUpperCase(),
              p.reviewedBy || '',
              p.rejectionReason || '',
            ];
          })
        );
        notify('Downloaded Complete Payments CSV', 'success');
      },
    },
    {
      key: 'pending_payments',
      title: 'Pending Payment Report',
      description: 'Actionable queue of unverified UTR references awaiting Owner/Admin confirmation.',
      countLabel: `${state.payments.filter((p) => p.status === 'pending').length} pending`,
      onExport: () => {
        const pending = state.payments.filter((p) => p.status === 'pending');
        exportToExcelCSV(
          'rbss-pending-payments.csv',
          ['Submitted Date', 'Member ID', 'Member Name', 'Phone', 'Plan', 'Amount INR', 'UTR Number'],
          pending.map((p) => {
            const m = getMemberById(p.memberId);
            const plan = getPlanById(p.planId);
            return [
              p.submittedAt.slice(0, 10),
              m?.memberCode || '',
              m?.fullName || 'Unknown',
              m?.phone || '',
              plan?.name || '',
              p.amountInr,
              p.utrNumber,
            ];
          })
        );
        notify('Downloaded Pending Payments CSV', 'success');
      },
    },
  ];

  const totalApproved = state.payments
    .filter((p) => p.status === 'approved')
    .reduce((sum, p) => sum + p.amountInr, 0);
  const totalPending = state.payments
    .filter((p) => p.status === 'pending')
    .reduce((sum, p) => sum + p.amountInr, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            Reports &amp; CSV Export
          </h2>
          <p className="text-sm text-[#a1a6b0]">
            UTF-8 BOM Excel-compatible CSV exports with spreadsheet formula protection.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#a1a6b0]">
          <label htmlFor="report-date">Attendance date:</label>
          <input
            id="report-date"
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="rounded-lg border border-white/10 bg-[#121316] px-3 py-2 text-xs font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
          />
        </div>
      </div>

      {/* Summary Figures */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
          <p className="text-xs text-[#a1a6b0]">Approved Revenue</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-emerald-400">
            {formatINR(totalApproved)}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
          <p className="text-xs text-[#a1a6b0]">Pending Amount</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-amber-400">
            {formatINR(totalPending)}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
          <p className="text-xs text-[#a1a6b0]">Active Memberships</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-white">
            {state.members.filter((m) => getMemberEffectiveStatus(m.id) === 'active').length}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
          <p className="text-xs text-[#a1a6b0]">Expired Memberships</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-red-400">
            {state.members.filter((m) => getMemberEffectiveStatus(m.id) === 'expired').length}
          </p>
        </div>
      </div>

      {/* Report Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((rep) => (
          <div
            key={rep.key}
            className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="h-5 w-5 text-[#d4a03a] shrink-0" />
                  <h3 className="text-base font-semibold text-white">{rep.title}</h3>
                </div>
                <span className="text-xs font-mono-tabular text-[#a1a6b0] shrink-0">
                  {rep.countLabel}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#a1a6b0] leading-relaxed">{rep.description}</p>
            </div>
            <button
              type="button"
              onClick={rep.onExport}
              className="self-start inline-flex items-center gap-2 rounded-lg bg-[#181a1f] border border-white/15 px-4 py-2 text-xs font-medium text-white hover:border-[#d4a03a]/60 hover:bg-[#22252c] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#d4a03a]" />
              Download Excel CSV
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
