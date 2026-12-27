import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {INITIAL_DEMO_STATE} from '../data/demoData';
import {isSupabaseConfigured, supabase} from '../lib/supabase';
import {addDaysISO, daysUntil, generateId, todayISO} from '../lib/utils';
import type {
  AppNotification,
  AttendanceRecord,
  AuthSession,
  DayOfWeek,
  DietPlan,
  Exercise,
  FitnessTip,
  GymSettings,
  GymState,
  Member,
  MembershipPlan,
  MembershipRecord,
  PaymentRecord,
  Trainer,
  UserRole,
  WorkoutDayExercise,
  WorkoutPlan,
} from '../types/gym';

const STORAGE_KEY = 'rbss_power_gym_preview_state_v1';
const SESSION_KEY = 'rbss_power_gym_session_v1';

interface ToastMessage {
  id: string;
  title: string;
  tone: 'success' | 'error' | 'info';
}

interface GymContextValue {
  state: GymState;
  session: AuthSession | null;
  isSupabaseReady: boolean;
  toasts: ToastMessage[];
  notify: (title: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;

  // Auth
  loginDemo: (role: UserRole, specificId?: string) => void;
  loginWithEmail: (email: string, password: string) => Promise<{ok: boolean; error?: string}>;
  registerMember: (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    gender: 'male' | 'female' | 'other';
    fitnessGoal: string;
  }) => Promise<{ok: boolean; error?: string; memberCode?: string}>;
  logout: () => Promise<void>;

  // Derived helpers
  getMemberLatestMembership: (memberId: string) => MembershipRecord | null;
  getMemberEffectiveStatus: (memberId: string) => 'active' | 'pending' | 'expired' | 'none';
  getPlanById: (planId: string) => MembershipPlan | undefined;
  getTrainerById: (trainerId: string | null) => Trainer | undefined;
  getMemberById: (memberId: string) => Member | undefined;

  // Admin & Member Mutations
  updateSettings: (patch: Partial<GymSettings>) => void;
  addMember: (member: Omit<Member, 'id' | 'memberCode' | 'qrToken' | 'joinedDate'>, planId?: string) => Member;
  updateMember: (memberId: string, patch: Partial<Member>) => void;
  deleteMember: (memberId: string) => void;
  addTrainer: (trainer: Omit<Trainer, 'id' | 'trainerCode'>) => void;
  updateTrainer: (trainerId: string, patch: Partial<Trainer>) => void;
  deleteTrainer: (trainerId: string) => void;
  savePlan: (plan: MembershipPlan) => void;

  // Payments (Strictly manual UPI + Admin Approval)
  submitPaymentRequest: (input: {
    memberId: string;
    planId: string;
    utrNumber: string;
    screenshotUrl: string;
  }) => {ok: boolean; error?: string};
  approvePayment: (paymentId: string) => {ok: boolean; error?: string};
  rejectPayment: (paymentId: string, reason: string) => void;

  // QR Attendance (Duplicate prevention per member per day)
  recordAttendance: (
    identifier: string,
    method: 'qr' | 'manual',
    recordedBy: string
  ) => {ok: boolean; message: string; member?: Member; duplicate?: boolean};

  // Trainer & Content
  saveExercise: (exercise: Omit<Exercise, 'id'> & {id?: string}) => void;
  deleteExercise: (id: string) => void;
  saveWorkoutPlan: (plan: Omit<WorkoutPlan, 'id' | 'updatedAt'> & {id?: string}) => void;
  deleteWorkoutPlan: (planId: string) => void;
  assignExerciseToMemberDay: (input: {
    memberId: string;
    trainerId: string;
    dayOfWeek: DayOfWeek;
    focus: string;
    exercise: WorkoutDayExercise;
  }) => void;
  removeExerciseFromMemberDay: (planId: string, dayIndex: number, exerciseIndex: number) => void;
  toggleWorkoutExerciseComplete: (planId: string, dayIndex: number, exerciseIndex: number) => void;
  isExerciseCompletedForMember: (memberCode: string, dayOfWeek: DayOfWeek | string, exerciseKey: string) => boolean;
  toggleMemberExerciseComplete: (memberCode: string, dayOfWeek: DayOfWeek | string, exerciseKey: string) => void;
  saveDietPlan: (plan: Omit<DietPlan, 'id' | 'updatedAt'> & {id?: string}) => void;
  addFitnessTip: (tip: Omit<FitnessTip, 'id' | 'createdAt'>) => void;
  deleteFitnessTip: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (memberId?: string) => void;
  resetDemoData: () => void;
}

const GymContext = createContext<GymContextValue | null>(null);

function loadState(): GymState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_STATE;
    const parsed = JSON.parse(raw) as Partial<GymState>;
    const hasCategorizedExercises =
      Array.isArray(parsed.exercises) &&
      parsed.exercises.length > 0 &&
      parsed.exercises.every((e) => Boolean((e as Exercise).category));
    const hasWeeklyRoutines =
      Array.isArray(parsed.workoutPlans) &&
      parsed.workoutPlans.some((w) => w.days?.some((d) => Boolean(d.dayOfWeek)));
    const wp1 = parsed.workoutPlans?.find((w) => w.id === 'wp-1');
    const wp1NeedsScheduleRefresh = Boolean(
      wp1 &&
        (wp1.days.find((d) => d.dayOfWeek === 'Wednesday')?.focus === 'Legs Workout' ||
          wp1.days.find((d) => d.dayOfWeek === 'Monday')?.focus === 'Chest & Triceps')
    );
    const nextWorkoutPlans = !hasWeeklyRoutines
      ? INITIAL_DEMO_STATE.workoutPlans
      : wp1NeedsScheduleRefresh
      ? parsed.workoutPlans!.map((w) =>
          w.id === 'wp-1' ? INITIAL_DEMO_STATE.workoutPlans[0] : w
        )
      : parsed.workoutPlans!;
    return {
      ...INITIAL_DEMO_STATE,
      ...parsed,
      settings: {
        ...INITIAL_DEMO_STATE.settings,
        ...(parsed.settings || {}),
      },
      exercises: hasCategorizedExercises ? parsed.exercises! : INITIAL_DEMO_STATE.exercises,
      workoutPlans: nextWorkoutPlans,
      memberWorkoutProgress:
        parsed.memberWorkoutProgress && typeof parsed.memberWorkoutProgress === 'object'
          ? parsed.memberWorkoutProgress
          : {},
    };
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export const GymProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [state, setState] = useState<GymState>(loadState);
  const [session, setSession] = useState<AuthSession | null>(loadSession);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Handle storage quota gracefully if user uploads large image in demo mode
    }
  }, [state]);

  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  const notify = (title: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), {id, title, tone}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const getPlanById = (planId: string) => state.plans.find((p) => p.id === planId);
  const getTrainerById = (trainerId: string | null) =>
    trainerId ? state.trainers.find((t) => t.id === trainerId) : undefined;
  const getMemberById = (memberId: string) => state.members.find((m) => m.id === memberId);

  const getMemberLatestMembership = (memberId: string): MembershipRecord | null => {
    const list = state.memberships.filter((m) => m.memberId === memberId);
    if (list.length === 0) return null;
    const active = list.filter((m) => m.status === 'active' && m.expiryDate);
    if (active.length > 0) {
      return active.sort((a, b) => (b.expiryDate || '').localeCompare(a.expiryDate || ''))[0];
    }
    const pending = list.filter((m) => m.status === 'pending');
    if (pending.length > 0) return pending[pending.length - 1];
    return list.sort((a, b) => (b.expiryDate || '').localeCompare(a.expiryDate || ''))[0];
  };

  const getMemberEffectiveStatus = (memberId: string): 'active' | 'pending' | 'expired' | 'none' => {
    const ms = getMemberLatestMembership(memberId);
    if (!ms) return 'none';
    if (ms.status === 'pending') return 'pending';
    if (ms.status === 'active' && ms.expiryDate) {
      return daysUntil(ms.expiryDate) >= 0 ? 'active' : 'expired';
    }
    return 'expired';
  };

  const loginDemo = (role: UserRole, specificId?: string) => {
    if (role === 'admin') {
      setSession({
        role: 'admin',
        userId: 'demo-admin',
        name: state.settings.ownerName,
        email: state.settings.supportEmail,
        mode: 'demo',
      });
      notify('Opened Admin Dashboard (Demo Preview Mode)', 'info');
    } else if (role === 'trainer') {
      const trainer = state.trainers.find((t) => t.id === specificId) || state.trainers[0];
      setSession({
        role: 'trainer',
        userId: trainer.id,
        name: trainer.fullName,
        email: trainer.email,
        trainerId: trainer.id,
        mode: 'demo',
      });
      notify(`Opened Trainer Dashboard as ${trainer.fullName} (Demo Preview)`, 'info');
    } else {
      const member = state.members.find((m) => m.id === specificId) || state.members[0];
      setSession({
        role: 'member',
        userId: member.id,
        name: member.fullName,
        email: member.email,
        memberId: member.id,
        mode: 'demo',
      });
      notify(`Opened Member Portal as ${member.fullName} (Demo Preview)`, 'info');
    }
  };

  const loginWithEmail = async (
    email: string,
    password: string
  ): Promise<{ok: boolean; error?: string}> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return {ok: false, error: 'Please enter both email and password.'};
    }

    if (isSupabaseConfigured && supabase) {
      const {data, error} = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error || !data.user) {
        return {ok: false, error: error?.message || 'Sign in failed.'};
      }
      const {data: profile} = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      const role = (profile?.role as UserRole) || 'member';
      setSession({
        role,
        userId: data.user.id,
        name: profile?.full_name || cleanEmail.split('@')[0],
        email: cleanEmail,
        mode: 'supabase',
      });
      notify('Signed in via Supabase Auth', 'success');
      return {ok: true};
    }

    // Demo preview fallback matching clearly labeled demo accounts
    const matchedTrainer = state.trainers.find((t) => t.email.toLowerCase() === cleanEmail);
    if (matchedTrainer) {
      loginDemo('trainer', matchedTrainer.id);
      return {ok: true};
    }
    const matchedMember = state.members.find((m) => m.email.toLowerCase() === cleanEmail);
    if (matchedMember) {
      loginDemo('member', matchedMember.id);
      return {ok: true};
    }
    if (cleanEmail === state.settings.supportEmail.toLowerCase() || cleanEmail === 'admin@rbsspowergym.demo') {
      loginDemo('admin');
      return {ok: true};
    }
    return {
      ok: false,
      error:
        'Supabase is not connected yet. Use the Demo Preview buttons below or register a preview member account.',
    };
  };

  const registerMember = async (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    gender: 'male' | 'female' | 'other';
    fitnessGoal: string;
  }): Promise<{ok: boolean; error?: string; memberCode?: string}> => {
    const cleanEmail = input.email.trim().toLowerCase();
    if (!input.fullName.trim() || !cleanEmail || !input.phone.trim() || input.password.length < 6) {
      return {ok: false, error: 'Complete all fields (password minimum 6 characters).'};
    }

    if (isSupabaseConfigured && supabase) {
      const {error} = await supabase.auth.signUp({
        email: cleanEmail,
        password: input.password,
        options: {
          data: {
            full_name: input.fullName.trim(),
            phone: input.phone.trim(),
          },
        },
      });
      if (error) return {ok: false, error: error.message};
      notify('Account created in Supabase! Check your email or sign in.', 'success');
      return {ok: true};
    }

    if (state.members.some((m) => m.email.toLowerCase() === cleanEmail)) {
      return {ok: false, error: 'An account with this email already exists in preview.'};
    }

    const member = addMember({
      fullName: input.fullName.trim(),
      email: cleanEmail,
      phone: input.phone.trim(),
      gender: input.gender,
      dateOfBirth: '',
      address: '',
      emergencyContact: '',
      fitnessGoal: input.fitnessGoal || 'General Fitness',
      assignedTrainerId: state.trainers[0]?.id || null,
    });

    setSession({
      role: 'member',
      userId: member.id,
      name: member.fullName,
      email: member.email,
      memberId: member.id,
      mode: 'demo',
    });
    notify(`Welcome! Your Member ID is ${member.memberCode}. Choose a plan to activate.`, 'success');
    return {ok: true, memberCode: member.memberCode};
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase && session?.mode === 'supabase') {
      await supabase.auth.signOut();
    }
    setSession(null);
    notify('Signed out', 'info');
  };

  const updateSettings = (patch: Partial<GymSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {...prev.settings, ...patch},
    }));
    notify('Gym settings saved', 'success');
  };

  const addMember = (
    input: Omit<Member, 'id' | 'memberCode' | 'qrToken' | 'joinedDate'>,
    planId?: string
  ): Member => {
    const seq = state.members.length + 1;
    const year = new Date().getFullYear();
    const memberCode = `RBSS-${year}-${String(seq).padStart(4, '0')}`;
    const newMember: Member = {
      ...input,
      id: generateId('mem'),
      memberCode,
      qrToken: `RBSS-QR-${Date.now().toString(36).toUpperCase()}-${seq}`,
      joinedDate: todayISO(),
    };
    const newMemberships: MembershipRecord[] = planId
      ? [
          {
            id: generateId('ms'),
            memberId: newMember.id,
            planId,
            startDate: null,
            expiryDate: null,
            status: 'pending',
          },
        ]
      : [];

    setState((prev) => ({
      ...prev,
      members: [newMember, ...prev.members],
      memberships: [...newMemberships, ...prev.memberships],
    }));
    return newMember;
  };

  const updateMember = (memberId: string, patch: Partial<Member>) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? {...m, ...patch} : m)),
    }));
    notify('Member profile updated', 'success');
  };

  const deleteMember = (memberId: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
      memberships: prev.memberships.filter((ms) => ms.memberId !== memberId),
      payments: prev.payments.filter((p) => p.memberId !== memberId),
      attendance: prev.attendance.filter((a) => a.memberId !== memberId),
    }));
    notify('Member removed', 'info');
  };

  const addTrainer = (input: Omit<Trainer, 'id' | 'trainerCode'>) => {
    const code = `TR-${101 + state.trainers.length}`;
    const trainer: Trainer = {
      ...input,
      id: generateId('tr'),
      trainerCode: code,
    };
    setState((prev) => ({...prev, trainers: [...prev.trainers, trainer]}));
    notify(`Trainer ${trainer.fullName} added`, 'success');
  };

  const updateTrainer = (trainerId: string, patch: Partial<Trainer>) => {
    setState((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) => (t.id === trainerId ? {...t, ...patch} : t)),
    }));
    notify('Trainer updated', 'success');
  };

  const deleteTrainer = (trainerId: string) => {
    setState((prev) => ({
      ...prev,
      trainers: prev.trainers.filter((t) => t.id !== trainerId),
      members: prev.members.map((m) =>
        m.assignedTrainerId === trainerId ? {...m, assignedTrainerId: null} : m
      ),
    }));
    notify('Trainer removed', 'info');
  };

  const savePlan = (plan: MembershipPlan) => {
    setState((prev) => {
      const exists = prev.plans.some((p) => p.id === plan.id);
      return {
        ...prev,
        plans: exists ? prev.plans.map((p) => (p.id === plan.id ? plan : p)) : [...prev.plans, plan],
      };
    });
    notify(`Saved plan: ${plan.name}`, 'success');
  };

  const submitPaymentRequest = (input: {
    memberId: string;
    planId: string;
    utrNumber: string;
    screenshotUrl: string;
  }): {ok: boolean; error?: string} => {
    const cleanUtr = input.utrNumber.trim().toUpperCase();
    if (cleanUtr.length < 6) {
      return {ok: false, error: 'Enter a valid UTR / Transaction Reference Number (at least 6 characters).'};
    }
    if (state.payments.some((p) => p.utrNumber.toUpperCase() === cleanUtr)) {
      return {ok: false, error: 'This UTR / Transaction Reference Number has already been submitted.'};
    }
    const plan = getPlanById(input.planId);
    if (!plan) return {ok: false, error: 'Please select a valid membership plan.'};

    const member = getMemberById(input.memberId);
    const membershipId = generateId('ms');
    const newMembership: MembershipRecord = {
      id: membershipId,
      memberId: input.memberId,
      planId: plan.id,
      startDate: null,
      expiryDate: null,
      status: 'pending',
    };
    const newPayment: PaymentRecord = {
      id: generateId('pay'),
      memberId: input.memberId,
      membershipId,
      planId: plan.id,
      amountInr: plan.priceInr,
      paymentMethod: 'UPI',
      utrNumber: cleanUtr,
      screenshotUrl: input.screenshotUrl,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };
    const adminNotif: AppNotification = {
      id: generateId('notif'),
      recipientMemberId: 'all_admins',
      title: 'New UPI Payment Request',
      message: `${member?.fullName || 'Member'} submitted ${plan.name} (UTR: ${cleanUtr}) awaiting approval.`,
      category: 'payment',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      memberships: [newMembership, ...prev.memberships],
      payments: [newPayment, ...prev.payments],
      notifications: [adminNotif, ...prev.notifications],
    }));
    notify('Payment submitted! Membership activates after Admin approval.', 'success');
    return {ok: true};
  };

  const approvePayment = (paymentId: string): {ok: boolean; error?: string} => {
    if (session?.role !== 'admin') {
      return {ok: false, error: 'Only Admin can approve payments.'};
    }
    const payment = state.payments.find((p) => p.id === paymentId);
    if (!payment || payment.status !== 'pending') {
      return {ok: false, error: 'Payment not found or already reviewed.'};
    }
    const plan = getPlanById(payment.planId);
    if (!plan) return {ok: false, error: 'Associated plan not found.'};

    const today = todayISO();
    const existingActive = state.memberships
      .filter((m) => m.memberId === payment.memberId && m.status === 'active' && m.expiryDate)
      .sort((a, b) => (b.expiryDate || '').localeCompare(a.expiryDate || ''))[0];

    const startDate =
      existingActive && existingActive.expiryDate && daysUntil(existingActive.expiryDate) >= 0
        ? addDaysISO(existingActive.expiryDate, 1)
        : today;
    const expiryDate = addDaysISO(startDate, plan.durationDays - 1);
    const nowIso = new Date().toISOString();

    setState((prev) => {
      const hasLinked = payment.membershipId && prev.memberships.some((ms) => ms.id === payment.membershipId);
      const updatedMemberships = hasLinked
        ? prev.memberships.map((ms) =>
            ms.id === payment.membershipId
              ? {
                  ...ms,
                  startDate,
                  expiryDate,
                  status: 'active' as const,
                  approvedBy: session.name,
                  approvedAt: nowIso,
                }
              : ms
          )
        : [
            {
              id: generateId('ms'),
              memberId: payment.memberId,
              planId: plan.id,
              startDate,
              expiryDate,
              status: 'active' as const,
              approvedBy: session.name,
              approvedAt: nowIso,
            },
            ...prev.memberships,
          ];

      const notif: AppNotification = {
        id: generateId('notif'),
        recipientMemberId: payment.memberId,
        title: 'Payment Approved — Membership Active',
        message: `Your ${plan.name} plan (UTR: ${payment.utrNumber}) is approved and active from ${startDate} to ${expiryDate}.`,
        category: 'payment',
        isRead: false,
        createdAt: nowIso,
      };

      return {
        ...prev,
        memberships: updatedMemberships,
        payments: prev.payments.map((p) =>
          p.id === paymentId
            ? {...p, status: 'approved', reviewedBy: session.name, reviewedAt: nowIso, rejectionReason: ''}
            : p
        ),
        notifications: [notif, ...prev.notifications],
      };
    });
    notify(`Approved! Membership active until ${expiryDate}.`, 'success');
    return {ok: true};
  };

  const rejectPayment = (paymentId: string, reason: string) => {
    if (session?.role !== 'admin') {
      notify('Only Admin can reject payments.', 'error');
      return;
    }
    const payment = state.payments.find((p) => p.id === paymentId);
    if (!payment) return;
    const nowIso = new Date().toISOString();
    const cleanReason = reason.trim() || 'Transaction could not be verified. Please check UTR and re-submit.';

    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId
          ? {...p, status: 'rejected', rejectionReason: cleanReason, reviewedBy: session.name, reviewedAt: nowIso}
          : p
      ),
      memberships: payment.membershipId
        ? prev.memberships.map((ms) =>
            ms.id === payment.membershipId ? {...ms, status: 'cancelled'} : ms
          )
        : prev.memberships,
      notifications: [
        {
          id: generateId('notif'),
          recipientMemberId: payment.memberId,
          title: 'Payment Rejected',
          message: `UTR ${payment.utrNumber} was rejected: ${cleanReason}`,
          category: 'payment',
          isRead: false,
          createdAt: nowIso,
        },
        ...prev.notifications,
      ],
    }));
    notify('Payment rejected and member notified.', 'info');
  };

  const recordAttendance = (
    identifier: string,
    method: 'qr' | 'manual',
    recordedBy: string
  ): {ok: boolean; message: string; member?: Member; duplicate?: boolean} => {
    const query = identifier.trim().toLowerCase();
    if (!query) return {ok: false, message: 'Enter or scan a valid Member ID / QR code.'};

    const member = state.members.find(
      (m) =>
        m.qrToken.toLowerCase() === query ||
        m.memberCode.toLowerCase() === query ||
        m.id.toLowerCase() === query
    );

    if (!member) {
      return {ok: false, message: `No member matched "${identifier.trim()}".`};
    }

    const today = todayISO();
    const alreadyCheckedIn = state.attendance.some(
      (a) => a.memberId === member.id && a.attendanceDate === today
    );
    if (alreadyCheckedIn) {
      return {
        ok: false,
        duplicate: true,
        member,
        message: `${member.fullName} (${member.memberCode}) is already checked in today.`,
      };
    }

    const status = getMemberEffectiveStatus(member.id);
    const entry: AttendanceRecord = {
      id: generateId('att'),
      memberId: member.id,
      attendanceDate: today,
      checkInTime: new Date().toISOString(),
      checkInMethod: method,
      recordedBy,
      notes: status !== 'active' ? `Warning: membership status is ${status}` : undefined,
    };

    setState((prev) => ({
      ...prev,
      attendance: [entry, ...prev.attendance],
    }));

    return {
      ok: true,
      member,
      message:
        status === 'active'
          ? `Checked in ${member.fullName} (${member.memberCode}).`
          : `Checked in ${member.fullName} — Note: membership is ${status}.`,
    };
  };

  const saveExercise = (exercise: Omit<Exercise, 'id'> & {id?: string}) => {
    setState((prev) => {
      if (exercise.id && prev.exercises.some((e) => e.id === exercise.id)) {
        return {
          ...prev,
          exercises: prev.exercises.map((e) => (e.id === exercise.id ? (exercise as Exercise) : e)),
        };
      }
      return {
        ...prev,
        exercises: [{...exercise, id: generateId('ex')}, ...prev.exercises],
      };
    });
    notify(`Saved exercise: ${exercise.name}`, 'success');
  };

  const deleteExercise = (id: string) => {
    setState((prev) => ({...prev, exercises: prev.exercises.filter((e) => e.id !== id)}));
    notify('Exercise deleted', 'info');
  };

  const saveWorkoutPlan = (plan: Omit<WorkoutPlan, 'id' | 'updatedAt'> & {id?: string}) => {
    const updatedAt = todayISO();
    setState((prev) => {
      if (plan.id && prev.workoutPlans.some((w) => w.id === plan.id)) {
        return {
          ...prev,
          workoutPlans: prev.workoutPlans.map((w) =>
            w.id === plan.id ? {...plan, id: plan.id, updatedAt} : w
          ),
        };
      }
      const created: WorkoutPlan = {...plan, id: generateId('wp'), updatedAt};
      const notif: AppNotification = {
        id: generateId('notif'),
        recipientMemberId: plan.memberId,
        title: 'New Workout Plan Assigned',
        message: `Your trainer assigned "${plan.title}" (${plan.durationWeeks} weeks).`,
        category: 'workout',
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        workoutPlans: [created, ...prev.workoutPlans],
        notifications: [notif, ...prev.notifications],
      };
    });
    notify('Workout plan saved and shared with member', 'success');
  };

  const deleteWorkoutPlan = (planId: string) => {
    setState((prev) => ({
      ...prev,
      workoutPlans: prev.workoutPlans.filter((w) => w.id !== planId),
    }));
    notify('Workout routine removed', 'info');
  };

  const assignExerciseToMemberDay = (input: {
    memberId: string;
    trainerId: string;
    dayOfWeek: DayOfWeek;
    focus: string;
    exercise: WorkoutDayExercise;
  }) => {
    const updatedAt = todayISO();
    setState((prev) => {
      const existingPlan = prev.workoutPlans.find(
        (w) => w.memberId === input.memberId && w.isActive
      );

      if (!existingPlan) {
        const newPlan: WorkoutPlan = {
          id: generateId('wp'),
          memberId: input.memberId,
          trainerId: input.trainerId,
          title: 'Personal Weekly Workout Routine',
          goal: 'Strength & Fitness',
          level: 'Custom',
          durationWeeks: 8,
          isActive: true,
          updatedAt,
          days: [
            {
              dayLabel: input.dayOfWeek,
              dayOfWeek: input.dayOfWeek,
              focus: input.focus.trim() || input.exercise.category || 'Daily Workout',
              exercises: [input.exercise],
            },
          ],
        };
        return {
          ...prev,
          workoutPlans: [newPlan, ...prev.workoutPlans],
          notifications: [
            {
              id: generateId('notif'),
              recipientMemberId: input.memberId,
              title: 'Workout Routine Updated',
              message: `${input.exercise.exerciseName} was added to your ${input.dayOfWeek} routine.`,
              category: 'workout',
              isRead: false,
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ],
        };
      }

      const dayIdx = existingPlan.days.findIndex(
        (d) =>
          (d.dayOfWeek && d.dayOfWeek.toLowerCase() === input.dayOfWeek.toLowerCase()) ||
          d.dayLabel.toLowerCase() === input.dayOfWeek.toLowerCase()
      );

      const nextDays =
        dayIdx >= 0
          ? existingPlan.days.map((d, idx) =>
              idx === dayIdx
                ? {
                    ...d,
                    dayOfWeek: input.dayOfWeek,
                    focus: input.focus.trim() || d.focus,
                    exercises: [...d.exercises, input.exercise],
                  }
                : d
            )
          : [
              ...existingPlan.days,
              {
                dayLabel: input.dayOfWeek,
                dayOfWeek: input.dayOfWeek,
                focus: input.focus.trim() || input.exercise.category || 'Daily Workout',
                exercises: [input.exercise],
              },
            ];

      return {
        ...prev,
        workoutPlans: prev.workoutPlans.map((w) =>
          w.id === existingPlan.id ? {...w, days: nextDays, updatedAt} : w
        ),
        notifications: [
          {
            id: generateId('notif'),
            recipientMemberId: input.memberId,
            title: 'Exercise Added to Routine',
            message: `${input.exercise.exerciseName} (${input.exercise.sets} × ${input.exercise.reps}) added to ${input.dayOfWeek}.`,
            category: 'workout',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      };
    });
    notify(`Assigned ${input.exercise.exerciseName} to ${input.dayOfWeek}`, 'success');
  };

  const removeExerciseFromMemberDay = (
    planId: string,
    dayIndex: number,
    exerciseIndex: number
  ) => {
    setState((prev) => ({
      ...prev,
      workoutPlans: prev.workoutPlans.map((w) => {
        if (w.id !== planId) return w;
        return {
          ...w,
          updatedAt: todayISO(),
          days: w.days.map((d, dIdx) =>
            dIdx === dayIndex
              ? {...d, exercises: d.exercises.filter((_, eIdx) => eIdx !== exerciseIndex)}
              : d
          ),
        };
      }),
    }));
    notify('Exercise removed from routine day', 'info');
  };

  const toggleWorkoutExerciseComplete = (
    planId: string,
    dayIndex: number,
    exerciseIndex: number
  ) => {
    setState((prev) => ({
      ...prev,
      workoutPlans: prev.workoutPlans.map((wp) => {
        if (wp.id !== planId) return wp;
        return {
          ...wp,
          days: wp.days.map((day, dIdx) => {
            if (dIdx !== dayIndex) return day;
            return {
              ...day,
              exercises: day.exercises.map((ex, eIdx) =>
                eIdx === exerciseIndex ? {...ex, completed: !ex.completed} : ex
              ),
            };
          }),
        };
      }),
    }));
  };

  const progressKeyFor = (memberCode: string, dayOfWeek: string) =>
    `${memberCode}::${dayOfWeek}::${todayISO()}`;

  const isExerciseCompletedForMember = (
    memberCode: string,
    dayOfWeek: DayOfWeek | string,
    exerciseKey: string
  ): boolean => {
    const key = progressKeyFor(memberCode, dayOfWeek);
    return (state.memberWorkoutProgress[key] || []).includes(exerciseKey);
  };

  const toggleMemberExerciseComplete = (
    memberCode: string,
    dayOfWeek: DayOfWeek | string,
    exerciseKey: string
  ) => {
    const key = progressKeyFor(memberCode, dayOfWeek);
    setState((prev) => {
      const existing = prev.memberWorkoutProgress[key] || [];
      const next = existing.includes(exerciseKey)
        ? existing.filter((k) => k !== exerciseKey)
        : [...existing, exerciseKey];
      return {
        ...prev,
        memberWorkoutProgress: {
          ...prev.memberWorkoutProgress,
          [key]: next,
        },
      };
    });
  };

  const saveDietPlan = (plan: Omit<DietPlan, 'id' | 'updatedAt'> & {id?: string}) => {
    const updatedAt = todayISO();
    setState((prev) => {
      const created: DietPlan = {...plan, id: plan.id || generateId('dp'), updatedAt};
      const exists = prev.dietPlans.some((d) => d.id === created.id);
      return {
        ...prev,
        dietPlans: exists
          ? prev.dietPlans.map((d) => (d.id === created.id ? created : d))
          : [created, ...prev.dietPlans],
        notifications: exists
          ? prev.notifications
          : [
              {
                id: generateId('notif'),
                recipientMemberId: plan.memberId,
                title: 'New Diet Plan Assigned',
                message: `Your trainer assigned "${plan.title}" (${plan.dailyCalories} kcal/day).`,
                category: 'diet',
                isRead: false,
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ],
      };
    });
    notify('Diet plan saved', 'success');
  };

  const addFitnessTip = (tip: Omit<FitnessTip, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      fitnessTips: [{...tip, id: generateId('tip'), createdAt: todayISO()}, ...prev.fitnessTips],
    }));
    notify('Fitness tip published', 'success');
  };

  const deleteFitnessTip = (id: string) => {
    setState((prev) => ({
      ...prev,
      fitnessTips: prev.fitnessTips.filter((t) => t.id !== id),
    }));
    notify('Tip deleted', 'info');
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? {...n, isRead: true} : n)),
    }));
  };

  const markAllNotificationsRead = (memberId?: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => {
        if (memberId && n.recipientMemberId !== memberId && n.recipientMemberId !== 'all_members') {
          return n;
        }
        return {...n, isRead: true};
      }),
    }));
  };

  const resetDemoData = () => {
    setState(INITIAL_DEMO_STATE);
    localStorage.removeItem(STORAGE_KEY);
    notify('Demo preview data reset to defaults', 'info');
  };

  const value = useMemo<GymContextValue>(
    () => ({
      state,
      session,
      isSupabaseReady: isSupabaseConfigured,
      toasts,
      notify,
      dismissToast,
      loginDemo,
      loginWithEmail,
      registerMember,
      logout,
      getMemberLatestMembership,
      getMemberEffectiveStatus,
      getPlanById,
      getTrainerById,
      getMemberById,
      updateSettings,
      addMember,
      updateMember,
      deleteMember,
      addTrainer,
      updateTrainer,
      deleteTrainer,
      savePlan,
      submitPaymentRequest,
      approvePayment,
      rejectPayment,
      recordAttendance,
      saveExercise,
      deleteExercise,
      saveWorkoutPlan,
      deleteWorkoutPlan,
      assignExerciseToMemberDay,
      removeExerciseFromMemberDay,
      toggleWorkoutExerciseComplete,
      isExerciseCompletedForMember,
      toggleMemberExerciseComplete,
      saveDietPlan,
      addFitnessTip,
      deleteFitnessTip,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
    }),
    [state, session, toasts]
  );

  return <GymContext.Provider value={value}>{children}</GymContext.Provider>;
};

export function useGym(): GymContextValue {
  const ctx = useContext(GymContext);
  if (!ctx) throw new Error('useGym must be used within GymProvider');
  return ctx;
}
