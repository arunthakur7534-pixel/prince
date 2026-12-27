import React, {useMemo, useState} from 'react';
import {Download} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {QRScanner} from '../common/QRScanner';
import {exportToExcelCSV, formatDateShort, formatTimeShort, todayISO} from '../../lib/utils';

export const AdminAttendance: React.FC = () => {
  const {state, session, getMemberById, notify} = useGym();
  const [selectedDate, setSelectedDate] = useState(todayISO());

  const rows = useMemo(() => {
    return state.attendance
      .filter((a) => (!selectedDate ? true : a.attendanceDate === selectedDate))
      .sort((a, b) => b.checkInTime.localeCompare(a.checkInTime));
  }, [state.attendance, selectedDate]);

  const handleExport = () => {
    exportToExcelCSV(
      `rbss-attendance-${selectedDate || 'all'}.csv`,
      ['Date', 'Time', 'Member ID', 'Member Name', 'Method', 'Recorded By', 'Notes'],
      rows.map((a) => {
        const mem = getMemberById(a.memberId);
        return [
          a.attendanceDate,
          formatTimeShort(a.checkInTime),
          mem?.memberCode || '',
          mem?.fullName || 'Unknown',
          a.checkInMethod.toUpperCase(),
          a.recordedBy,
          a.notes || '',
        ];
      })
    );
    notify('Exported attendance report CSV', 'success');
  };

  return (
    <div className="space-y-6">
      <QRScanner recordedBy={session?.name || 'Admin'} />

      <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">Attendance Log</h3>
            <p className="text-xs text-[#707582]">
              {rows.length} {rows.length === 1 ? 'entry' : 'entries'} recorded
              {selectedDate ? ` on ${formatDateShort(selectedDate)}` : ' across all dates'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-xs font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSelectedDate('')}
              className="rounded-lg border border-white/10 bg-[#181a1f] px-3 py-2 text-xs text-[#d1d5db] hover:text-white cursor-pointer"
            >
              Show All
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#181a1f] px-3 py-2 text-xs font-medium text-white hover:bg-[#22252c] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#d4a03a]" />
              CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#a1a6b0]">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Check-In Time</th>
                <th className="py-2.5 px-3">Member ID</th>
                <th className="py-2.5 px-3">Member Name</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#707582]">
                    No attendance records for the selected date.
                  </td>
                </tr>
              ) : (
                rows.map((a) => {
                  const mem = getMemberById(a.memberId);
                  return (
                    <tr key={a.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3 font-mono-tabular text-[#a1a6b0]">
                        {formatDateShort(a.attendanceDate)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-white">
                        {formatTimeShort(a.checkInTime)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-[#d4a03a]">
                        {mem?.memberCode || '—'}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-white">
                        {mem?.fullName || 'Unknown'}
                        {a.notes && <span className="block text-[11px] text-amber-300">{a.notes}</span>}
                      </td>
                      <td className="py-2.5 px-3 uppercase text-[#d1d5db]">{a.checkInMethod}</td>
                      <td className="py-2.5 px-3 text-[#a1a6b0]">{a.recordedBy}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
