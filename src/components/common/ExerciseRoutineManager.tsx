import React, {useMemo, useState} from 'react';
import {Plus, Edit2, Trash2, Upload, X, CalendarDays, Layers, Repeat, Clock} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {ExerciseVisual} from './ExerciseVisual';
import {
  DAYS_OF_WEEK,
  EXERCISE_CATEGORIES,
  type DayOfWeek,
  type Exercise,
  type ExerciseCategory,
} from '../../types/gym';
import {readFileAsDataUrl, validateImageFile} from '../../lib/utils';

interface ExerciseRoutineManagerProps {
  mode: 'admin' | 'trainer';
  trainerId?: string;
}

export const ExerciseRoutineManager: React.FC<ExerciseRoutineManagerProps> = ({
  mode,
  trainerId,
}) => {
  const {
    state,
    saveExercise,
    deleteExercise,
    assignExerciseToMemberDay,
    removeExerciseFromMemberDay,
    notify,
  } = useGym();

  const [section, setSection] = useState<'library' | 'routines'>('library');
  const [catFilter, setCatFilter] = useState<'All' | ExerciseCategory>('All');
  const [showExModal, setShowExModal] = useState(false);

  const [exForm, setExForm] = useState<Omit<Exercise, 'id'> & {id?: string}>({
    name: '',
    category: 'Chest Workout',
    muscleGroup: 'Chest',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    defaultSets: '4',
    defaultReps: '8–10',
    defaultRest: '90s',
    imageUrl: '',
    instructions: '',
  });

  const manageableMembers = useMemo(() => {
    if (mode === 'admin') return state.members;
    return state.members.filter((m) => m.assignedTrainerId === trainerId);
  }, [state.members, mode, trainerId]);

  const [selectedMemberId, setSelectedMemberId] = useState(manageableMembers[0]?.id || '');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Monday');
  const [dayFocus, setDayFocus] = useState('');
  const [pickExId, setPickExId] = useState(state.exercises[0]?.id || '');
  const [assignSets, setAssignSets] = useState('4');
  const [assignReps, setAssignReps] = useState('10–12');
  const [assignRest, setAssignRest] = useState('60s');
  const [assignNotes, setAssignNotes] = useState('');

  const filteredExercises = useMemo(
    () =>
      state.exercises.filter((e) => (catFilter === 'All' ? true : e.category === catFilter)),
    [state.exercises, catFilter]
  );

  const activeMemberPlan = useMemo(
    () => state.workoutPlans.find((w) => w.memberId === selectedMemberId && w.isActive),
    [state.workoutPlans, selectedMemberId]
  );

  const openAdd = () => {
    setExForm({
      name: '',
      category: 'Chest Workout',
      muscleGroup: 'Chest',
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      defaultSets: '4',
      defaultReps: '8–10',
      defaultRest: '90s',
      imageUrl: '',
      instructions: '',
    });
    setShowExModal(true);
  };

  const openEdit = (ex: Exercise) => {
    setExForm({...ex});
    setShowExModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 4);
    if (err) {
      notify(err, 'error');
      return;
    }
    try {
      const url = await readFileAsDataUrl(file);
      setExForm((prev) => ({...prev, imageUrl: url}));
    } catch {
      notify('Could not read image file', 'error');
    }
  };

  const handleSaveExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exForm.name.trim()) return;
    saveExercise(exForm);
    setShowExModal(false);
  };

  const handlePickExerciseChange = (id: string) => {
    setPickExId(id);
    const found = state.exercises.find((e) => e.id === id);
    if (found) {
      setAssignSets(found.defaultSets);
      setAssignReps(found.defaultReps);
      setAssignRest(found.defaultRest);
      if (!dayFocus) setDayFocus(found.category);
    }
  };

  const handleAssignToRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = state.exercises.find((ex) => ex.id === pickExId);
    if (!chosen || !selectedMemberId) return;
    assignExerciseToMemberDay({
      memberId: selectedMemberId,
      trainerId: trainerId || state.trainers[0]?.id || 'tr-1',
      dayOfWeek: selectedDay,
      focus: dayFocus || chosen.category,
      exercise: {
        exerciseId: chosen.id,
        exerciseName: chosen.name,
        category: chosen.category,
        imageUrl: chosen.imageUrl,
        sets: assignSets.trim() || chosen.defaultSets,
        reps: assignReps.trim() || chosen.defaultReps,
        rest: assignRest.trim() || chosen.defaultRest,
        instructions: chosen.instructions,
        notes: assignNotes.trim() || undefined,
      },
    });
    setAssignNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            Exercises &amp; Daily Routines
          </h2>
          <p className="text-sm text-[#a1a6b0]">
            Add, edit, or delete exercises across all 8 categories and assign daily routines to individual members.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#121316] p-1 border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setSection('library')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                section === 'library' ? 'bg-[#22252e] text-white' : 'text-[#a1a6b0] hover:text-white'
              }`}
            >
              Exercise Library
            </button>
            <button
              type="button"
              onClick={() => setSection('routines')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                section === 'routines' ? 'bg-[#22252e] text-white' : 'text-[#a1a6b0] hover:text-white'
              }`}
            >
              Assign Daily Routines
            </button>
          </div>
          {section === 'library' && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#dc2626] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add Exercise
            </button>
          )}
        </div>
      </div>

      {section === 'library' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['All', ...EXERCISE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  catFilter === cat
                    ? 'bg-[#d4a03a] text-[#0a0a0c]'
                    : 'border border-white/[0.08] bg-[#121316] text-[#a1a6b0] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredExercises.map((ex) => (
              <div
                key={ex.id}
                className="rounded-2xl border border-white/[0.08] bg-[#121316] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full">
                  <ExerciseVisual
                    imageUrl={ex.imageUrl}
                    category={ex.category}
                    alt={ex.name}
                    className="h-full w-full"
                  />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(ex)}
                      aria-label={`Edit ${ex.name}`}
                      className="rounded-lg bg-black/70 border border-white/15 p-2 text-white hover:bg-black cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExercise(ex.id)}
                      aria-label={`Delete ${ex.name}`}
                      className="rounded-lg bg-black/70 border border-white/15 p-2 text-red-300 hover:bg-red-950/90 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="absolute bottom-2.5 left-3 text-xs font-medium text-[#d4a03a]">
                    {ex.category}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    <h3 className="text-base font-semibold text-white">{ex.name}</h3>
                    <p className="text-[11px] text-[#707582]">
                      {ex.muscleGroup} · {ex.equipment} · {ex.difficulty}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-[#d1d5db] border-y border-white/[0.06] py-1.5">
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Layers className="h-3 w-3 text-[#dc2626]" />
                        {ex.defaultSets} sets
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Repeat className="h-3 w-3 text-[#d4a03a]" />
                        {ex.defaultReps}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Clock className="h-3 w-3 text-[#a1a6b0]" />
                        {ex.defaultRest}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-[#a1a6b0] leading-relaxed line-clamp-2">
                    {ex.instructions}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Assign Exercise Form */}
          <form
            onSubmit={handleAssignToRoutine}
            className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#d4a03a]" />
              <h3 className="text-base font-semibold text-white">Assign Exercise to Member</h3>
            </div>

            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Select Member</label>
              <select
                required
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
              >
                {manageableMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.memberCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Day of Week</label>
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value as DayOfWeek)}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Day Focus (optional)</label>
                <input
                  value={dayFocus}
                  onChange={(e) => setDayFocus(e.target.value)}
                  placeholder="e.g. Chest & Triceps"
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Exercise from Library</label>
              <select
                required
                value={pickExId}
                onChange={(e) => handlePickExerciseChange(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
              >
                {state.exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    [{ex.category}] {ex.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Sets</label>
                <input
                  value={assignSets}
                  onChange={(e) => setAssignSets(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs font-mono-tabular text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Reps</label>
                <input
                  value={assignReps}
                  onChange={(e) => setAssignReps(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs font-mono-tabular text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Rest</label>
                <input
                  value={assignRest}
                  onChange={(e) => setAssignRest(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs font-mono-tabular text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Coach Note (optional)</label>
              <input
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="e.g. Keep tempo slow on descent"
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#dc2626] py-2.5 text-sm font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
            >
              Add to Member&apos;s {selectedDay} Routine
            </button>
          </form>

          {/* Member's Live Weekly Routine */}
          <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white">
                {manageableMembers.find((m) => m.id === selectedMemberId)?.fullName || 'Member'}
                &apos;s Weekly Routine
              </h3>
              <p className="text-xs text-[#707582]">
                {activeMemberPlan?.title || 'No routine assigned yet — add an exercise on the left.'}
              </p>
            </div>

            {!activeMemberPlan ? (
              <p className="py-8 text-center text-xs text-[#707582]">
                Select an exercise and day to build this member&apos;s routine.
              </p>
            ) : (
              <div className="space-y-4">
                {activeMemberPlan.days.map((day, dIdx) => (
                  <div
                    key={`${day.dayLabel}-${dIdx}`}
                    className="rounded-xl border border-white/[0.06] bg-[#0a0a0c] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#d4a03a]">
                        {day.dayOfWeek || day.dayLabel} — {day.focus}
                      </p>
                      <span className="text-xs font-mono-tabular text-[#707582]">
                        {day.exercises.length} exercises
                      </span>
                    </div>
                    {day.exercises.length === 0 ? (
                      <p className="text-xs text-[#707582]">Rest day</p>
                    ) : (
                      <div className="divide-y divide-white/[0.06] text-xs">
                        {day.exercises.map((ex, eIdx) => (
                          <div key={`${ex.exerciseName}-${eIdx}`} className="py-2 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-medium text-white truncate">{ex.exerciseName}</p>
                              <p className="text-[#a1a6b0] font-mono-tabular">
                                {ex.category || 'Routine'} · {ex.sets} × {ex.reps} · Rest {ex.rest}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeExerciseFromMemberDay(activeMemberPlan.id, dIdx, eIdx)}
                              aria-label={`Remove ${ex.exerciseName}`}
                              className="p-1.5 text-[#707582] hover:text-red-400 cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Exercise Modal */}
      {showExModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveExercise}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#121316] p-6 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-white">
                {exForm.id ? 'Edit Exercise' : 'Add New Exercise'}
              </h3>
              <button
                type="button"
                onClick={() => setShowExModal(false)}
                className="p-1.5 text-[#a1a6b0] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Exercise Name</label>
                <input
                  required
                  value={exForm.name}
                  onChange={(e) => setExForm({...exForm, name: e.target.value})}
                  placeholder="e.g. Incline Barbell Press"
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Category</label>
                <select
                  value={exForm.category}
                  onChange={(e) =>
                    setExForm({...exForm, category: e.target.value as ExerciseCategory})
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                >
                  {EXERCISE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Sets</label>
                <input
                  required
                  value={exForm.defaultSets}
                  onChange={(e) => setExForm({...exForm, defaultSets: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs font-mono-tabular text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Reps</label>
                <input
                  required
                  value={exForm.defaultReps}
                  onChange={(e) => setExForm({...exForm, defaultReps: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs font-mono-tabular text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d1d5db] mb-1">Rest Time</label>
                <input
                  required
                  value={exForm.defaultRest}
                  onChange={(e) => setExForm({...exForm, defaultRest: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs font-mono-tabular text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <input
                placeholder="Target Muscle"
                value={exForm.muscleGroup}
                onChange={(e) => setExForm({...exForm, muscleGroup: e.target.value})}
                className="rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs text-white"
              />
              <input
                placeholder="Equipment"
                value={exForm.equipment}
                onChange={(e) => setExForm({...exForm, equipment: e.target.value})}
                className="rounded-lg border border-white/10 bg-[#0a0a0c] px-2.5 py-2 text-xs text-white"
              />
              <select
                value={exForm.difficulty}
                onChange={(e) =>
                  setExForm({...exForm, difficulty: e.target.value as Exercise['difficulty']})
                }
                className="rounded-lg border border-white/10 bg-[#0a0a0c] px-2 py-2 text-xs text-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">
                Custom Exercise Image (optional — uses category visual if blank)
              </label>
              <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#0a0a0c] px-3.5 py-2 text-xs text-[#d1d5db] hover:border-[#d4a03a]/60 cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-[#d4a03a]" />
                {exForm.imageUrl ? 'Replace Image' : 'Upload PNG / JPG / WebP'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs text-[#d1d5db] mb-1">Short Instructions</label>
              <textarea
                required
                rows={3}
                value={exForm.instructions}
                onChange={(e) => setExForm({...exForm, instructions: e.target.value})}
                placeholder="Step-by-step form cues for performing this exercise safely."
                className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-xs text-white focus:border-[#dc2626] focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExModal(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs text-[#d1d5db] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
              >
                Save Exercise
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
