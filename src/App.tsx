import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { AuthScreen } from './components/layout/AuthScreen';
import { Dashboard } from './pages/Dashboard';
import { AdultPatients } from './pages/AdultPatients';
import { AdultAssessment } from './pages/AdultAssessment';
import { AdultPrediction } from './pages/AdultPrediction';
import { AdultProgress } from './pages/AdultProgress';
import { NeonatalPatients } from './pages/NeonatalPatients';
import { NeonatalAssessment } from './pages/NeonatalAssessment';
import { NeonatalPrediction } from './pages/NeonatalPrediction';
import { Explainability } from './pages/Explainability';
import { SmartScanner } from './pages/SmartScanner';
import { MissingTests } from './pages/MissingTests';
import { ClinicalComparison } from './pages/ClinicalComparison';
import { HealthTimeline } from './pages/HealthTimeline';
import { PriorityBoard } from './pages/PriorityBoard';
import { MortalityAnalysis } from './pages/MortalityAnalysis';
import { PatientPassport } from './pages/PatientPassport';
import { Treatments } from './pages/Treatments';
import { FollowUps } from './pages/FollowUps';
import { ResearchAnalytics } from './pages/ResearchAnalytics';
import { Reports } from './pages/Reports';
import { Notifications } from './pages/Notifications';
import { AdminUsers } from './pages/AdminUsers';
import { Settings } from './pages/Settings';
import { UserRole } from './types/clinical';

const Guard: React.FC<{ allow?: UserRole[]; children: React.ReactElement }> = ({ allow, children }) => {
  const { currentUser } = useApp();
  if (!allow || (currentUser && allow.includes(currentUser.role))) return children;
  return <Navigate to="/dashboard" replace />;
};

const CLINICAL: UserRole[] = ['admin', 'doctor', 'nurse'];

export default function App() {
  const { currentUser } = useApp();
  if (!currentUser) return <AuthScreen />;

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Adult Jaundice (Primary 75%) */}
        <Route path="/adult/patients" element={<Guard allow={CLINICAL}><AdultPatients /></Guard>} />
        <Route path="/adult/assessment" element={<Guard allow={CLINICAL}><AdultAssessment /></Guard>} />
        <Route path="/adult/prediction" element={<Guard allow={['admin', 'doctor']}><AdultPrediction /></Guard>} />
        <Route path="/adult/progress" element={<Guard allow={CLINICAL}><AdultProgress /></Guard>} />
        <Route path="/adult/mortality" element={<MortalityAnalysis defaultTab="adult" />} />

        {/* Neonatal Jaundice (Secondary 25%) */}
        <Route path="/neonatal/patients" element={<Guard allow={CLINICAL}><NeonatalPatients /></Guard>} />
        <Route path="/neonatal/assessment" element={<Guard allow={CLINICAL}><NeonatalAssessment /></Guard>} />
        <Route path="/neonatal/prediction" element={<Guard allow={['admin', 'doctor']}><NeonatalPrediction /></Guard>} />
        <Route path="/neonatal/mortality" element={<MortalityAnalysis defaultTab="neonatal" />} />

        {/* Intelligence Center */}
        <Route path="/intelligence/explainability" element={<Explainability />} />
        <Route path="/intelligence/scanner" element={<Guard allow={CLINICAL}><SmartScanner /></Guard>} />
        <Route path="/intelligence/missing-tests" element={<Guard allow={CLINICAL}><MissingTests /></Guard>} />
        <Route path="/intelligence/comparison" element={<Guard allow={CLINICAL}><ClinicalComparison /></Guard>} />
        <Route path="/intelligence/timeline" element={<Guard allow={CLINICAL}><HealthTimeline /></Guard>} />
        <Route path="/intelligence/priority-board" element={<Guard allow={CLINICAL}><PriorityBoard /></Guard>} />

        {/* Patient Care */}
        <Route path="/care/passport" element={<Guard allow={CLINICAL}><PatientPassport /></Guard>} />
        <Route path="/care/treatments" element={<Guard allow={CLINICAL}><Treatments /></Guard>} />
        <Route path="/care/follow-ups" element={<Guard allow={CLINICAL}><FollowUps /></Guard>} />

        {/* Research & System */}
        <Route path="/research/mortality" element={<MortalityAnalysis defaultTab="adult" />} />
        <Route path="/research/analytics" element={<ResearchAnalytics />} />
        <Route path="/reports" element={<Guard allow={CLINICAL}><Reports /></Guard>} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/admin/users" element={<Guard allow={['admin']}><AdminUsers /></Guard>} />
        <Route path="/settings" element={<Settings />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppLayout>
  );
}
