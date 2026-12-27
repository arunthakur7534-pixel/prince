import React, {useState} from 'react';
import {
  Home,
  CalendarDays,
  Dumbbell,
  CreditCard,
  User,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Calendar,
  ArrowLeft,
  ChevronRight,
  Clock,
  ListChecks,
} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {GymLogo} from '../common/GymLogo';
import {PWAInstallButton} from '../common/PWAInstallButton';
import {QRCodeDisplay} from '../common/QRCodeDisplay';
import {MemberPayments} from './MemberPayments';
import {MemberProfileHelp} from './MemberProfileHelp';
import {
  DEFAULT_WEEKLY_FOCUS,
  MyExercisesSection,
  estimateWorkoutDurationMinutes,
  getExerciseProgressKey,
  getTodayDayOfWeek,
} from './MyExercisesSection';
import {daysUntil, formatDateShort, formatTimeShort} from '../../lib/utils';

type MemberTab = 'home' | 'exercises' | 'plans' | 'payments' | 'profile' | 'qr';

const TABS: {id: MemberTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'home', label: 'Home', icon: Home},
  {id: 'exercises', label: 'My Exercises', icon: CalendarDays},
  {id: 'plans', label: 'Plans', icon: Dumbbell},
  {id: 'payments', label: 'Payments', icon: CreditCard},
  {id: 'profile', label: 'Profile', icon: User},
];

export const MemberDashboard: React.FC = () => {
  const {
    state,
    session,
    logout,
    getMemberLatestMembership,
    getMemberEffectiveStatus,
    getPlanById,
    getTrainerById,
    isExerciseCompletedForMember,
    toggleMemberExerciseComplete,
  } = useGym();

  const [tab, setTab] = useState<MemberTab>('home');

  const member =
    state.members.find((m) => m.id === session?.memberId) ||
    state.members[0];

  if (!member) return null;

  const latestMs = getMemberLatestMembership(member.id);
  const status = getMemberEffectiveStatus(member.id);
  const currentPlan = latestMs ? getPlanById(latestMs.planId) : undefined;
  const trainer = getTrainerById(member.assignedTrainerId);
  const daysLeft = latestMs?.expiryDate ? daysUntil(latestMs.expiryDate) : -1;
  const showExpiryWarning =
    status === 'active' && daysLeft >= 0 && daysLeft <= state.settings.expiryReminderDays;

  const myAttendance = state.attendance
    .filter((a) => a.memberId === member.id)
    .sort((a, b) => b.checkInTime.localeCompare(a.checkInTime));
  const myWorkout = state.workoutPlans.find((w) => w.memberId === member.id && w.isActive);
  const myDiet = state.dietPlans.find((d) => d.memberId === member.id && d.isActive);
  const unreadNotifs = state.notifications.filter(
    (n) => (n.recipientMemberId === member.id || n.recipientMemberId === 'all_members') && !n.isRead
  ).length;

  const todayDay = getTodayDayOfWeek();
  const todayPlanDay = myWorkout?.days.find(
    (d) => (d.dayOfWeek && d.dayOfWeek === todayDay) || d.dayLabel === todayDay
  );
  const todayWorkoutName = todayPlanDay?.focus || DEFAULT_WEEKLY_FOCUS[todayDay];
  const todayExercises = todayPlanDay?.exercises || [];
  const todayDurationMin = estimateWorkoutDurationMinutes(todayExercises);
  const todayDoneCount = todayExercises.filter((ex, idx) =>
    isExerciseCompletedForMember(member.memberCode, todayDay, getExerciseProgressKey(ex, idx))
  ).length;

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#f4f4f6] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:sticky top-0 h-screen w-[240px] shrink-0 bg-[#101114] border-r border-white/[0.08] flex-col justify-between">
        <div>
          <div className="h-16 px-5 flex items-center gap-3 border-b border-white/[0.08]">
            <GymLogo src={state.settings.logoUrl} size="sm" />
            <span className="font-display text-lg font-bold tracking-wide text-white truncate">
              {state.settings.gymName}
            </span>
          </div>
          <nav className="p-3 space-y-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id || (t.id === 'profile' && tab === 'qr');
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`w-full flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#dc2626] text-white'
                      : 'text-[#a1a6b0] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    {t.id === 'profile' ? 'Profile & Help' : t.label}
                  </span>
                  {t.id === 'profile' && unreadNotifs > 0 && (
                    <span className="font-mono-tabular text-xs text-[#d4a03a]">
                      {unreadNotifs}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="text-xs">
            <p className="font-medium text-white truncate">{member.fullName}</p>
            <p className="font-mono-tabular text-[#d4a03a] truncate">{member.memberCode}</p>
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

      {/* Main Container */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top App Bar (52px–56px to respect 15% mobile sticky cap with bottom nav) */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 px-4 sm:px-6 lg:px-8 border-b border-white/[0.08] bg-[#0a0a0c]/95 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 lg:hidden">
            <GymLogo src={state.settings.logoUrl} size="xs" />
            <span className="font-display text-lg font-bold text-white truncate">
              {state.settings.gymName}
            </span>
          </div>
          <div className="hidden lg:block text-sm text-[#a1a6b0]">
            Member Portal <span className="mx-1.5 text-[#707582]">/</span>
            <span className="text-white font-medium capitalize">
              {tab === 'exercises'
                ? 'My Exercises'
                : tab === 'qr'
                ? 'QR Pass & Attendance'
                : tab === 'profile'
                ? 'Profile & Help Center'
                : tab}
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={logout}
              className="lg:hidden rounded-lg p-2 text-[#a1a6b0] hover:text-white cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Content with bottom safe padding for mobile bottom nav */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {tab === 'home' && (
            <div className="space-y-6">
              {showExpiryWarning && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                    Your membership expires in {daysLeft} {daysLeft === 1 ? 'day' : 'days'} ({formatDateShort(latestMs?.expiryDate)}). Renew early to avoid interruption.
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('payments')}
                    className="font-semibold text-amber-300 underline whitespace-nowrap self-start sm:self-auto cursor-pointer"
                  >
                    Renew now
                  </button>
                </div>
              )}

              <div>
                <p className="text-xs font-mono-tabular text-[#d4a03a]">
                  {member.memberCode} · {session?.mode === 'supabase' ? 'Live' : 'Demo Preview'}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                  Welcome, {member.fullName}
                </h1>
              </div>

              {/* My Exercises Card (Replaces QR Pass section on Home Page) */}
              <section
                aria-labelledby="home-my-exercises-title"
                className="rounded-2xl border border-[#d4a03a]/30 bg-[#141210] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="space-y-2 min-w-0">
                  <p className="text-xs font-medium text-[#d4a03a]">
                    My Exercises · {todayDay}
                  </p>
                  <h2
                    id="home-my-exercises-title"
                    className="font-display text-3xl font-bold text-white tracking-tight leading-none"
                  >
                    {todayWorkoutName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#d1d5db] pt-1">
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                      <ListChecks className="h-3.5 w-3.5 text-[#d4a03a]" />
                      {todayExercises.length === 0
                        ? 'Recovery day'
                        : `${todayExercises.length} ${todayExercises.length === 1 ? 'exercise' : 'exercises'}`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                      <Clock className="h-3.5 w-3.5 text-[#dc2626]" />
                      {todayExercises.length === 0 ? 'Rest & mobility' : `~${todayDurationMin} min`}
                    </span>
                    {todayExercises.length > 0 && (
                      <span className="font-mono-tabular text-[#a1a6b0]">
                        {todayDoneCount} / {todayExercises.length} completed
                      </span>
                    )}
                  </div>
                  {todayExercises.length > 0 && (
                    <div className="h-1.5 w-full max-w-sm rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          todayDoneCount === todayExercises.length ? 'bg-emerald-500' : 'bg-[#d4a03a]'
                        }`}
                        style={{
                          width: `${Math.round((todayDoneCount / todayExercises.length) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setTab('exercises')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#dc2626] px-5 py-3 text-sm font-semibold text-white hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  View Workout Routine
                  <ChevronRight className="h-4 w-4" />
                </button>
              </section>

              {/* Membership & Metrics Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Status</p>
                  <p
                    className={`mt-2 font-display text-2xl font-bold capitalize ${
                      status === 'active'
                        ? 'text-emerald-400'
                        : status === 'pending'
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  >
                    {status === 'none' ? 'Inactive' : status}
                  </p>
                  <p className="mt-1 text-[11px] text-[#707582]">
                    {currentPlan?.name || 'No plan'}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Days Remaining</p>
                  <p className="mt-2 font-mono-tabular text-2xl font-bold text-white">
                    {status === 'active' ? Math.max(0, daysLeft) : 0}
                  </p>
                  <p className="mt-1 text-[11px] text-[#707582] font-mono-tabular">
                    {formatDateShort(latestMs?.expiryDate)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Total Visits</p>
                  <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#d4a03a]">
                    {myAttendance.length}
                  </p>
                  <p className="mt-1 text-[11px] text-[#707582]">QR check-ins logged</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-4">
                  <p className="text-xs text-[#a1a6b0]">Assigned Coach</p>
                  <p className="mt-2 text-base font-semibold text-white truncate">
                    {trainer?.fullName || 'Not assigned'}
                  </p>
                  <p className="mt-1 text-[11px] text-[#707582] truncate">
                    {trainer?.specialization || 'Front desk support'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Workout Snapshot */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white">Current Workout Plan</h3>
                    <button
                      type="button"
                      onClick={() => setTab('plans')}
                      className="text-xs text-[#d4a03a] hover:underline cursor-pointer"
                    >
                      Open full plan
                    </button>
                  </div>
                  {myWorkout ? (
                    <div>
                      <p className="text-sm font-medium text-white">{myWorkout.title}</p>
                      <p className="text-xs text-[#a1a6b0] mt-0.5">
                        {myWorkout.goal} · {myWorkout.level} · {myWorkout.durationWeeks} weeks
                      </p>
                      <div className="mt-3 pt-3 border-t border-white/[0.06] text-xs text-[#d1d5db] space-y-1">
                        {myWorkout.days[0]?.exercises.slice(0, 3).map((ex, idx) => (
                          <p key={idx} className="flex justify-between">
                            <span>{ex.exerciseName}</span>
                            <span className="font-mono-tabular text-[#a1a6b0]">
                              {ex.sets} × {ex.reps}
                            </span>
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#707582]">
                      Your trainer has not assigned a custom workout plan yet.
                    </p>
                  )}
                </div>

                {/* Latest Fitness Tip */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3">
                  <h3 className="text-base font-semibold text-white">Latest Coach Tips</h3>
                  <div className="space-y-3">
                    {state.fitnessTips.slice(0, 2).map((tip) => (
                      <div key={tip.id} className="pt-2 first:pt-0 first:border-t-0 border-t border-white/[0.06]">
                        <p className="text-sm font-medium text-white">{tip.title}</p>
                        <p className="text-[11px] text-[#d4a03a] mt-0.5">{tip.category}</p>
                        <p className="text-xs text-[#a1a6b0] mt-1 leading-relaxed">{tip.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'exercises' && <MyExercisesSection member={member} />}

          {tab === 'qr' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setTab('profile')}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#d4a03a] hover:text-[#e5b85a] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Profile &amp; Help
              </button>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#121316] p-6 text-center space-y-4">
                <GymLogo src={state.settings.logoUrl} size="md" className="mx-auto" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">{member.fullName}</h2>
                  <p className="font-mono-tabular text-sm text-[#d4a03a]">{member.memberCode}</p>
                </div>
                <QRCodeDisplay
                  value={member.qrToken}
                  size={210}
                  label="Show at RBSS Power Gym desk to check in"
                  downloadName={`${member.memberCode}-pass.png`}
                  showDownload
                />
                <p
                  className={`text-xs font-semibold capitalize ${
                    status === 'active' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  Membership: {status}
                  {latestMs?.expiryDate ? ` · Valid till ${formatDateShort(latestMs.expiryDate)}` : ''}
                </p>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#d4a03a]" />
                  <h3 className="text-base font-semibold text-white">Attendance History</h3>
                </div>
                {myAttendance.length === 0 ? (
                  <p className="text-xs text-[#707582]">No check-ins recorded yet.</p>
                ) : (
                  <div className="divide-y divide-white/[0.06] text-xs">
                    {myAttendance.map((a) => (
                      <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                        <span className="font-mono-tabular text-white">
                          {formatDateShort(a.attendanceDate)}
                        </span>
                        <span className="font-mono-tabular text-[#a1a6b0]">
                          {formatTimeShort(a.checkInTime)} · {a.checkInMethod.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              </div>
            </div>
          )}

          {tab === 'plans' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold text-white">
                  Workout &amp; Diet Plans
                </h2>
                <p className="text-sm text-[#a1a6b0]">
                  Tap exercises as you finish them to track today&apos;s session progress.
                </p>
              </div>

              <section className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
                <h3 className="text-base font-semibold text-white">
                  {myWorkout?.title || 'Workout Plan'}
                </h3>
                {!myWorkout ? (
                  <p className="text-xs text-[#707582]">No workout plan assigned yet.</p>
                ) : (
                  <div className="space-y-5">
                    {myWorkout.days.map((day) => (
                      <div key={day.dayLabel} className="space-y-2">
                        <p className="text-xs font-semibold text-[#d4a03a]">
                          {day.dayLabel} — {day.focus}
                        </p>
                        <div className="divide-y divide-white/[0.06]">
                          {day.exercises.map((ex, eIdx) => {
                            const dayKey = day.dayOfWeek || day.dayLabel;
                            const exKey = getExerciseProgressKey(ex, eIdx);
                            const done = isExerciseCompletedForMember(member.memberCode, dayKey, exKey);
                            return (
                              <button
                                key={eIdx}
                                type="button"
                                onClick={() =>
                                  toggleMemberExerciseComplete(member.memberCode, dayKey, exKey)
                                }
                                className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.02]"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <CheckCircle2
                                    className={`h-5 w-5 shrink-0 ${
                                      done ? 'text-emerald-400' : 'text-[#3f4452]'
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <p
                                      className={`text-sm font-medium ${
                                        done ? 'text-[#707582] line-through' : 'text-white'
                                      }`}
                                    >
                                      {ex.exerciseName}
                                    </p>
                                    {ex.notes && (
                                      <p className="text-[11px] text-[#a1a6b0]">{ex.notes}</p>
                                    )}
                                  </div>
                                </div>
                                <span className="font-mono-tabular text-xs text-[#a1a6b0] shrink-0">
                                  {ex.sets} × {ex.reps} · {ex.rest}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      {myDiet?.title || 'Diet Plan'}
                    </h3>
                    {myDiet && (
                      <p className="text-xs text-[#a1a6b0] font-mono-tabular mt-0.5">
                        {myDiet.dailyCalories} kcal · P {myDiet.proteinG}g · C {myDiet.carbsG}g · F {myDiet.fatsG}g
                      </p>
                    )}
                  </div>
                  {myDiet && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#d4a03a]">
                      <Droplets className="h-3.5 w-3.5" />
                      {myDiet.waterLiters}L water/day
                    </span>
                  )}
                </div>
                {!myDiet ? (
                  <p className="text-xs text-[#707582]">
                    No diet plan assigned yet. Ask your trainer for a customized meal schedule.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {myDiet.meals.map((meal) => (
                      <div key={meal.timeLabel} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono-tabular text-[#d4a03a]">
                            {meal.timeLabel} · {meal.mealName}
                          </p>
                          <p className="text-sm text-white mt-0.5">{meal.items}</p>
                        </div>
                        <span className="font-mono-tabular text-xs text-[#a1a6b0] shrink-0">
                          {meal.calories} kcal · {meal.proteinG}g protein
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === 'payments' && <MemberPayments memberId={member.id} />}
          {tab === 'profile' && (
            <MemberProfileHelp member={member} onOpenQrPass={() => setTab('qr')} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (5 evenly distributed thumb targets) */}
      <nav
        aria-label="Member navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.1] bg-[#0e0f13]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id || (t.id === 'profile' && tab === 'qr');
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#dc2626]' : 'text-[#a1a6b0]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium whitespace-nowrap">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
