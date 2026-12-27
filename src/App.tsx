/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {GymProvider, useGym} from './context/GymContext';
import {AuthScreen} from './components/auth/AuthScreen';
import {AdminDashboard} from './components/admin/AdminDashboard';
import {TrainerDashboard} from './components/trainer/TrainerDashboard';
import {MemberDashboard} from './components/member/MemberDashboard';
import {OfflineIndicator} from './components/common/OfflineIndicator';
import {ToastContainer} from './components/common/ToastContainer';

const AppRouter: React.FC = () => {
  const {session} = useGym();

  if (!session) return <AuthScreen />;
  if (session.role === 'admin') return <AdminDashboard />;
  if (session.role === 'trainer') return <TrainerDashboard />;
  return <MemberDashboard />;
};

export default function App() {
  return (
    <GymProvider>
      <AppRouter />
      <ToastContainer />
      <OfflineIndicator />
    </GymProvider>
  );
}
