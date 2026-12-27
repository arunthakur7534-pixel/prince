export type UserRole = 'admin' | 'trainer' | 'member';
export type MembershipStatus = 'pending' | 'active' | 'expired' | 'cancelled';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface GymSettings {
  gymName: string;
  tagline: string;
  logoUrl: string; // exact uploaded RBSS logo by default (/rbss-logo.png)
  upiId: string;
  upiPayeeName: string;
  upiQrUrl: string; // optional uploaded custom UPI QR image
  ownerName: string;
  ownerMobile: string;
  whatsappNumber: string;
  supportEmail: string;
  gymAddress: string;
  googleMapsUrl: string;
  openingHours: string;
  expiryReminderDays: number;
}

export interface MembershipPlan {
  id: string;
  slug: string;
  name: string;
  durationDays: number;
  priceInr: number;
  description: string;
  features: string[];
  isPopular: boolean;
  isActive: boolean;
}

export interface Trainer {
  id: string;
  trainerCode: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  experienceYears: number;
  shift: string;
  bio: string;
  isActive: boolean;
}

export interface Member {
  id: string;
  memberCode: string; // unique e.g. RBSS-2026-0001
  qrToken: string; // unique QR payload
  fullName: string;
  email: string;
  phone: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth: string;
  address: string;
  emergencyContact: string;
  fitnessGoal: string;
  assignedTrainerId: string | null;
  joinedDate: string;
}

export interface MembershipRecord {
  id: string;
  memberId: string;
  planId: string;
  startDate: string | null;
  expiryDate: string | null;
  status: MembershipStatus;
  approvedBy?: string;
  approvedAt?: string;
}

export interface PaymentRecord {
  id: string;
  memberId: string;
  membershipId?: string | null;
  planId: string;
  amountInr: number;
  paymentMethod: string;
  utrNumber: string;
  screenshotUrl: string;
  status: PaymentStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  submittedAt: string;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  attendanceDate: string; // YYYY-MM-DD
  checkInTime: string; // ISO string
  checkInMethod: 'qr' | 'manual';
  recordedBy: string;
  notes?: string;
}

export type ExerciseCategory =
  | 'Chest Workout'
  | 'Back Workout'
  | 'Shoulder Workout'
  | 'Biceps Workout'
  | 'Triceps Workout'
  | 'Legs Workout'
  | 'Abs Workout'
  | 'Cardio';

export const EXERCISE_CATEGORIES: ExerciseCategory[] = [
  'Chest Workout',
  'Back Workout',
  'Shoulder Workout',
  'Biceps Workout',
  'Triceps Workout',
  'Legs Workout',
  'Abs Workout',
  'Cardio',
];

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  muscleGroup: string;
  equipment: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  defaultSets: string;
  defaultReps: string;
  defaultRest: string;
  imageUrl?: string;
  instructions: string;
}

export interface WorkoutDayExercise {
  exerciseId?: string;
  exerciseName: string;
  category?: ExerciseCategory;
  imageUrl?: string;
  sets: string;
  reps: string;
  rest: string;
  instructions?: string;
  notes?: string;
  completed?: boolean;
}

export interface WorkoutDay {
  dayLabel: string;
  dayOfWeek?: DayOfWeek;
  focus: string;
  exercises: WorkoutDayExercise[];
}

export interface WorkoutPlan {
  id: string;
  memberId: string;
  trainerId: string;
  title: string;
  goal: string;
  level: string;
  durationWeeks: number;
  days: WorkoutDay[];
  isActive: boolean;
  updatedAt: string;
}

export interface MealItem {
  timeLabel: string;
  mealName: string;
  items: string;
  calories: number;
  proteinG: number;
}

export interface DietPlan {
  id: string;
  memberId: string;
  trainerId: string;
  title: string;
  goal: string;
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  waterLiters: number;
  meals: MealItem[];
  isActive: boolean;
  updatedAt: string;
}

export interface FitnessTip {
  id: string;
  trainerId: string;
  title: string;
  category: string;
  content: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  recipientMemberId: string | 'all_admins' | 'all_members';
  title: string;
  message: string;
  category: 'payment' | 'expiry' | 'workout' | 'diet' | 'attendance' | 'info';
  isRead: boolean;
  createdAt: string;
}

export interface AuthSession {
  role: UserRole;
  userId: string;
  name: string;
  email: string;
  memberId?: string;
  trainerId?: string;
  mode: 'demo' | 'supabase';
}

export interface GymState {
  settings: GymSettings;
  plans: MembershipPlan[];
  trainers: Trainer[];
  members: Member[];
  memberships: MembershipRecord[];
  payments: PaymentRecord[];
  attendance: AttendanceRecord[];
  exercises: Exercise[];
  workoutPlans: WorkoutPlan[];
  dietPlans: DietPlan[];
  fitnessTips: FitnessTip[];
  notifications: AppNotification[];
  memberWorkoutProgress: Record<string, string[]>;
}
