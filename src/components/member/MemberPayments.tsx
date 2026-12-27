import React, {useState} from 'react';
import {Copy, Check, Upload, Image as ImageIcon, AlertCircle, Clock} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {QRCodeDisplay} from '../common/QRCodeDisplay';
import {
  buildUpiUri,
  formatDateShort,
  formatINR,
  readFileAsDataUrl,
  sanitizeImageSrc,
  validateImageFile,
} from '../../lib/utils';

interface MemberPaymentsProps {
  memberId: string;
}

export const MemberPayments: React.FC<MemberPaymentsProps> = ({memberId}) => {
  const {
    state,
    getMemberLatestMembership,
    getMemberEffectiveStatus,
    getPlanById,
    submitPaymentRequest,
    notify,
  } = useGym();

  const [selectedPlanId, setSelectedPlanId] = useState(state.plans[2]?.id || state.plans[0]?.id || '');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const selectedPlan = getPlanById(selectedPlanId) || state.plans[0];
  const latestMs = getMemberLatestMembership(memberId);
  const status = getMemberEffectiveStatus(memberId);
  const myPayments = state.payments
    .filter((p) => p.memberId === memberId)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(state.settings.upiId);
      setCopied(true);
      notify('UPI ID copied to clipboard', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify(`UPI ID: ${state.settings.upiId}`, 'info');
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 4);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setScreenshotUrl(dataUrl);
    } catch {
      setError('Failed to read screenshot file.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = submitPaymentRequest({
      memberId,
      planId: selectedPlan.id,
      utrNumber,
      screenshotUrl,
    });
    if (!res.ok) {
      setError(res.error || 'Could not submit payment.');
      return;
    }
    setUtrNumber('');
    setScreenshotUrl('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-white tracking-tight">
          Membership &amp; Payments
        </h2>
        <p className="text-sm text-[#a1a6b0]">
          Pay via the Gym Owner&apos;s UPI QR code, submit your UTR reference &amp; screenshot, and wait for Admin approval to activate your membership.
        </p>
      </div>

      {/* Current Membership Summary */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#a1a6b0]">Current Membership</p>
          <p className="mt-1 font-display text-2xl font-bold text-white">
            {latestMs ? getPlanById(latestMs.planId)?.name : 'No Plan Selected'}
          </p>
          <p className="mt-0.5 text-xs text-[#a1a6b0] font-mono-tabular">
            {latestMs?.startDate ? `${formatDateShort(latestMs.startDate)} → ${formatDateShort(latestMs.expiryDate)}` : 'Activates immediately after Admin approves payment'}
          </p>
        </div>
        <span
          className={`text-sm font-semibold capitalize ${
            status === 'active'
              ? 'text-emerald-400'
              : status === 'pending'
              ? 'text-amber-400'
              : 'text-red-400'
          }`}
        >
          {status === 'none' ? 'Not Active' : status}
        </span>
      </div>

      {/* Plan Picker + Owner UPI QR + UTR Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
          <h3 className="text-base font-semibold text-white">1. Pay Gym Owner via UPI</h3>
          <div className="flex justify-center py-2">
            {state.settings.upiQrUrl ? (
              <div className="rounded-xl bg-white p-3 w-52 h-52 flex items-center justify-center">
                <img
                  src={sanitizeImageSrc(state.settings.upiQrUrl)}
                  alt="Gym Owner UPI QR Code"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <QRCodeDisplay
                value={buildUpiUri(
                  state.settings.upiId,
                  state.settings.upiPayeeName,
                  selectedPlan?.priceInr,
                  `${selectedPlan?.name} Membership`
                )}
                size={180}
                label={`Scan to pay ${formatINR(selectedPlan?.priceInr || 0)}`}
              />
            )}
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0a0a0c] p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#707582]">Owner UPI ID</p>
              <p className="font-mono-tabular text-sm font-medium text-white truncate">
                {state.settings.upiId}
              </p>
            </div>
            <button
              type="button"
              onClick={copyUpi}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#181a1f] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#22252c] shrink-0 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4"
        >
          <h3 className="text-base font-semibold text-white">2. Select Plan &amp; Submit Proof</h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {state.plans.map((p) => {
              const selected = p.id === selectedPlanId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlanId(p.id)}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#d4a03a] bg-[#1d1910]'
                      : 'border-white/[0.08] bg-[#0a0a0c] hover:border-white/20'
                  }`}
                >
                  <p className="text-xs font-medium text-white truncate">{p.name}</p>
                  <p className="mt-1 font-mono-tabular text-base font-semibold text-[#d4a03a]">
                    {formatINR(p.priceInr)}
                  </p>
                  <p className="text-[11px] text-[#707582]">{p.durationDays} days</p>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="utr-input">
              UTR / Transaction Reference Number
            </label>
            <input
              id="utr-input"
              required
              type="text"
              value={utrNumber}
              onChange={(e) => setUtrNumber(e.target.value)}
              placeholder="12-digit UTR from PhonePe / GPay / Paytm"
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm font-mono-tabular text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#d1d5db] mb-1.5">
              Payment Screenshot Proof (PNG / JPG / WebP, max 4 MB)
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#0a0a0c] px-4 py-3 text-xs font-medium text-[#d1d5db] hover:border-[#d4a03a]/60 cursor-pointer">
                <Upload className="h-4 w-4 text-[#d4a03a]" />
                {screenshotUrl ? 'Replace Screenshot' : 'Upload Payment Screenshot'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
              {screenshotUrl && (
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <ImageIcon className="h-4 w-4" />
                  <span>Screenshot attached</span>
                </div>
              )}
            </div>
            {screenshotUrl && (
              <img
                src={screenshotUrl}
                alt="Preview of uploaded payment screenshot"
                className="mt-3 max-h-40 rounded-lg border border-white/10 object-contain bg-black"
              />
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#dc2626] py-3 text-sm font-semibold text-white hover:bg-[#b91c1c] transition-colors cursor-pointer"
          >
            Submit Payment for Admin Approval ({formatINR(selectedPlan?.priceInr || 0)})
          </button>

          <p className="text-[11px] text-[#707582] flex items-start gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Your membership stays Pending until the Gym Owner verifies your UTR reference and clicks Approve.
            </span>
          </p>
        </form>
      </div>

      {/* Payment History */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
        <h3 className="text-base font-semibold text-white">Payment History</h3>
        {myPayments.length === 0 ? (
          <p className="text-xs text-[#707582]">No payments submitted yet.</p>
        ) : (
          <div className="divide-y divide-white/[0.06] text-xs">
            {myPayments.map((p) => {
              const plan = getPlanById(p.planId);
              return (
                <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-white">
                      {plan?.name} — <span className="font-mono-tabular">{formatINR(p.amountInr)}</span>
                    </p>
                    <p className="text-[#a1a6b0] font-mono-tabular">
                      UTR: {p.utrNumber} · {formatDateShort(p.submittedAt)}
                    </p>
                    {p.rejectionReason && (
                      <p className="mt-1 text-red-300">Note: {p.rejectionReason}</p>
                    )}
                  </div>
                  <span
                    className={`font-semibold capitalize ${
                      p.status === 'approved'
                        ? 'text-emerald-400'
                        : p.status === 'rejected'
                        ? 'text-red-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
