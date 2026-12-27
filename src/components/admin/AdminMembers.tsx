import React, {useMemo, useState} from 'react';
import {Search, Plus, Download, QrCode, Edit2, Trash2, X} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {QRCodeDisplay} from '../common/QRCodeDisplay';
import {exportToExcelCSV, formatDateShort} from '../../lib/utils';
import type {Member} from '../../types/gym';

export const AdminMembers: React.FC = () => {
  const {
    state,
    addMember,
    updateMember,
    deleteMember,
    getMemberEffectiveStatus,
    getMemberLatestMembership,
    getPlanById,
    getTrainerById,
    notify,
  } = useGym();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'expired'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [qrMember, setQrMember] = useState<Member | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    gender: 'male' as 'male' | 'female' | 'other',
    dateOfBirth: '',
    address: '',
    emergencyContact: '',
    fitnessGoal: 'Strength & Conditioning',
    assignedTrainerId: state.trainers[0]?.id || '',
    planId: state.plans[0]?.id || '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.members.filter((m) => {
      const status = getMemberEffectiveStatus(m.id);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [state.members, query, statusFilter, state.memberships]);

  const openAdd = () => {
    setEditingMember(null);
    setForm({
      fullName: '',
      email: '',
      phone: '',
      gender: 'male',
      dateOfBirth: '',
      address: '',
      emergencyContact: '',
      fitnessGoal: 'Strength & Conditioning',
      assignedTrainerId: state.trainers[0]?.id || '',
      planId: state.plans[0]?.id || '',
    });
    setShowForm(true);
  };

  const openEdit = (m: Member) => {
    setEditingMember(m);
    setForm({
      fullName: m.fullName,
      email: m.email,
      phone: m.phone,
      gender: m.gender,
      dateOfBirth: m.dateOfBirth,
      address: m.address,
      emergencyContact: m.emergencyContact,
      fitnessGoal: m.fitnessGoal,
      assignedTrainerId: m.assignedTrainerId || '',
      planId: '',
    });
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim()) return;
    if (editingMember) {
      updateMember(editingMember.id, {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        dateOfBirth: form.dateOfBirth,
        address: form.address.trim(),
        emergencyContact: form.emergencyContact.trim(),
        fitnessGoal: form.fitnessGoal.trim(),
        assignedTrainerId: form.assignedTrainerId || null,
      });
    } else {
      const created = addMember(
        {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          gender: form.gender,
          dateOfBirth: form.dateOfBirth,
          address: form.address.trim(),
          emergencyContact: form.emergencyContact.trim(),
          fitnessGoal: form.fitnessGoal.trim(),
          assignedTrainerId: form.assignedTrainerId || null,
        },
        form.planId || undefined
      );
      notify(`Added member ${created.memberCode} (pending payment approval)`, 'success');
    }
    setShowForm(false);
  };

  const handleExportCSV = () => {
    exportToExcelCSV(
      'rbss-members-report.csv',
      [
        'Member ID',
        'Full Name',
        'Email',
        'Phone',
        'Gender',
        'Trainer',
        'Plan',
        'Status',
        'Start Date',
        'Expiry Date',
        'Joined Date',
        'Fitness Goal',
      ],
      filtered.map((m) => {
        const ms = getMemberLatestMembership(m.id);
        const plan = ms ? getPlanById(ms.planId) : undefined;
        const trainer = getTrainerById(m.assignedTrainerId);
        return [
          m.memberCode,
          m.fullName,
          m.email,
          m.phone,
          m.gender,
          trainer?.fullName || 'Unassigned',
          plan?.name || 'None',
          getMemberEffectiveStatus(m.id).toUpperCase(),
          ms?.startDate || '',
          ms?.expiryDate || '',
          m.joinedDate,
          m.fitnessGoal,
        ];
      })
    );
    notify('Exported Excel-compatible members CSV', 'success');
  };

  const statusTextColor = (s: string) => {
    if (s === 'active') return 'text-emerald-400';
    if (s === 'pending') return 'text-amber-400';
    if (s === 'expired') return 'text-red-400';
    return 'text-[#707582]';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">Members</h2>
          <p className="text-sm text-[#a1a6b0]">
            Manage member profiles, assigned trainers, unique QR codes, and membership status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#181a1f] px-3.5 py-2.5 text-sm font-medium text-white hover:bg-[#22252c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#d4a03a]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-[#dc2626] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Member
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#707582] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, RBSS ID, email, or phone..."
            className="w-full rounded-lg border border-white/10 bg-[#121316] pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#121316] p-1 border border-white/[0.08] overflow-x-auto">
          {(['all', 'active', 'pending', 'expired'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#22252e] text-white'
                  : 'text-[#a1a6b0] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121316] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#a1a6b0]">
                <th className="py-3 px-4">Member ID</th>
                <th className="py-3 px-4">Name &amp; Contact</th>
                <th className="py-3 px-4">Trainer</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Expiry</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#707582]">
                    No members match your search criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const status = getMemberEffectiveStatus(m.id);
                  const ms = getMemberLatestMembership(m.id);
                  const plan = ms ? getPlanById(ms.planId) : undefined;
                  const trainer = getTrainerById(m.assignedTrainerId);
                  return (
                    <tr key={m.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4 font-mono-tabular text-xs text-[#d4a03a]">
                        {m.memberCode}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-white">{m.fullName}</p>
                        <p className="text-xs text-[#707582] font-mono-tabular">
                          {m.phone} · {m.email}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#d1d5db]">
                        {trainer?.fullName || 'Unassigned'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#d1d5db]">{plan?.name || '—'}</td>
                      <td className={`py-3 px-4 text-xs font-medium capitalize ${statusTextColor(status)}`}>
                        {status === 'none' ? 'No Plan' : status}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-[#a1a6b0]">
                        {formatDateShort(ms?.expiryDate)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setQrMember(m)}
                            className="rounded-lg p-2 text-[#d4a03a] hover:bg-white/5 cursor-pointer"
                            title="View QR Pass"
                            aria-label={`View QR pass for ${m.fullName}`}
                          >
                            <QrCode className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(m)}
                            className="rounded-lg p-2 text-[#a1a6b0] hover:bg-white/5 hover:text-white cursor-pointer"
                            title="Edit Member"
                            aria-label={`Edit ${m.fullName}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMember(m.id)}
                            className="rounded-lg p-2 text-[#a1a6b0] hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                            title="Delete Member"
                            aria-label={`Delete ${m.fullName}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Member Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#121316] p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-2xl font-bold text-white">
                {editingMember ? 'Edit Member Profile' : 'Register New Member'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1.5 text-[#a1a6b0] hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({...form, fullName: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1">Phone</label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({...form, phone: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1">Email</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({...form, email: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1">Assigned Trainer</label>
                  <select
                    value={form.assignedTrainerId}
                    onChange={(e) => setForm({...form, assignedTrainerId: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {state.trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {!editingMember && (
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1">
                    Initial Plan (starts Pending until payment is approved)
                  </label>
                  <select
                    value={form.planId}
                    onChange={(e) => setForm({...form, planId: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  >
                    {state.plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.durationDays} days — ₹{p.priceInr})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) =>
                      setForm({...form, gender: e.target.value as 'male' | 'female' | 'other'})
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1">Fitness Goal</label>
                  <input
                    type="text"
                    value={form.fitnessGoal}
                    onChange={(e) => setForm({...form, fitnessGoal: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#d1d5db] mb-1">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({...form, address: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div className="pt-3 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-[#d1d5db] hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#dc2626] px-5 py-2 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
                >
                  {editingMember ? 'Save Changes' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member QR Pass Modal */}
      {qrMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121316] p-6 text-center">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-bold text-white">Member QR Pass</h3>
              <button
                type="button"
                onClick={() => setQrMember(null)}
                className="rounded-lg p-1.5 text-[#a1a6b0] hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-base font-semibold text-white">{qrMember.fullName}</p>
            <p className="text-xs font-mono-tabular text-[#d4a03a] mb-4">{qrMember.memberCode}</p>
            <QRCodeDisplay
              value={qrMember.qrToken}
              size={200}
              label={qrMember.qrToken}
              downloadName={`${qrMember.memberCode}-qr.png`}
              showDownload
            />
          </div>
        </div>
      )}
    </div>
  );
};
