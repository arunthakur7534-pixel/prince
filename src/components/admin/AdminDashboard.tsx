import React, {useState} from 'react';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  CreditCard,
  QrCode,
  FileBarChart2,
  Settings,
  LogOut,
  Menu,
  X,
  ClipboardList,
  BookOpen,
} from 'lucide-react';
import {useGym} from '../../context/GymContext';
import {GymLogo} from '../common/GymLogo';
import {PWAInstallButton} from '../common/PWAInstallButton';
import {ExerciseRoutineManager} from '../common/ExerciseRoutineManager';
import {AdminOverview} from './AdminOverview';
import {AdminMembers} from './AdminMembers';
import {AdminTrainers, AdminPlans} from './AdminTrainersPlans';
import {AdminPayments} from './AdminPayments';
import {AdminAttendance} from './AdminAttendance';
import {AdminReports} from './AdminReports';
import {AdminSettings} from './AdminSettings';

const NAV_ITEMS = [
  {id: 'overview', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'members', label: 'Members', icon: Users},
  {id: 'trainers', label: 'Trainers', icon: Dumbbell},
  {id: 'plans', label: 'Plans', icon: ClipboardList},
  {id: 'exercises', label: 'Exercises & Routines', icon: BookOpen},
  {id: 'payments', label: 'Payments', icon: CreditCard},
  {id: 'attendance', label: 'QR Attendance', icon: QrCode},
  {id: 'reports', label: 'Reports & CSV', icon: FileBarChart2},
  {id: 'settings', label: 'Gym Settings', icon: Settings},
];

export const AdminDashboard: React.FC = () => {
  const {state, session, logout} = useGym();
  const [activeTab, setActiveTab] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const pendingCount = state.payments.filter((p) => p.status === 'pending').length;
  const activeLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Dashboard';

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#f4f4f6] flex">
      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[248px] shrink-0 bg-[#101114] border-r border-white/[0.08] flex flex-col justify-between transition-transform duration-200 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0">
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
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#dc2626] text-white'
                      : 'text-[#a1a6b0] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'payments' && pendingCount > 0 && (
                    <span
                      className={`font-mono-tabular text-xs font-semibold ${
                        isActive ? 'text-white' : 'text-amber-400'
                      }`}
                    >
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="text-xs">
            <p className="font-medium text-white truncate">{session?.name}</p>
            <p className="text-[#707582] truncate">
              Owner / Admin · {session?.mode === 'supabase' ? 'Supabase' : 'Demo Preview'}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#181a1f] py-2 text-xs font-medium text-[#d1d5db] hover:text-white hover:bg-[#22252c] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b border-white/[0.08] bg-[#0a0a0c]/95 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#a1a6b0] hover:bg-white/5 hover:text-white cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-[#a1a6b0] whitespace-nowrap truncate">
              Admin <span className="mx-1.5 text-[#707582]">/</span>
              <span className="text-white">{activeLabel}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {session?.mode === 'demo' && (
              <span className="hidden sm:inline text-xs font-medium text-[#d4a03a] whitespace-nowrap">
                Demo Preview Mode
              </span>
            )}
            <PWAInstallButton compact />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && <AdminOverview onNavigate={setActiveTab} />}
          {activeTab === 'members' && <AdminMembers />}
          {activeTab === 'trainers' && <AdminTrainers />}
          {activeTab === 'plans' && <AdminPlans />}
          {activeTab === 'exercises' && <ExerciseRoutineManager mode="admin" />}
          {activeTab === 'payments' && <AdminPayments />}
          {activeTab === 'attendance' && <AdminAttendance />}
          {activeTab === 'reports' && <AdminReports />}
          {activeTab === 'settings' && <AdminSettings />}
        </main>
      </div>
    </div>
  );
};
