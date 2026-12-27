import React, {useMemo, useState} from 'react';
import {CheckCircle2, XCircle, Image as ImageIcon, X} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {formatDateShort, formatINR, formatTimeShort, sanitizeImageSrc} from '../../lib/utils';
import type {PaymentRecord} from '../../types/gym';

export const AdminPayments: React.FC = () => {
  const {state, getMemberById, getPlanById, approvePayment, rejectPayment} = useGym();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [previewShot, setPreviewShot] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<PaymentRecord | null>(null);
  const [reason, setReason] = useState('');

  const filtered = useMemo(() => {
    return state.payments
      .filter((p) => (filter === 'all' ? true : p.status === filter))
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }, [state.payments, filter]);

  const confirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejecting) return;
    rejectPayment(rejecting.id, reason);
    setRejecting(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            UPI Payment Approvals
          </h2>
          <p className="text-sm text-[#a1a6b0]">
            Verify UTR references and screenshots before activating memberships. No paid gateway required.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#121316] p-1 border border-white/[0.08]">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                filter === tab ? 'bg-[#22252e] text-white' : 'text-[#a1a6b0] hover:text-white'
              }`}
            >
              {tab}
              {tab === 'pending' &&
                ` (${state.payments.filter((p) => p.status === 'pending').length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#121316] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#a1a6b0]">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Plan &amp; Amount</th>
                <th className="py-3 px-4">UTR / Reference</th>
                <th className="py-3 px-4">Proof</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#707582]">
                    No {filter === 'all' ? '' : filter} payment records found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const member = getMemberById(p.memberId);
                  const plan = getPlanById(p.planId);
                  return (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <p className="font-medium text-white">{member?.fullName || 'Member'}</p>
                        <p className="text-xs font-mono-tabular text-[#707582]">
                          {member?.memberCode}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-xs text-[#e5e7eb]">{plan?.name}</p>
                        <p className="font-mono-tabular text-sm font-semibold text-white">
                          {formatINR(p.amountInr)}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-[#d4a03a]">
                        {p.utrNumber}
                      </td>
                      <td className="py-3 px-4">
                        {p.screenshotUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewShot(p.screenshotUrl)}
                            className="inline-flex items-center gap-1.5 text-xs text-[#d4a03a] hover:underline cursor-pointer"
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            View screenshot
                          </button>
                        ) : (
                          <span className="text-xs text-[#707582]">Demo (no file)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#a1a6b0]">
                        {formatDateShort(p.submittedAt)}
                        <br />
                        <span className="text-[11px] text-[#707582]">
                          {formatTimeShort(p.submittedAt)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-medium capitalize ${
                            p.status === 'approved'
                              ? 'text-emerald-400'
                              : p.status === 'rejected'
                              ? 'text-red-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {p.status}
                        </span>
                        {p.rejectionReason && (
                          <p className="text-[11px] text-red-300/80 max-w-[180px] truncate mt-0.5">
                            {p.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {p.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => approvePayment(p.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejecting(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/10 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <p className="text-right text-xs text-[#707582]">
                            {p.reviewedBy || 'Reviewed'}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Screenshot Lightbox */}
      {previewShot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewShot(null)}
        >
          <div
            className="relative max-w-lg w-full rounded-2xl border border-white/15 bg-[#121316] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">Submitted Payment Screenshot</h3>
              <button
                type="button"
                onClick={() => setPreviewShot(null)}
                className="p-1 text-[#a1a6b0] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={sanitizeImageSrc(previewShot)}
              alt="Payment screenshot proof"
              className="w-full max-h-[70vh] object-contain rounded-lg bg-black"
            />
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={confirmReject}
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121316] p-6 space-y-4"
          >
            <h3 className="font-display text-2xl font-bold text-white">Reject Payment</h3>
            <p className="text-xs text-[#a1a6b0]">
              UTR <span className="font-mono-tabular text-white">{rejecting.utrNumber}</span> ·{' '}
              {formatINR(rejecting.amountInr)}
            </p>
            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Reason shown to member</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. UTR not found in bank statement"
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejecting(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs text-[#d1d5db] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-500 cursor-pointer"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
