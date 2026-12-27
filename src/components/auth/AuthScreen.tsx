import React, {useState} from 'react';
import {
  ShieldCheck,
  Dumbbell,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Clock,
  MapPin,
  Phone,
} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {GymLogo} from '../common/GymLogo';
import {PWAInstallButton} from '../common/PWAInstallButton';
import {formatINR} from '../../lib/utils';

export const AuthScreen: React.FC = () => {
  const {state, isSupabaseReady, loginDemo, loginWithEmail, registerMember} = useGym();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [fitnessGoal, setFitnessGoal] = useState('Muscle Gain & Strength');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await loginWithEmail(email, password);
    setSubmitting(false);
    if (!res.ok) setError(res.error || 'Could not sign in.');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await registerMember({
      fullName,
      email,
      phone,
      password,
      gender,
      fitnessGoal,
    });
    setSubmitting(false);
    if (!res.ok) setError(res.error || 'Could not register.');
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#f4f4f6] flex flex-col">
      {/* Clean 3-zone header */}
      <header className="flex items-center justify-between gap-6 px-5 sm:px-8 h-16 border-b border-white/[0.08] bg-[#0a0a0c]/95 sticky top-0 z-20 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <GymLogo src={state.settings.logoUrl} size="xs" />
          <span className="font-display text-xl font-bold tracking-wide text-white whitespace-nowrap shrink-0">
            {state.settings.gymName}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode(mode === 'login' ? 'register' : 'login');
            }}
            className="text-sm font-medium text-[#d4a03a] hover:text-[#e5b85a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mode === 'login' ? 'New Member?' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Main 2-column balanced desktop split */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left: Official Gym Identity & Plans Preview */}
        <section className="lg:col-span-6 flex flex-col justify-between gap-8 rounded-2xl border border-white/[0.08] bg-[#121316] p-7 sm:p-10">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <GymLogo src={state.settings.logoUrl} size="xl" />
              <div className="space-y-2">
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-none text-balance">
                  {state.settings.gymName}
                </h1>
                <p className="text-sm font-medium text-[#d4a03a]">
                  {state.settings.tagline}
                </p>
                <p className="text-xs text-[#a1a6b0] leading-relaxed max-w-md">
                  Unified member check-in, manual UPI payment verification, trainer workout &amp; diet planning, and Excel-ready reporting.
                </p>
              </div>
            </div>

            {/* Membership Plans summary */}
            <div className="mt-8 pt-6 border-t border-white/[0.08]">
              <h2 className="text-xs font-medium text-[#a1a6b0] mb-4">
                Membership Plans · Activated after Admin payment approval
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {state.plans
                  .filter((p) => p.isActive)
                  .slice(0, 4)
                  .map((plan) => (
                    <div
                      key={plan.id}
                      className={`rounded-xl border p-3.5 ${
                        plan.isPopular
                          ? 'border-[#d4a03a]/50 bg-[#1a1710]'
                          : 'border-white/[0.07] bg-[#0e0f12]'
                      }`}
                    >
                      <p className="text-xs font-medium text-[#d1d5db] truncate">{plan.name}</p>
                      <p className="mt-1 font-mono-tabular text-lg font-semibold text-white">
                        {formatINR(plan.priceInr)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#707582]">
                        {plan.durationDays} days
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-white/[0.08] space-y-2 text-xs text-[#a1a6b0]">
            <div className="flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-[#d4a03a] shrink-0 mt-0.5" />
              <span>{state.settings.openingHours}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[#d4a03a] shrink-0 mt-0.5" />
              <span>{state.settings.gymAddress}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-[#d4a03a] shrink-0" />
              <span className="font-mono-tabular">{state.settings.ownerMobile}</span>
            </div>
          </div>
        </section>

        {/* Right: Auth Card + Clearly Labeled Demo Preview Access */}
        <section className="lg:col-span-6 flex flex-col gap-5">
          <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-6 sm:p-8 flex-1">
            {/* Segmented Mode Toggle */}
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0a0a0c] p-1 border border-white/[0.06] mb-6">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
                className={`rounded-md py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#1f222a] text-white'
                    : 'text-[#a1a6b0] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('register');
                }}
                className={`rounded-md py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#1f222a] text-white'
                    : 'text-[#a1a6b0] hover:text-white'
                }`}
              >
                Member Registration
              </button>
            </div>

            <div className="mb-5">
              <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                {mode === 'login' ? 'Sign In to Your Account' : 'Create Member Account'}
              </h2>
              <p className="mt-1 text-xs text-[#a1a6b0]">
                {isSupabaseReady
                  ? 'Connected to Supabase Auth.'
                  : 'Preview mode active — connect Supabase in .env to enable live cloud authentication.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="login-email">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="login-password">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 pr-10 text-sm text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#707582] hover:text-white cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#dc2626] py-3 text-sm font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Signing In...' : 'Sign In'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="reg-name">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Rahul Verma"
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="reg-phone">
                      Mobile Number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm font-mono-tabular text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="reg-email">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="member@example.com"
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="reg-gender">
                      Gender
                    </label>
                    <select
                      id="reg-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="reg-goal">
                      Primary Goal
                    </label>
                    <input
                      id="reg-goal"
                      type="text"
                      value={fitnessGoal}
                      onChange={(e) => setFitnessGoal(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d1d5db] mb-1.5" htmlFor="reg-pass">
                    Password (min 6 chars)
                  </label>
                  <input
                    id="reg-pass"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a secure password"
                    className="w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#dc2626] py-3 text-sm font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Creating Account...' : 'Register & Get Member ID'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* Clearly Labeled Demo Preview Role Switcher */}
            <div className="mt-7 pt-6 border-t border-white/[0.08]">
              <p className="text-xs font-medium text-[#d4a03a]">
                UI Preview Mode — Explore Dashboards with Demo Data
              </p>
              <p className="mt-1 text-[11px] text-[#707582] mb-3.5">
                These buttons open local browser previews only. They are not real Supabase authentication or live payments.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => loginDemo('admin')}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#181a1f] px-3.5 py-3 text-left hover:border-[#dc2626]/60 hover:bg-[#1e2027] transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-[#dc2626] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Owner / Admin</p>
                    <p className="text-[11px] text-[#707582] truncate">Full control</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => loginDemo('trainer')}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#181a1f] px-3.5 py-3 text-left hover:border-[#d4a03a]/60 hover:bg-[#1e2027] transition-colors cursor-pointer"
                >
                  <Dumbbell className="h-4 w-4 text-[#d4a03a] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Trainer</p>
                    <p className="text-[11px] text-[#707582] truncate">Vikram Singh</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => loginDemo('member')}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#181a1f] px-3.5 py-3 text-left hover:border-emerald-500/60 hover:bg-[#1e2027] transition-colors cursor-pointer"
                >
                  <User className="h-4 w-4 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Member</p>
                    <p className="text-[11px] text-[#707582] truncate">Rahul Verma</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
