import React, { useState } from 'react';
import { Activity, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types/clinical';

export const AuthScreen: React.FC = () => {
  const { login, loginAsRole, registerUser } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('doctor@jaundicecare.org');
  const [password, setPassword] = useState('demo');
  const [role, setRole] = useState<UserRole>('doctor');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok) setError(res.error ?? 'Sign in failed');
    } else {
      if (!fullName.trim()) {
        setError('Full name is required.');
        return;
      }
      const res = registerUser(fullName, email, password, role);
      if (!res.ok) setError(res.error ?? 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex flex-col lg:flex-row">
      {/* Clinical identity column */}
      <div className="lg:w-[44%] bg-[#0F2942] text-white p-8 lg:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#0D7377] flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-[15px] font-semibold tracking-tight">JAUNDICE CARE AI</p>
              <p className="text-[11px] text-slate-300">Clinical Risk Prediction &amp; Mortality Analysis</p>
            </div>
          </div>
          <h1 className="text-[26px] font-semibold leading-snug mt-12 max-w-md">
            Structured decision-support for adult and neonatal jaundice monitoring.
          </h1>
          <ul className="mt-8 space-y-3 text-[13px] text-slate-200 max-w-md">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#5EEAD4] mt-0.5 shrink-0" />
              <span>Separate Adult (75% primary) and Neonatal (25% secondary) clinical records, assessments, and prediction models.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#5EEAD4] mt-0.5 shrink-0" />
              <span>Smart OCR report scanner with mandatory clinician verification before saving lab values.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#5EEAD4] mt-0.5 shrink-0" />
              <span>Role-based access isolating identifiable patient records from anonymized research analytics.</span>
            </li>
          </ul>
        </div>
        <p className="text-[11px] text-slate-400 mt-10">
          Prototype for academic &amp; clinical research demonstration. Not a substitute for professional medical diagnosis.
        </p>
      </div>

      {/* Form column */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-lg p-6">
          <div className="flex border-b border-[#E2E8F0] mb-5">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`pb-2.5 px-3 text-[13px] font-semibold border-b-2 transition-colors ${
                mode === 'login' ? 'border-[#0D7377] text-[#0F2942]' : 'border-transparent text-[#475569]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`pb-2.5 px-3 text-[13px] font-semibold border-b-2 transition-colors ${
                mode === 'register' ? 'border-[#0D7377] text-[#0F2942]' : 'border-transparent text-[#475569]'
              }`}
            >
              Register Staff
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-medium text-[#0F2942] mb-1">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md text-[13px] focus:outline-none focus:border-[#0D7377]"
                  placeholder="Dr. Vanisha S."
                />
              </div>
            )}
            <div>
              <label className="block text-[12px] font-medium text-[#0F2942] mb-1">Hospital Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md text-[13px] focus:outline-none focus:border-[#0D7377]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#0F2942] mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md text-[13px] focus:outline-none focus:border-[#0D7377]"
              />
            </div>
            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-medium text-[#0F2942] mb-1">Clinical Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md text-[13px] bg-white focus:outline-none focus:border-[#0D7377]"
                >
                  <option value="doctor">Doctor</option>
                  <option value="nurse">Nurse</option>
                  <option value="research_analyst">Research Analyst (Anonymized Access)</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            )}

            {error && <p className="text-[12px] text-[#B91C1C] bg-red-50 border border-red-200 rounded px-2.5 py-1.5">{error}</p>}

            <button
              type="submit"
              className="w-full py-2 rounded-md bg-[#0D7377] hover:bg-[#09585B] text-white text-[13px] font-semibold transition-colors"
            >
              {mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#475569] mb-2">
              Quick Demo Role Sign-In
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['doctor', 'Doctor'],
                  ['nurse', 'Nurse'],
                  ['admin', 'Administrator'],
                  ['research_analyst', 'Research Analyst'],
                ] as const
              ).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => loginAsRole(r)}
                  className="px-2.5 py-1.5 text-[12px] font-medium border border-[#E2E8F0] rounded-md text-[#0F2942] hover:bg-[#F6F8FA] text-left"
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[10.5px] text-[#64748B] mt-2">
              All seeded demo emails use password <code className="font-mono">demo</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
