import React, {useMemo, useState} from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  BookOpen,
  Lightbulb,
  QrCode,
  LogOut,
  Menu,
  X,
  Trash2,
} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {GymLogo} from '../common/GymLogo';
import {PWAInstallButton} from '../common/PWAInstallButton';
import {QRScanner} from '../common/QRScanner';
import {ExerciseRoutineManager} from '../common/ExerciseRoutineManager';
import {formatDateShort, formatTimeShort, todayISO} from '../../lib/utils';
import type {Member} from '../../types/gym';

const NAV = [
  {id: 'overview', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'members', label: 'Assigned Members', icon: Users},
  {id: 'workouts', label: 'Workout Plans', icon: ClipboardList},
  {id: 'exercises', label: 'Exercise Library', icon: BookOpen},
  {id: 'tips', label: 'Fitness Tips', icon: Lightbulb},
  {id: 'attendance', label: 'Attendance & QR', icon: QrCode},
];

export const TrainerDashboard: React.FC = () => {
  const {
    state,
    session,
    logout,
    getMemberEffectiveStatus,
    getMemberLatestMembership,
    getPlanById,
    saveWorkoutPlan,
    addFitnessTip,
    deleteFitnessTip,
  } = useGym();

  const [activeTab, setActiveTab] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  const trainerId = session?.trainerId || state.trainers[0]?.id || 'tr-1';
  const assignedMembers = useMemo(
    () => state.members.filter((m) => m.assignedTrainerId === trainerId),
    [state.members, trainerId]
  );
  const assignedIds = useMemo(() => new Set(assignedMembers.map((m) => m.id)), [assignedMembers]);
  const assignedAttendanceToday = state.attendance.filter(
    (a) => a.attendanceDate === todayISO() && assignedIds.has(a.memberId)
  );
  const myWorkoutPlans = state.workoutPlans.filter((w) => w.trainerId === trainerId);

  // Workout builder state
  const [wpForm, setWpForm] = useState({
    memberId: assignedMembers[0]?.id || '',
    title: '',
    goal: 'Muscle Gain & Strength',
    level: 'Intermediate',
    durationWeeks: 6,
    dayFocus: 'Upper Body Strength',
    exerciseLines: 'Flat Barbell Bench Press | 4 | 6-8 | 120s\nWide-Grip Lat Pulldown | 4 | 10-12 | 75s\nSeated Dumbbell Shoulder Press | 3 | 8-10 | 90s',
  });

  // Fitness tip form
  const [tipForm, setTipForm] = useState({
    title: '',
    category: 'Strength',
    content: '',
  });

  const handleCreateWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wpForm.title.trim() || !wpForm.memberId) return;
    const exercises = wpForm.exerciseLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((s) => s.trim());
        return {
          exerciseName: parts[0] || line,
          sets: parts[1] || '3',
          reps: parts[2] || '10-12',
          rest: parts[3] || '60s',
        };
      });
    saveWorkoutPlan({
      memberId: wpForm.memberId,
      trainerId,
      title: wpForm.title.trim(),
      goal: wpForm.goal.trim(),
      level: wpForm.level,
      durationWeeks: Number(wpForm.durationWeeks) || 6,
      isActive: true,
      days: [
        {
          dayLabel: 'Day 1',
          focus: wpForm.dayFocus.trim() || 'Main Session',
          exercises,
        },
      ],
    });
    setWpForm((prev) => ({...prev, title: ''}));
  };

  const handleAddTip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tipForm.title.trim() || !tipForm.content.trim()) return;
    addFitnessTip({
      trainerId,
      title: tipForm.title.trim(),
      category: tipForm.category,
      content: tipForm.content.trim(),
    });
    setTipForm({title: '', category: 'Strength', content: ''});
  };

  const activeLabel = NAV.find((i) => i.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#f4f4f6] flex">
      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[248px] shrink-0 bg-[#101114] border-r border-white/[0.08] flex flex-col justify-between transition-transform duration-200 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
            <div className="flex items-center gap-3 min-w-0">
              <GymLogo src={state.settings.logoUrl} size="sm" />
              <span className="font-display text-lg font-bold tracking-wide text-white truncate">
                {state.settings.gymName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="lg:hidden p-1.5 text-[#a1a6b0] hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="p-3 space-y-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#d4a03a] text-[#0a0a0c]'
                      : 'text-[#a1a6b0] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="text-xs">
            <p className="font-medium text-white truncate">{session?.name}</p>
            <p className="text-[#707582] truncate">
              Trainer · {session?.mode === 'supabase' ? 'Supabase' : 'Demo Preview'}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#181a1f] py-2 text-xs font-medium text-[#d1d5db] hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b border-white/[0.08] bg-[#0a0a0c]/95 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#a1a6b0] hover:text-white cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-[#a1a6b0] truncate">
              Trainer <span className="mx-1.5 text-[#707582]">/</span>
              <span className="text-white">{activeLabel}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {session?.mode === 'demo' && (
              <span className="hidden sm:inline text-xs font-medium text-[#d4a03a]">
                Demo Preview Mode
              </span>
            )}
            <PWAInstallButton compact />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold text-white">Trainer Dashboard</h2>
                <p className="text-sm text-[#a1a6b0]">
                  Oversee your assigned members, build workout plans, and track daily attendance.
                </p>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Assigned Members</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-white">
                    {assignedMembers.length}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Checked In Today</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-emerald-400">
                    {assignedAttendanceToday.length}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Active Workout Plans</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#d4a03a]">
                    {myWorkoutPlans.length}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Exercise Library</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-white">
                    {state.exercises.length}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5">
                <h3 className="text-base font-semibold text-white mb-4">Your Assigned Roster</h3>
                <div className="divide-y divide-white/[0.06]">
                  {assignedMembers.map((m) => {
                    const status = getMemberEffectiveStatus(m.id);
                    const ms = getMemberLatestMembership(m.id);
                    return (
                      <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{m.fullName}</p>
                          <p className="text-xs text-[#a1a6b0] truncate">
                            <span className="font-mono-tabular text-[#d4a03a]">{m.memberCode}</span> ·{' '}
                            {m.fitnessGoal}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <span
                            className={`text-xs font-medium capitalize ${
                              status === 'active'
                                ? 'text-emerald-400'
                                : status === 'pending'
                                ? 'text-amber-400'
                                : 'text-red-400'
                            }`}
                          >
                            {status}
                            {ms?.expiryDate ? ` · ${formatDateShort(ms.expiryDate)}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedMember(m)}
                            className="text-xs text-[#d4a03a] hover:underline cursor-pointer"
                          >
                            View profile
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'members' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-3xl font-bold text-white">Assigned Members</h2>
                <p className="text-sm text-[#a1a6b0]">
                  Only members assigned to your trainer profile are displayed here (enforced by Supabase RLS in live mode).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedMembers.map((m) => {
                  const status = getMemberEffectiveStatus(m.id);
                  const ms = getMemberLatestMembership(m.id);
                  const plan = ms ? getPlanById(ms.planId) : undefined;
                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-mono-tabular text-[#d4a03a]">{m.memberCode}</p>
                          <h3 className="text-lg font-semibold text-white">{m.fullName}</h3>
                          <p className="text-xs text-[#a1a6b0]">{m.fitnessGoal}</p>
                        </div>
                        <span
                          className={`text-xs font-medium capitalize ${
                            status === 'active'
                              ? 'text-emerald-400'
                              : status === 'pending'
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                      <div className="text-xs text-[#a1a6b0] space-y-1 pt-2 border-t border-white/[0.06]">
                        <p>Phone: <span className="font-mono-tabular text-white">{m.phone}</span></p>
                        <p>Plan: <span className="text-white">{plan?.name || 'None'}</span></p>
                        <p>Expiry: <span className="font-mono-tabular text-white">{formatDateShort(ms?.expiryDate)}</span></p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMember(m)}
                        className="rounded-lg border border-white/15 bg-[#181a1f] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#22252c] cursor-pointer"
                      >
                        Open Member Profile
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'workouts' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold text-white">Workout Plans</h2>
                <p className="text-sm text-[#a1a6b0]">
                  Create and assign structured training programs directly to your members.
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleCreateWorkout}
                  className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3.5"
                >
                  <h3 className="text-base font-semibold text-white">Create Workout Plan</h3>
                  <div>
                    <label className="block text-xs text-[#d1d5db] mb-1">Assign to Member</label>
                    <select
                      required
                      value={wpForm.memberId}
                      onChange={(e) => setWpForm({...wpForm, memberId: e.target.value})}
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#d4a03a] focus:outline-none"
                    >
                      {assignedMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.memberCode})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#d1d5db] mb-1">Plan Title</label>
                    <input
                      required
                      value={wpForm.title}
                      onChange={(e) => setWpForm({...wpForm, title: e.target.value})}
                      placeholder="e.g. Strength Foundation — 4 Day Split"
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#d4a03a] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#d1d5db] mb-1">Goal</label>
                      <input
                        value={wpForm.goal}
                        onChange={(e) => setWpForm({...wpForm, goal: e.target.value})}
                        className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#d4a03a] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#d1d5db] mb-1">Duration (Weeks)</label>
                      <input
                        type="number"
                        min={1}
                        value={wpForm.durationWeeks}
                        onChange={(e) =>
                          setWpForm({...wpForm, durationWeeks: Number(e.target.value)})
                        }
                        className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm font-mono-tabular text-white focus:border-[#d4a03a] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#d1d5db] mb-1">Day 1 Focus</label>
                    <input
                      value={wpForm.dayFocus}
                      onChange={(e) => setWpForm({...wpForm, dayFocus: e.target.value})}
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#d4a03a] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#d1d5db] mb-1">
                      Exercises (Name | Sets | Reps | Rest — one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={wpForm.exerciseLines}
                      onChange={(e) => setWpForm({...wpForm, exerciseLines: e.target.value})}
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-xs font-mono-tabular text-white focus:border-[#d4a03a] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#dc2626] py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
                  >
                    Save &amp; Assign Plan
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-4">
                  {state.workoutPlans.map((wp) => {
                    const mem = state.members.find((m) => m.id === wp.memberId);
                    return (
                      <div
                        key={wp.id}
                        className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold text-white">{wp.title}</h3>
                            <p className="text-xs text-[#a1a6b0]">
                              {mem?.fullName || 'Member'} · {wp.goal} · {wp.durationWeeks} weeks
                            </p>
                          </div>
                          <span className="text-xs font-mono-tabular text-[#707582]">
                            {formatDateShort(wp.updatedAt)}
                          </span>
                        </div>
                        <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                          {wp.days.map((day) => (
                            <div key={day.dayLabel}>
                              <p className="text-xs font-semibold text-[#d4a03a]">
                                {day.dayLabel} — {day.focus}
                              </p>
                              <ul className="mt-1.5 space-y-1 text-xs text-[#d1d5db]">
                                {day.exercises.map((ex, i) => (
                                  <li key={i} className="flex justify-between gap-2">
                                    <span>{ex.exerciseName}</span>
                                    <span className="font-mono-tabular text-[#a1a6b0] shrink-0">
                                      {ex.sets} × {ex.reps} · {ex.rest}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'exercises' && (
            <ExerciseRoutineManager mode="trainer" trainerId={trainerId} />
          )}

          {activeTab === 'tips' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold text-white">Fitness Tips</h2>
                <p className="text-sm text-[#a1a6b0]">
                  Publish daily strength, nutrition, and recovery tips visible inside every Member Dashboard.
                </p>
              </div>
              <form
                onSubmit={handleAddTip}
                className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Tip headline"
                    value={tipForm.title}
                    onChange={(e) => setTipForm({...tipForm, title: e.target.value})}
                    className="sm:col-span-2 rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#d4a03a] focus:outline-none"
                  />
                  <select
                    value={tipForm.category}
                    onChange={(e) => setTipForm({...tipForm, category: e.target.value})}
                    className="rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2.5 text-sm text-white"
                  >
                    <option>Strength</option>
                    <option>Hypertrophy</option>
                    <option>Nutrition</option>
                    <option>Recovery</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Write concise, practical coaching advice..."
                  value={tipForm.content}
                  onChange={(e) => setTipForm({...tipForm, content: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#d4a03a] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#dc2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
                >
                  Publish Tip
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.fitnessTips.map((tip) => (
                  <div
                    key={tip.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-white">{tip.title}</h3>
                        <button
                          type="button"
                          onClick={() => deleteFitnessTip(tip.id)}
                          className="p-1 text-[#707582] hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#d4a03a] mt-0.5">
                        {tip.category} · {formatDateShort(tip.createdAt)}
                      </p>
                      <p className="mt-2.5 text-sm text-[#d1d5db] leading-relaxed">{tip.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <QRScanner recordedBy={session?.name || 'Trainer'} />
              <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5">
                <h3 className="text-base font-semibold text-white mb-4">
                  Assigned Members Attendance History
                </h3>
                <div className="divide-y divide-white/[0.06] text-xs">
                  {state.attendance
                    .filter((a) => assignedIds.has(a.memberId))
                    .map((a) => {
                      const mem = assignedMembers.find((m) => m.id === a.memberId);
                      return (
                        <div key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                          <span className="text-white font-medium">
                            {mem?.fullName}{' '}
                            <span className="font-mono-tabular text-[#707582]">{mem?.memberCode}</span>
                          </span>
                          <span className="font-mono-tabular text-[#a1a6b0]">
                            {formatDateShort(a.attendanceDate)} · {formatTimeShort(a.checkInTime)} ·{' '}
                            {a.checkInMethod.toUpperCase()}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Member Profile Modal */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121316] p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-mono-tabular text-[#d4a03a]">
                  {selectedMember.memberCode}
                </p>
                <h3 className="font-display text-2xl font-bold text-white">
                  {selectedMember.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="p-1.5 text-[#a1a6b0] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-[#d1d5db]">
              <p>Goal: <span className="text-white">{selectedMember.fitnessGoal}</span></p>
              <p>Phone: <span className="font-mono-tabular text-white">{selectedMember.phone}</span></p>
              <p>Email: <span className="text-white">{selectedMember.email}</span></p>
              <p>Joined: <span className="font-mono-tabular text-white">{formatDateShort(selectedMember.joinedDate)}</span></p>
              <p>
                Total Visits:{' '}
                <span className="font-mono-tabular text-white">
                  {state.attendance.filter((a) => a.memberId === selectedMember.id).length}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
