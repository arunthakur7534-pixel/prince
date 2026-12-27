import React, {useMemo, useState} from 'react';
import {
  Check,
  Clock,
  Repeat,
  Layers,
  ChevronRight,
  X,
  Dumbbell,
  CalendarDays,
} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {ExerciseVisual} from '../common/ExerciseVisual';
import {
  DAYS_OF_WEEK,
  EXERCISE_CATEGORIES,
  type DayOfWeek,
  type Exercise,
  type ExerciseCategory,
  type Member,
  type WorkoutDayExercise,
} from '../../types/gym';

export const DEFAULT_WEEKLY_FOCUS: Record<DayOfWeek, string> = {
  Monday: 'Chest',
  Tuesday: 'Back',
  Wednesday: 'Shoulders',
  Thursday: 'Biceps & Triceps',
  Friday: 'Legs',
  Saturday: 'Abs & Cardio',
  Sunday: 'Rest Day',
};

export function getTodayDayOfWeek(): DayOfWeek {
  const jsDay = new Date().getDay(); // 0 = Sun, 1 = Mon ...
  return jsDay === 0 ? 'Sunday' : DAYS_OF_WEEK[jsDay - 1];
}

export function getExerciseProgressKey(ex: WorkoutDayExercise, index: number): string {
  return `${ex.exerciseId || ex.exerciseName}::${index}`;
}

export function estimateWorkoutDurationMinutes(exercises: WorkoutDayExercise[]): number {
  if (exercises.length === 0) return 0;
  let totalSeconds = 0;
  for (const ex of exercises) {
    const minMatch = ex.reps.toLowerCase().match(/(\d+)\s*min/);
    if (minMatch) {
      const setsCount = parseInt(ex.sets, 10) || 1;
      totalSeconds += setsCount * parseInt(minMatch[1], 10) * 60;
      continue;
    }
    const setsCount = parseInt(ex.sets, 10) || 3;
    const restSecMatch = ex.rest.toLowerCase().match(/(\d+)\s*s/);
    const restMinMatch = ex.rest.toLowerCase().match(/(\d+)\s*m/);
    const restSec = restSecMatch
      ? parseInt(restSecMatch[1], 10)
      : restMinMatch
      ? parseInt(restMinMatch[1], 10) * 60
      : 60;
    const workSecPerSet = 45;
    totalSeconds += setsCount * (workSecPerSet + restSec);
  }
  // Add brief warm-up / transition buffer (~5 min) and round to nearest 5 min
  const withWarmup = totalSeconds / 60 + 5;
  return Math.max(15, Math.round(withWarmup / 5) * 5);
}

interface MyExercisesSectionProps {
  member: Member;
}

export const MyExercisesSection: React.FC<MyExercisesSectionProps> = ({member}) => {
  const {state, isExerciseCompletedForMember, toggleMemberExerciseComplete} = useGym();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getTodayDayOfWeek);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ExerciseCategory>('All');
  const [detailExercise, setDetailExercise] = useState<{
    name: string;
    category: ExerciseCategory;
    imageUrl?: string;
    sets: string;
    reps: string;
    rest: string;
    equipment?: string;
    difficulty?: string;
    instructions: string;
    notes?: string;
  } | null>(null);

  const memberPlan = useMemo(
    () => state.workoutPlans.find((w) => w.memberId === member.id && w.isActive),
    [state.workoutPlans, member.id]
  );

  const dayMatch = useMemo(() => {
    if (!memberPlan) return {dayIndex: -1, day: null};
    const idx = memberPlan.days.findIndex(
      (d) =>
        (d.dayOfWeek && d.dayOfWeek.toLowerCase() === selectedDay.toLowerCase()) ||
        d.dayLabel.toLowerCase() === selectedDay.toLowerCase()
    );
    return {dayIndex: idx, day: idx >= 0 ? memberPlan.days[idx] : null};
  }, [memberPlan, selectedDay]);

  const dayExercises = dayMatch.day?.exercises || [];
  const selectedDayFocus = dayMatch.day?.focus || DEFAULT_WEEKLY_FOCUS[selectedDay];
  const estimatedMinutes = estimateWorkoutDurationMinutes(dayExercises);
  const completedCount = dayExercises.filter((ex, idx) =>
    isExerciseCompletedForMember(member.memberCode, selectedDay, getExerciseProgressKey(ex, idx))
  ).length;

  const libraryExercises = useMemo(() => {
    return state.exercises.filter((ex) =>
      selectedCategory === 'All' ? true : ex.category === selectedCategory
    );
  }, [state.exercises, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {All: state.exercises.length};
    for (const cat of EXERCISE_CATEGORIES) {
      map[cat] = state.exercises.filter((e) => e.category === cat).length;
    }
    return map;
  }, [state.exercises]);

  const openLibraryDetail = (ex: Exercise) => {
    setDetailExercise({
      name: ex.name,
      category: ex.category,
      imageUrl: ex.imageUrl,
      sets: ex.defaultSets,
      reps: ex.defaultReps,
      rest: ex.defaultRest,
      equipment: ex.equipment,
      difficulty: ex.difficulty,
      instructions: ex.instructions,
    });
  };

  return (
    <section aria-labelledby="my-exercises-heading" className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono-tabular text-[#d4a03a]">
            {member.memberCode} · Personal Workout Routine
          </p>
          <h1
            id="my-exercises-heading"
            className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight"
          >
            My Exercises
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a6b0] mt-0.5">
            Track your daily completion separately under your Member ID and browse every muscle category.
          </p>
        </div>
        {dayExercises.length > 0 && (
          <div className="text-left sm:text-right shrink-0">
            <p className="font-mono-tabular text-lg font-bold text-white">
              {completedCount} / {dayExercises.length} done
            </p>
            <p className="text-[11px] text-[#707582]">
              {selectedDay} · ~{estimatedMinutes} min
            </p>
          </div>
        )}
      </div>

      {/* Weekly Workout Schedule Card */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#d4a03a]" />
            <h2 className="text-base font-semibold text-white">Weekly Workout Schedule</h2>
          </div>
          <span className="text-xs text-[#d4a03a] font-medium">
            {selectedDay}: {selectedDayFocus}
          </span>
        </div>

        {/* Scrollable 7-Day Picker with muscle group labels */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {DAYS_OF_WEEK.map((day) => {
            const active = selectedDay === day;
            const isToday = day === getTodayDayOfWeek();
            const matchedDay = memberPlan?.days.find(
              (d) => (d.dayOfWeek && d.dayOfWeek === day) || d.dayLabel === day
            );
            const focusLabel = matchedDay?.focus || DEFAULT_WEEKLY_FOCUS[day];
            const exList = matchedDay?.exercises || [];
            const dayDone = exList.filter((ex, idx) =>
              isExerciseCompletedForMember(member.memberCode, day, getExerciseProgressKey(ex, idx))
            ).length;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`min-h-[60px] rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 border ${
                  active
                    ? 'bg-[#dc2626] border-[#dc2626] text-white'
                    : 'border-white/[0.08] bg-[#0a0a0c] text-[#a1a6b0] hover:border-white/20 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold">{day.slice(0, 3)}</span>
                  {isToday && (
                    <span
                      className={`text-[10px] font-medium ${
                        active ? 'text-white/90' : 'text-[#d4a03a]'
                      }`}
                    >
                      Today
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] truncate ${
                    active ? 'text-white/90' : 'text-[#d1d5db]'
                  }`}
                >
                  {focusLabel}
                </span>
                {exList.length > 0 && (
                  <span
                    className={`font-mono-tabular text-[10px] ${
                      active ? 'text-white/80' : dayDone === exList.length ? 'text-emerald-400' : 'text-[#707582]'
                    }`}
                  >
                    {dayDone}/{exList.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Daily Progress Bar */}
        {dayExercises.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#a1a6b0]">
                {selectedDay} progress · saved for{' '}
                <span className="font-mono-tabular text-[#d4a03a]">{member.memberCode}</span>
              </span>
              <span className="font-mono-tabular text-white font-semibold">
                {Math.round((completedCount / dayExercises.length) * 100)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  completedCount === dayExercises.length ? 'bg-emerald-500' : 'bg-[#d4a03a]'
                }`}
                style={{width: `${Math.round((completedCount / dayExercises.length) * 100)}%`}}
              />
            </div>
          </div>
        )}

        {/* Day's Exercise Cards */}
        {dayExercises.length === 0 ? (
          <div className="py-10 text-center space-y-2 border-t border-white/[0.06]">
            <Dumbbell className="h-8 w-8 text-[#707582] mx-auto" />
            <p className="text-base font-semibold text-white">
              {selectedDayFocus === 'Rest Day' ? 'Rest Day & Active Recovery' : `${selectedDayFocus} — Rest Day`}
            </p>
            <p className="text-xs text-[#a1a6b0] max-w-md mx-auto">
              No exercises assigned for {selectedDay}. Prioritize sleep, hydration, and light mobility, or browse the exercise library below.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {dayExercises.map((ex, idx) => {
              const exKey = getExerciseProgressKey(ex, idx);
              const isCompleted = isExerciseCompletedForMember(member.memberCode, selectedDay, exKey);
              const checkboxId = `ex-done-${member.memberCode}-${selectedDay}-${idx}`;
              return (
                <div
                  key={exKey}
                  className={`group rounded-xl border overflow-hidden flex flex-col transition-colors ${
                    isCompleted
                      ? 'border-emerald-500/40 bg-[#0d1411]'
                      : 'border-white/[0.08] bg-[#0c0d10]'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full">
                    <ExerciseVisual
                      imageUrl={ex.imageUrl}
                      category={ex.category}
                      alt={ex.exerciseName}
                      className="h-full w-full"
                    />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#d4a03a]">
                        {ex.category || selectedDayFocus}
                      </span>
                      {isCompleted && (
                        <span className="text-[11px] font-semibold text-emerald-400">Completed</span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h4
                          className={`text-sm font-semibold leading-snug ${
                            isCompleted ? 'text-[#8b93a1] line-through' : 'text-white'
                          }`}
                        >
                          {ex.exerciseName}
                        </h4>
                        <label
                          htmlFor={checkboxId}
                          className={`shrink-0 inline-flex items-center justify-center h-9 w-9 rounded-lg border cursor-pointer transition-colors ${
                            isCompleted
                              ? 'bg-emerald-600 border-emerald-400 text-white'
                              : 'bg-[#15171c] border-white/20 text-transparent hover:border-[#d4a03a]'
                          }`}
                          title={isCompleted ? 'Mark incomplete' : 'Mark completed'}
                        >
                          <input
                            id={checkboxId}
                            type="checkbox"
                            checked={isCompleted}
                            onChange={() =>
                              toggleMemberExerciseComplete(member.memberCode, selectedDay, exKey)
                            }
                            className="sr-only"
                            aria-label={`Mark ${ex.exerciseName} as completed`}
                          />
                          <Check className="h-4 w-4 stroke-[3]" />
                        </label>
                      </div>

                      <div className="mt-2.5 grid grid-cols-3 gap-2 text-center border-y border-white/[0.06] py-2">
                        <div>
                          <p className="text-[10px] text-[#707582]">Sets</p>
                          <p className="font-mono-tabular text-xs font-semibold text-white">{ex.sets}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#707582]">Reps</p>
                          <p className="font-mono-tabular text-xs font-semibold text-white">{ex.reps}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#707582]">Rest</p>
                          <p className="font-mono-tabular text-xs font-semibold text-[#d4a03a]">{ex.rest}</p>
                        </div>
                      </div>
                      {ex.instructions && (
                        <p className="mt-2.5 text-xs text-[#a1a6b0] leading-relaxed line-clamp-2">
                          {ex.instructions}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() =>
                          toggleMemberExerciseComplete(member.memberCode, selectedDay, exKey)
                        }
                        className={`text-xs font-medium cursor-pointer transition-colors ${
                          isCompleted
                            ? 'text-emerald-400 hover:text-emerald-300'
                            : 'text-[#d1d5db] hover:text-white'
                        }`}
                      >
                        {isCompleted ? 'Completed' : 'Mark complete'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDetailExercise({
                            name: ex.exerciseName,
                            category: ex.category || 'Chest Workout',
                            imageUrl: ex.imageUrl,
                            sets: ex.sets,
                            reps: ex.reps,
                            rest: ex.rest,
                            instructions:
                              ex.instructions || 'Perform each repetition smoothly with controlled tempo and proper breathing.',
                            notes: ex.notes,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#d4a03a] hover:text-[#e5b85a] cursor-pointer"
                      >
                        <span>Instructions</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Exercise Categories Library */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h3 className="text-base font-semibold text-white">Browse Exercise Categories</h3>
          <span className="text-xs text-[#707582] font-mono-tabular">
            {libraryExercises.length} {libraryExercises.length === 1 ? 'exercise' : 'exercises'}
          </span>
        </div>

        {/* Interactive 8-Category Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {(['All', ...EXERCISE_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#d4a03a] text-[#0a0a0c]'
                    : 'border border-white/[0.08] bg-[#121316] text-[#a1a6b0] hover:border-white/20 hover:text-white'
                }`}
              >
                {cat === 'All' ? 'All Categories' : cat}{' '}
                <span className={`font-mono-tabular ml-1 ${active ? 'text-[#0a0a0c]/75' : 'text-[#707582]'}`}>
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Modern Responsive Exercise Cards Grid */}
        {libraryExercises.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#121316] py-10 text-center text-sm text-[#707582]">
            No exercises added to {selectedCategory} yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {libraryExercises.map((ex) => (
              <article
                key={ex.id}
                className="group rounded-2xl border border-white/[0.08] bg-[#121316] overflow-hidden flex flex-col hover:border-white/20 transition-colors"
              >
                <div className="relative aspect-[4/3] w-full">
                  <ExerciseVisual
                    imageUrl={ex.imageUrl}
                    category={ex.category}
                    alt={ex.name}
                    className="h-full w-full"
                  />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#d4a03a]">{ex.category}</span>
                    <span className="text-[#e5e7eb]">{ex.difficulty}</span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-white leading-snug">{ex.name}</h4>
                    <p className="text-[11px] text-[#707582] mt-0.5">
                      {ex.muscleGroup} · {ex.equipment}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#d1d5db] border-y border-white/[0.06] py-2">
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Layers className="h-3.5 w-3.5 text-[#dc2626]" />
                        {ex.defaultSets} sets
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Repeat className="h-3.5 w-3.5 text-[#d4a03a]" />
                        {ex.defaultReps}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Clock className="h-3.5 w-3.5 text-[#a1a6b0]" />
                        {ex.defaultRest}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs text-[#a1a6b0] leading-relaxed line-clamp-2">
                      {ex.instructions}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLibraryDetail(ex)}
                    className="w-full min-h-[40px] rounded-lg border border-white/10 bg-[#181a1f] px-3 py-2 text-xs font-medium text-white hover:border-[#d4a03a]/50 hover:bg-[#20232b] transition-colors cursor-pointer"
                  >
                    View Instructions
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Exercise Detail Modal */}
      {detailExercise && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setDetailExercise(null)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#121316]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] w-full">
              <ExerciseVisual
                imageUrl={detailExercise.imageUrl}
                category={detailExercise.category}
                alt={detailExercise.name}
                className="h-full w-full"
              />
              <button
                type="button"
                onClick={() => setDetailExercise(null)}
                aria-label="Close exercise details"
                className="absolute top-3 right-3 h-9 w-9 rounded-lg bg-black/70 border border-white/15 flex items-center justify-center text-white hover:bg-black cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-3 left-4">
                <p className="text-xs font-medium text-[#d4a03a]">{detailExercise.category}</p>
                <h3 className="font-display text-2xl font-bold text-white leading-tight">
                  {detailExercise.name}
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center rounded-xl border border-white/[0.08] bg-[#0a0a0c] p-3">
                <div>
                  <p className="text-[11px] text-[#707582]">Sets</p>
                  <p className="mt-0.5 font-mono-tabular text-base font-semibold text-white">
                    {detailExercise.sets}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#707582]">Reps</p>
                  <p className="mt-0.5 font-mono-tabular text-base font-semibold text-white">
                    {detailExercise.reps}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#707582]">Rest</p>
                  <p className="mt-0.5 font-mono-tabular text-base font-semibold text-[#d4a03a]">
                    {detailExercise.rest}
                  </p>
                </div>
              </div>

              {(detailExercise.equipment || detailExercise.difficulty) && (
                <p className="text-xs text-[#a1a6b0]">
                  {detailExercise.equipment && <span>Equipment: {detailExercise.equipment}</span>}
                  {detailExercise.equipment && detailExercise.difficulty && ' · '}
                  {detailExercise.difficulty && <span>Level: {detailExercise.difficulty}</span>}
                </p>
              )}

              <div>
                <h4 className="text-xs font-semibold text-white mb-1.5">How to Perform</h4>
                <p className="text-sm text-[#d1d5db] leading-relaxed">
                  {detailExercise.instructions}
                </p>
              </div>

              {detailExercise.notes && (
                <div className="rounded-lg border border-[#d4a03a]/30 bg-[#1a160c] p-3 text-xs text-[#e5c97a]">
                  Coach Note: {detailExercise.notes}
                </div>
              )}

              <button
                type="button"
                onClick={() => setDetailExercise(null)}
                className="w-full min-h-[44px] rounded-lg bg-[#dc2626] py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
