import React, {useState} from 'react';
import {Plus, Edit2, Trash2, X, Check} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {formatINR} from '../../lib/utils';
import type {MembershipPlan, Trainer} from '../../types/gym';

export const AdminTrainers: React.FC = () => {
  const {state, addTrainer, updateTrainer, deleteTrainer} = useGym();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Trainer | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    specialization: 'Strength & Conditioning',
    experienceYears: 3,
    shift: 'Morning (5:30 AM – 12:00 PM)',
    bio: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      phone: '',
      specialization: 'Strength & Conditioning',
      experienceYears: 3,
      shift: 'Morning (5:30 AM – 12:00 PM)',
      bio: '',
    });
    setShowModal(true);
  };

  const openEdit = (t: Trainer) => {
    setEditing(t);
    setForm({
      fullName: t.fullName,
      email: t.email,
      phone: t.phone,
      specialization: t.specialization,
      experienceYears: t.experienceYears,
      shift: t.shift,
      bio: t.bio,
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) return;
    if (editing) {
      updateTrainer(editing.id, {...form, experienceYears: Number(form.experienceYears) || 1});
    } else {
      addTrainer({
        ...form,
        experienceYears: Number(form.experienceYears) || 1,
        isActive: true,
      });
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">Trainers</h2>
          <p className="text-sm text-[#a1a6b0]">
            Manage coaching staff, shift schedules, and assigned member rosters.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-[#dc2626] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Trainer
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.trainers.map((t) => {
          const assignedCount = state.members.filter((m) => m.assignedTrainerId === t.id).length;
          return (
            <div
              key={t.id}
              className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono-tabular text-[#d4a03a]">{t.trainerCode}</p>
                    <h3 className="mt-0.5 text-lg font-semibold text-white">{t.fullName}</h3>
                    <p className="text-xs text-[#a1a6b0]">
                      {t.specialization} · {t.experienceYears} yrs exp
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="rounded-lg p-2 text-[#a1a6b0] hover:bg-white/5 hover:text-white cursor-pointer"
                      aria-label={`Edit ${t.fullName}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTrainer(t.id)}
                      className="rounded-lg p-2 text-[#a1a6b0] hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                      aria-label={`Remove ${t.fullName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#9ca3af] leading-relaxed">{t.bio}</p>
              </div>
              <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-[#a1a6b0]">
                <span>{t.shift}</span>
                <span className="font-mono-tabular text-white">{assignedCount} assigned members</span>
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121316] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl font-bold text-white">
                {editing ? 'Edit Trainer' : 'Add Trainer'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-[#a1a6b0] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Full Name</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({...form, fullName: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#d1d5db] mb-1">Email</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({...form, email: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#d1d5db] mb-1">Phone</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({...form, phone: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#d1d5db] mb-1">Specialization</label>
                  <input
                    value={form.specialization}
                    onChange={(e) => setForm({...form, specialization: e.target.value})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#d1d5db] mb-1">Years Exp.</label>
                  <input
                    type="number"
                    min={0}
                    value={form.experienceYears}
                    onChange={(e) => setForm({...form, experienceYears: Number(e.target.value)})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Shift Schedule</label>
                <input
                  value={form.shift}
                  onChange={(e) => setForm({...form, shift: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm({...form, bio: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#d1d5db] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#dc2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
                >
                  Save Trainer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminPlans: React.FC = () => {
  const {state, savePlan} = useGym();
  const [editing, setEditing] = useState<MembershipPlan | null>(null);
  const [featuresText, setFeaturesText] = useState('');

  const openEdit = (plan: MembershipPlan) => {
    setEditing({...plan});
    setFeaturesText(plan.features.join('\n'));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    savePlan({
      ...editing,
      priceInr: Number(editing.priceInr) || 0,
      durationDays: Number(editing.durationDays) || 30,
      features: featuresText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-3xl font-bold text-white tracking-tight">
          Membership Plans
        </h2>
        <p className="text-sm text-[#a1a6b0]">
          Configure Monthly, 3 Months, 6 Months, and Yearly Premium pricing and benefits. Memberships become active only after Admin payment approval.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {state.plans.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 ${
              plan.isPopular
                ? 'border-[#d4a03a]/50 bg-[#17140d]'
                : 'border-white/[0.08] bg-[#121316]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">{plan.name}</h3>
                  <p className="text-xs text-[#a1a6b0] font-mono-tabular">
                    {plan.durationDays} days
                  </p>
                </div>
                {plan.isPopular && (
                  <span className="text-[11px] font-semibold text-[#d4a03a]">Popular</span>
                )}
              </div>
              <p className="mt-4 font-mono-tabular text-3xl font-bold text-white">
                {formatINR(plan.priceInr)}
              </p>
              <p className="mt-2 text-xs text-[#a1a6b0] leading-relaxed">{plan.description}</p>
              <ul className="mt-4 space-y-2 text-xs text-[#d1d5db]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 text-[#d4a03a] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => openEdit(plan)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#181a1f] py-2.5 text-xs font-medium text-white hover:bg-[#22252c] cursor-pointer"
            >
              <Edit2 className="h-3.5 w-3.5" />
              Edit Plan
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121316] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl font-bold text-white">Edit {editing.name}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-[#a1a6b0] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Plan Name</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({...editing, name: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#d1d5db] mb-1">Price (INR)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editing.priceInr}
                    onChange={(e) => setEditing({...editing, priceInr: Number(e.target.value)})}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#d1d5db] mb-1">Duration (Days)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editing.durationDays}
                    onChange={(e) =>
                      setEditing({...editing, durationDays: Number(e.target.value)})
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Description</label>
                <input
                  value={editing.description}
                  onChange={(e) => setEditing({...editing, description: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">
                  Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-xs text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#d1d5db] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#dc2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
                >
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
