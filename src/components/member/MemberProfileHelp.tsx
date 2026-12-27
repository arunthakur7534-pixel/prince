import React, {useState} from 'react';
import {
  Phone,
  MessageCircle,
  Mail,
  MapPin,
  Clock,
  ExternalLink,
  Bell,
  HelpCircle,
  ChevronDown,
  Save,
  QrCode,
  ChevronRight,
} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {buildWhatsAppLink, formatDateShort, sanitizeHref} from '../../lib/utils';
import type {Member} from '../../types/gym';

interface MemberProfileHelpProps {
  member: Member;
  onOpenQrPass?: () => void;
}

const FAQS = [
  {
    q: 'When does my membership become active after UPI payment?',
    a: 'After you submit your UTR reference and payment screenshot, the Gym Owner verifies the transaction and approves it. Your start and expiry dates update immediately upon approval.',
  },
  {
    q: 'How do I check in at the gym entrance?',
    a: 'Open Profile → My QR Attendance Pass on your phone and show your unique RBSS QR code to the front-desk scanner. Duplicate check-ins on the same day are blocked automatically.',
  },
  {
    q: 'What if I entered the wrong UTR number?',
    a: 'Contact the Gym Owner directly using the Call Now or WhatsApp Support buttons above with your payment receipt so they can verify or let you re-submit.',
  },
];

export const MemberProfileHelp: React.FC<MemberProfileHelpProps> = ({member, onOpenQrPass}) => {
  const {
    state,
    updateMember,
    markNotificationRead,
    markAllNotificationsRead,
  } = useGym();

  const [phone, setPhone] = useState(member.phone);
  const [emergencyContact, setEmergencyContact] = useState(member.emergencyContact);
  const [fitnessGoal, setFitnessGoal] = useState(member.fitnessGoal);
  const [address, setAddress] = useState(member.address);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const notifications = state.notifications.filter(
    (n) => n.recipientMemberId === member.id || n.recipientMemberId === 'all_members'
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateMember(member.id, {
      phone: phone.trim(),
      emergencyContact: emergencyContact.trim(),
      fitnessGoal: fitnessGoal.trim(),
      address: address.trim(),
    });
  };

  const telHref = sanitizeHref(`tel:${state.settings.ownerMobile.replace(/\s+/g, '')}`);
  const mailHref = sanitizeHref(
    `mailto:${state.settings.supportEmail}?subject=${encodeURIComponent(
      `RBSS Support — ${member.memberCode}`
    )}`
  );
  const waHref = sanitizeHref(
    buildWhatsAppLink(
      state.settings.whatsappNumber,
      `Hello ${state.settings.gymName}, I need help with my membership (${member.memberCode} - ${member.fullName}).`
    )
  );
  const mapsHref = sanitizeHref(state.settings.googleMapsUrl);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-white tracking-tight">
          Profile &amp; Help Center
        </h2>
        <p className="text-sm text-[#a1a6b0]">
          Manage your personal details, view notifications, or reach the Gym Owner directly.
        </p>
      </div>

      {/* Compact QR Attendance Pass Access */}
      {onOpenQrPass && (
        <button
          type="button"
          onClick={onOpenQrPass}
          className="w-full rounded-2xl border border-white/[0.08] bg-[#121316] hover:border-[#d4a03a]/40 p-4 sm:p-5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-[#dc2626]/15 border border-[#dc2626]/30 flex items-center justify-center shrink-0">
              <QrCode className="h-5 w-5 text-[#dc2626]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">My QR Attendance Pass &amp; History</p>
              <p className="text-xs text-[#a1a6b0] truncate">
                Show your unique QR code ({member.memberCode}) at the front desk to check in
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-[#a1a6b0] shrink-0" />
        </button>
      )}

      {/* Dedicated Gym Owner Contact & Help Center */}
      <section className="rounded-2xl border border-[#d4a03a]/30 bg-[#14130f] p-6 space-y-5">
        <div>
          <h3 className="font-display text-2xl font-bold text-white">
            Gym Owner Contact &amp; Help Center
          </h3>
          <p className="text-xs text-[#a1a6b0]">
            Need membership help, payment confirmation, or directions to {state.settings.gymName}?
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <a
            href={telHref}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#dc2626] px-4 py-3 text-sm font-semibold text-white hover:bg-[#b91c1c] transition-colors"
          >
            <Phone className="h-4 w-4" />
            Call Now
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Support
          </a>
          <a
            href={mailHref}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#181a1f] px-4 py-3 text-sm font-semibold text-white hover:bg-[#22252c] transition-colors"
          >
            <Mail className="h-4 w-4 text-[#d4a03a]" />
            Email Support
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/[0.08] text-sm">
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 text-[#d4a03a] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#707582]">Owner Mobile Number</p>
                <p className="font-mono-tabular text-white">{state.settings.ownerMobile}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-[#d4a03a] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#707582]">Support Email</p>
                <p className="text-white break-all">{state.settings.supportEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-[#d4a03a] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#707582]">Opening &amp; Closing Hours</p>
                <p className="text-white text-xs leading-relaxed">{state.settings.openingHours}</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[#d4a03a] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#707582]">Complete Gym Address</p>
                <p className="text-white text-xs leading-relaxed">{state.settings.gymAddress}</p>
              </div>
            </div>
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-[#d4a03a]/40 bg-[#1d1910] px-4 py-2 text-xs font-medium text-[#d4a03a] hover:bg-[#2a2417] transition-colors"
            >
              Open Google Maps Directions
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Need Help FAQ */}
        <div className="pt-3 border-t border-white/[0.08]">
          <div className="flex items-center gap-2 mb-3">
            <HelpCircle className="h-4 w-4 text-[#d4a03a]" />
            <h4 className="text-sm font-semibold text-white">Need Help?</h4>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left text-xs font-medium text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#a1a6b0] shrink-0 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <p className="mt-2 text-xs text-[#a1a6b0] leading-relaxed">{item.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Personal Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-white">Personal Profile</h3>
            <p className="text-xs font-mono-tabular text-[#d4a03a]">
              Unique Member ID: {member.memberCode}
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Full Name</label>
              <input
                disabled
                value={member.fullName}
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c]/60 px-3 py-2 text-sm text-[#a1a6b0]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Mobile Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Emergency Contact</label>
                <input
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Fitness Goal</label>
              <input
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Address</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#dc2626] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save Profile
          </button>
        </form>

        {/* Notifications */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#d4a03a]" />
              <h3 className="text-base font-semibold text-white">Notifications</h3>
            </div>
            {notifications.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead(member.id)}
                className="text-xs text-[#d4a03a] hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-[#707582]">You are all caught up.</p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className="w-full py-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm font-medium ${
                        n.isRead ? 'text-[#a1a6b0]' : 'text-white'
                      }`}
                    >
                      {n.title}
                    </p>
                    {!n.isRead && (
                      <span className="text-[11px] font-medium text-[#d4a03a] shrink-0">New</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#9ca3af] leading-relaxed">{n.message}</p>
                  <p className="mt-1 text-[11px] text-[#707582] font-mono-tabular">
                    {formatDateShort(n.createdAt)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
