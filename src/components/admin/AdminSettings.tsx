import React, {useState} from 'react';
import {Upload, RotateCcw, Save, Database, CheckCircle2, AlertCircle} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {GymLogo} from '../common/GymLogo';
import {QRCodeDisplay} from '../common/QRCodeDisplay';
import {buildUpiUri, readFileAsDataUrl, validateImageFile} from '../../lib/utils';

export const AdminSettings: React.FC = () => {
  const {state, isSupabaseReady, updateSettings, resetDemoData, notify} = useGym();
  const [form, setForm] = useState({...state.settings});

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'upiQrUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 4);
    if (err) {
      notify(err, 'error');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setForm((prev) => ({...prev, [field]: dataUrl}));
      updateSettings({[field]: dataUrl});
    } catch {
      notify('Could not load the selected image.', 'error');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-white tracking-tight">
          Gym Settings &amp; Branding
        </h2>
        <p className="text-sm text-[#a1a6b0]">
          Update your official gym logo, Owner UPI QR code, contact information, and Help Center details.
        </p>
      </div>

      {/* Logo & UPI QR Upload Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">Official Gym Logo</h3>
          <p className="text-xs text-[#a1a6b0]">
            Displayed identically across the header, login page, registration, Admin, Trainer, and Member dashboards. Uses Supabase Storage bucket <span className="font-mono-tabular text-white">gym-assets</span> when connected.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-5 pt-2">
            <GymLogo src={form.logoUrl} size="xl" />
            <div className="space-y-2.5 flex-1">
              <label className="inline-flex items-center gap-2 rounded-lg bg-[#dc2626] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#b91c1c] cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                Upload New Logo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e, 'logoUrl')}
                />
              </label>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({...prev, logoUrl: '/rbss-logo.png'}));
                    updateSettings({logoUrl: '/rbss-logo.png'});
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-[#a1a6b0] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restore Uploaded RBSS Logo
                </button>
              </div>
              <p className="text-[11px] text-[#707582]">PNG, JPG, or WebP up to 4 MB. Original aspect ratio is always preserved.</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">Owner UPI Payment QR Code</h3>
          <p className="text-xs text-[#a1a6b0]">
            Upload your personal PhonePe / GPay / Paytm QR image, or leave blank to auto-generate a scannable UPI QR from your UPI ID below.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-5 pt-2">
            {form.upiQrUrl ? (
              <div className="rounded-xl bg-white p-2 w-36 h-36 flex items-center justify-center shrink-0">
                <img
                  src={form.upiQrUrl}
                  alt="Owner UPI QR Code"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <QRCodeDisplay
                value={buildUpiUri(form.upiId, form.upiPayeeName)}
                size={120}
                label={form.upiId}
              />
            )}
            <div className="space-y-2.5 flex-1">
              <label className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#181a1f] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#22252c] cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-[#d4a03a]" />
                Upload UPI QR Image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e, 'upiQrUrl')}
                />
              </label>
              {form.upiQrUrl && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({...prev, upiQrUrl: ''}));
                      updateSettings({upiQrUrl: ''});
                    }}
                    className="text-xs text-[#a1a6b0] hover:text-white cursor-pointer"
                  >
                    Use auto-generated UPI QR instead
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Contact & Help Center Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-white/[0.08] bg-[#121316] p-6 space-y-5"
      >
        <h3 className="text-base font-semibold text-white">
          Contact, Payment &amp; Help Center Details
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Gym Name</label>
            <input
              value={form.gymName}
              onChange={(e) => setForm({...form, gymName: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Tagline</label>
            <input
              value={form.tagline}
              onChange={(e) => setForm({...form, tagline: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Owner UPI ID</label>
            <input
              value={form.upiId}
              onChange={(e) => setForm({...form, upiId: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">UPI Payee Name</label>
            <input
              value={form.upiPayeeName}
              onChange={(e) => setForm({...form, upiPayeeName: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Owner Mobile Number (Call Now)</label>
            <input
              value={form.ownerMobile}
              onChange={(e) => setForm({...form, ownerMobile: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">WhatsApp Support Number (with country code)</label>
            <input
              value={form.whatsappNumber}
              onChange={(e) => setForm({...form, whatsappNumber: e.target.value})}
              placeholder="918877699451"
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Gmail / Email Support</label>
            <input
              type="email"
              value={form.supportEmail}
              onChange={(e) => setForm({...form, supportEmail: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Expiry Reminder Days Before End</label>
            <input
              type="number"
              min={1}
              max={30}
              value={form.expiryReminderDays}
              onChange={(e) =>
                setForm({...form, expiryReminderDays: Number(e.target.value) || 7})
              }
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-[#d1d5db] mb-1">Complete Gym Address</label>
            <input
              value={form.gymAddress}
              onChange={(e) => setForm({...form, gymAddress: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Google Maps Directions URL</label>
            <input
              type="url"
              value={form.googleMapsUrl}
              onChange={(e) => setForm({...form, googleMapsUrl: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#d1d5db] mb-1">Opening &amp; Closing Hours</label>
            <input
              value={form.openingHours}
              onChange={(e) => setForm({...form, openingHours: e.target.value})}
              className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={resetDemoData}
            className="text-xs text-[#a1a6b0] hover:text-white underline cursor-pointer"
          >
            Reset demo preview data
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#dc2626] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Save Gym Settings
          </button>
        </div>
      </form>

      {/* Supabase Connection Status */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <Database className="h-5 w-5 text-[#d4a03a]" />
          <h3 className="text-base font-semibold text-white">Supabase Connection &amp; Free Deployment</h3>
        </div>
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            isSupabaseReady
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          {isSupabaseReady ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-medium">
              {isSupabaseReady
                ? 'Supabase environment variables detected.'
                : 'Currently running in local Demo Preview Mode (Supabase not configured yet).'}
            </p>
            <p className="text-[11px] opacity-90">
              To go live on Supabase Free + Cloudflare Pages Free: run{' '}
              <span className="font-mono-tabular">supabase/schema.sql</span> and{' '}
              <span className="font-mono-tabular">supabase/seed.sql</span> in your Supabase SQL Editor, then add{' '}
              <span className="font-mono-tabular">VITE_SUPABASE_URL</span> and{' '}
              <span className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</span> to your environment. Never put your{' '}
              <span className="font-mono-tabular">service_role</span> key in frontend code.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
