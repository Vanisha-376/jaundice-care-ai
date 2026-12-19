import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdultLabRecord,
  AdultPatient,
  AppNotification,
  AppSettings,
  AppUser,
  AuditLog,
  ClinicalAlert,
  FollowUpRecord,
  Hospital,
  NeonatalMeasurement,
  NeonatalPatient,
  PatientOutcome,
  PredictionRecord,
  TreatmentRecord,
  UserRole,
} from '../types/clinical';
import { buildSeedData } from '../lib/seedData';

const STORAGE_KEY = 'jaundice_care_ai_store_v1';
const USER_KEY = 'jaundice_care_ai_active_user_v1';

interface StoreState {
  hospitals: Hospital[];
  users: AppUser[];
  adultPatients: AdultPatient[];
  adultLabs: AdultLabRecord[];
  neonatalPatients: NeonatalPatient[];
  neonatalMeasurements: NeonatalMeasurement[];
  predictions: PredictionRecord[];
  treatments: TreatmentRecord[];
  followUps: FollowUpRecord[];
  outcomes: PatientOutcome[];
  alerts: ClinicalAlert[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  settings: AppSettings;
}

const DEFAULT_SETTINGS: AppSettings = {
  mlApiUrl: (import.meta.env.VITE_ML_API_URL as string) || 'http://localhost:8000',
  defaultHospitalId: 'hosp-1',
  dataFilterMode: 'all',
  bilirubinAlertThreshold: 5.0,
  inrAlertThreshold: 1.5,
};

function loadInitialStore(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.adultPatients)) return parsed;
    }
  } catch {
    // ignore corrupt cache
  }
  return { ...buildSeedData(), settings: DEFAULT_SETTINGS };
}

interface AppContextValue extends StoreState {
  currentUser: AppUser | null;
  globalSearch: string;
  setGlobalSearch: (s: string) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  loginAsRole: (role: UserRole) => void;
  registerUser: (fullName: string, email: string, password: string, role: UserRole) => { ok: boolean; error?: string };
  logout: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetDemoData: () => void;

  // Adult CRUD
  addAdultPatient: (p: Omit<AdultPatient, 'id' | 'patientCode' | 'createdAt'>) => AdultPatient;
  updateAdultPatient: (id: string, patch: Partial<AdultPatient>) => void;
  deleteAdultPatient: (id: string) => void;
  addAdultLab: (lab: Omit<AdultLabRecord, 'id' | 'enteredBy'>) => AdultLabRecord;
  deleteAdultLab: (id: string) => void;

  // Neonatal CRUD
  addNeonatalPatient: (b: Omit<NeonatalPatient, 'id' | 'babyCode' | 'createdAt'>) => NeonatalPatient;
  updateNeonatalPatient: (id: string, patch: Partial<NeonatalPatient>) => void;
  deleteNeonatalPatient: (id: string) => void;
  addNeonatalMeasurement: (m: Omit<NeonatalMeasurement, 'id' | 'enteredBy'>) => NeonatalMeasurement;

  // Predictions / Treatments / Follow-ups / Outcomes / Alerts
  savePrediction: (pred: Omit<PredictionRecord, 'id' | 'createdAt' | 'createdBy'>) => PredictionRecord;
  addTreatment: (t: Omit<TreatmentRecord, 'id' | 'recordedBy'>) => void;
  updateTreatment: (id: string, patch: Partial<TreatmentRecord>) => void;
  addFollowUp: (f: Omit<FollowUpRecord, 'id' | 'createdBy'>) => void;
  updateFollowUp: (id: string, patch: Partial<FollowUpRecord>) => void;
  recordOutcome: (o: Omit<PatientOutcome, 'id' | 'recordedBy'>) => void;
  updateAlert: (id: string, patch: Partial<ClinicalAlert>) => void;

  // Notifications / Admin
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateUserRole: (userId: string, role: UserRole) => void;
  toggleUserActive: (userId: string) => void;
  addHospital: (h: Omit<Hospital, 'id'>) => void;
  hospitalName: (id: string) => string;
  latestRiskForPatient: (type: 'adult' | 'neonatal', id: string) => PredictionRecord | undefined;
}

const AppContext = createContext<AppContextValue | null>(null);
const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<StoreState>(loadInitialStore);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }, [store]);

  useEffect(() => {
    if (currentUser) localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
    else localStorage.removeItem(USER_KEY);
  }, [currentUser]);

  const appendAuditAndNotify = (
    prev: StoreState,
    audit: { action: string; tableName: string; recordId: string; summary: string },
    notif?: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>
  ) => {
    const newAudit: AuditLog = {
      id: uid('aud'),
      userId: currentUser?.id ?? 'system',
      userName: currentUser?.fullName ?? 'System',
      ...audit,
      createdAt: new Date().toISOString(),
    };
    const notifications = notif
      ? [
          {
            id: uid('not'),
            ...notif,
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ]
      : prev.notifications;
    return { auditLogs: [newAudit, ...prev.auditLogs].slice(0, 200), notifications };
  };

  const login = (email: string, password: string) => {
    const found = store.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.isActive
    );
    if (!found) return { ok: false, error: 'Account not found or deactivated.' };
    if (found.password && found.password !== password) {
      return { ok: false, error: 'Incorrect password.' };
    }
    setCurrentUser(found);
    return { ok: true };
  };

  const loginAsRole = (role: UserRole) => {
    const found = store.users.find((u) => u.role === role && u.isActive);
    if (found) setCurrentUser(found);
  };

  const registerUser = (fullName: string, email: string, password: string, role: UserRole) => {
    if (store.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser: AppUser = {
      id: uid('u'),
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      hospitalId: store.settings.defaultHospitalId,
      department: role === 'research_analyst' ? 'Research' : 'Clinical Services',
      isActive: true,
    };
    setStore((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      ...appendAuditAndNotify(prev, {
        action: 'USER_REGISTER',
        tableName: 'profiles',
        recordId: newUser.id,
        summary: `Registered ${newUser.fullName} as ${role}`,
      }),
    }));
    setCurrentUser(newUser);
    return { ok: true };
  };

  const logout = () => setCurrentUser(null);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const resetDemoData = () => {
    const fresh = { ...buildSeedData(), settings: store.settings };
    setStore(fresh);
  };

  const addAdultPatient: AppContextValue['addAdultPatient'] = (p) => {
    const num = 1001 + store.adultPatients.length + Math.floor(Math.random() * 9);
    const created: AdultPatient = {
      ...p,
      id: uid('ap'),
      patientCode: `JC-A-${num}`,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      adultPatients: [created, ...prev.adultPatients],
      ...appendAuditAndNotify(
        prev,
        {
          action: 'INSERT',
          tableName: 'adult_patients',
          recordId: created.id,
          summary: `Registered adult patient ${created.patientCode} (${created.fullName})`,
        },
        {
          category: 'registration',
          title: `New Adult Patient: ${created.patientCode}`,
          message: `${created.fullName} (${created.age}y, ${created.gender}) registered.`,
          linkPath: '/adult/patients',
        }
      ),
    }));
    return created;
  };

  const updateAdultPatient = (id: string, patch: Partial<AdultPatient>) => {
    setStore((prev) => ({
      ...prev,
      adultPatients: prev.adultPatients.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      ...appendAuditAndNotify(prev, {
        action: 'UPDATE',
        tableName: 'adult_patients',
        recordId: id,
        summary: `Updated adult patient record ${id}`,
      }),
    }));
  };

  const deleteAdultPatient = (id: string) => {
    setStore((prev) => ({
      ...prev,
      adultPatients: prev.adultPatients.filter((p) => p.id !== id),
      adultLabs: prev.adultLabs.filter((l) => l.patientId !== id),
      predictions: prev.predictions.filter((pr) => !(pr.patientType === 'adult' && pr.patientId === id)),
      alerts: prev.alerts.filter((a) => !(a.patientType === 'adult' && a.patientId === id)),
      ...appendAuditAndNotify(prev, {
        action: 'DELETE',
        tableName: 'adult_patients',
        recordId: id,
        summary: `Deleted adult patient record ${id}`,
      }),
    }));
  };

  const addAdultLab: AppContextValue['addAdultLab'] = (lab) => {
    const created: AdultLabRecord = {
      ...lab,
      id: uid('al'),
      enteredBy: currentUser?.fullName ?? 'Clinician',
    };
    setStore((prev) => {
      const patient = prev.adultPatients.find((p) => p.id === lab.patientId);
      const shouldAlert =
        lab.totalBilirubin >= prev.settings.bilirubinAlertThreshold ||
        lab.inr >= prev.settings.inrAlertThreshold;
      const newAlerts = shouldAlert
        ? [
            {
              id: uid('alert'),
              patientType: 'adult' as const,
              patientId: lab.patientId,
              priority: (lab.totalBilirubin >= 12 || lab.inr >= 2.2 ? 'urgent' : 'attention') as 'urgent' | 'attention',
              title: lab.totalBilirubin >= 12 ? 'Critical Bilirubin Threshold Exceeded' : 'Elevated Bilirubin / INR Alert',
              reason: `Total Bilirubin ${lab.totalBilirubin} mg/dL, INR ${lab.inr}`,
              triggerMetric: 'Total Bilirubin / INR',
              triggerValue: `${lab.totalBilirubin} mg/dL`,
              status: 'open' as const,
              createdAt: new Date().toISOString(),
            },
            ...prev.alerts,
          ]
        : prev.alerts;

      return {
        ...prev,
        adultLabs: [created, ...prev.adultLabs],
        alerts: newAlerts,
        ...appendAuditAndNotify(
          prev,
          {
            action: lab.source === 'ocr_verified' ? 'OCR_VERIFY' : 'INSERT',
            tableName: 'adult_lab_records',
            recordId: created.id,
            summary: `Added lab panel (${lab.source}) for ${patient?.patientCode ?? lab.patientId}`,
          },
          {
            category: lab.source === 'ocr_verified' ? 'ocr' : shouldAlert ? 'alert' : 'lab',
            title: `${lab.source === 'ocr_verified' ? 'OCR Lab Saved' : 'New Lab Panel'}: ${patient?.patientCode ?? ''}`,
            message: `T. Bilirubin ${lab.totalBilirubin} mg/dL, ALT ${lab.alt} U/L, INR ${lab.inr}.`,
            linkPath: shouldAlert ? '/intelligence/priority-board' : '/adult/assessment',
          }
        ),
      };
    });
    return created;
  };

  const deleteAdultLab = (id: string) => {
    setStore((prev) => ({
      ...prev,
      adultLabs: prev.adultLabs.filter((l) => l.id !== id),
    }));
  };

  const addNeonatalPatient: AppContextValue['addNeonatalPatient'] = (b) => {
    const num = 2001 + store.neonatalPatients.length + Math.floor(Math.random() * 9);
    const created: NeonatalPatient = {
      ...b,
      id: uid('np'),
      babyCode: `JC-N-${num}`,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      neonatalPatients: [created, ...prev.neonatalPatients],
      ...appendAuditAndNotify(
        prev,
        {
          action: 'INSERT',
          tableName: 'neonatal_patients',
          recordId: created.id,
          summary: `Registered newborn ${created.babyCode} (${created.babyName})`,
        },
        {
          category: 'registration',
          title: `New Newborn Registered: ${created.babyCode}`,
          message: `${created.babyName} (GA ${created.gestationalAgeWeeks}w, ${created.birthWeightG}g).`,
          linkPath: '/neonatal/patients',
        }
      ),
    }));
    return created;
  };

  const updateNeonatalPatient = (id: string, patch: Partial<NeonatalPatient>) => {
    setStore((prev) => ({
      ...prev,
      neonatalPatients: prev.neonatalPatients.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const deleteNeonatalPatient = (id: string) => {
    setStore((prev) => ({
      ...prev,
      neonatalPatients: prev.neonatalPatients.filter((b) => b.id !== id),
      neonatalMeasurements: prev.neonatalMeasurements.filter((m) => m.babyId !== id),
    }));
  };

  const addNeonatalMeasurement: AppContextValue['addNeonatalMeasurement'] = (m) => {
    const created: NeonatalMeasurement = {
      ...m,
      id: uid('nm'),
      enteredBy: currentUser?.fullName ?? 'Clinician',
    };
    setStore((prev) => ({
      ...prev,
      neonatalMeasurements: [...prev.neonatalMeasurements, created],
      ...appendAuditAndNotify(
        prev,
        {
          action: 'INSERT',
          tableName: 'neonatal_measurements',
          recordId: created.id,
          summary: `Recorded TSB ${m.tsbMgDl} mg/dL at ${m.ageHours}h`,
        },
        {
          category: 'lab',
          title: `Neonatal TSB Recorded`,
          message: `TSB ${m.tsbMgDl} mg/dL at ${m.ageHours} hours of age.`,
          linkPath: '/neonatal/assessment',
        }
      ),
    }));
    return created;
  };

  const savePrediction: AppContextValue['savePrediction'] = (pred) => {
    const created: PredictionRecord = {
      ...pred,
      id: uid('pred'),
      createdBy: currentUser?.fullName ?? 'Clinician',
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      predictions: [created, ...prev.predictions],
      ...appendAuditAndNotify(
        prev,
        {
          action: 'PREDICT_RUN',
          tableName: 'predictions',
          recordId: created.id,
          summary: `${pred.patientType.toUpperCase()} prediction (${pred.modelMode}) -> ${pred.riskCategory.toUpperCase()}`,
        },
        {
          category: 'prediction',
          title: `Updated ${pred.patientType} Risk Assessment`,
          message: `Classified as ${pred.riskCategory.toUpperCase()} (${pred.modelMode === 'fastapi_ml' ? 'Live ML' : 'Demo Rules'}).`,
          linkPath: pred.patientType === 'adult' ? '/adult/prediction' : '/neonatal/prediction',
        }
      ),
    }));
    return created;
  };

  const addTreatment: AppContextValue['addTreatment'] = (t) => {
    const created: TreatmentRecord = {
      ...t,
      id: uid('tr'),
      recordedBy: currentUser?.fullName ?? 'Clinician',
    };
    setStore((prev) => ({
      ...prev,
      treatments: [created, ...prev.treatments],
      ...appendAuditAndNotify(
        prev,
        {
          action: 'INSERT',
          tableName: 'treatment_records',
          recordId: created.id,
          summary: `Recorded ${t.treatmentType}: ${t.medicationOrProtocol}`,
        },
        {
          category: 'treatment',
          title: `Treatment Started`,
          message: `${t.treatmentType} — ${t.medicationOrProtocol}`,
          linkPath: '/care/treatments',
        }
      ),
    }));
  };

  const updateTreatment = (id: string, patch: Partial<TreatmentRecord>) => {
    setStore((prev) => ({
      ...prev,
      treatments: prev.treatments.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const addFollowUp: AppContextValue['addFollowUp'] = (f) => {
    const created: FollowUpRecord = {
      ...f,
      id: uid('fu'),
      createdBy: currentUser?.fullName ?? 'Clinician',
    };
    setStore((prev) => ({
      ...prev,
      followUps: [created, ...prev.followUps],
      ...appendAuditAndNotify(
        prev,
        {
          action: 'INSERT',
          tableName: 'follow_up_records',
          recordId: created.id,
          summary: `Scheduled follow-up: ${f.reason}`,
        },
        {
          category: 'followup',
          title: 'Follow-up Scheduled',
          message: `${f.reason} on ${f.scheduledAt.slice(0, 10)}`,
          linkPath: '/care/follow-ups',
        }
      ),
    }));
  };

  const updateFollowUp = (id: string, patch: Partial<FollowUpRecord>) => {
    setStore((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const recordOutcome: AppContextValue['recordOutcome'] = (o) => {
    const created: PatientOutcome = {
      ...o,
      id: uid('out'),
      recordedBy: currentUser?.fullName ?? 'Clinician',
    };
    setStore((prev) => ({
      ...prev,
      outcomes: [created, ...prev.outcomes.filter((x) => !(x.patientType === o.patientType && x.patientId === o.patientId))],
      adultPatients:
        o.patientType === 'adult' && (o.outcome === 'recovered' || o.outcome === 'deceased')
          ? prev.adultPatients.map((p) => (p.id === o.patientId ? { ...p, status: o.outcome as 'recovered' | 'deceased' } : p))
          : prev.adultPatients,
      neonatalPatients:
        o.patientType === 'neonatal' && (o.outcome === 'recovered' || o.outcome === 'deceased')
          ? prev.neonatalPatients.map((b) => (b.id === o.patientId ? { ...b, status: o.outcome as 'recovered' | 'deceased' } : b))
          : prev.neonatalPatients,
      ...appendAuditAndNotify(prev, {
        action: 'OUTCOME_RECORD',
        tableName: 'patient_outcomes',
        recordId: created.id,
        summary: `Recorded ${o.outcome} outcome for ${o.patientType} ${o.patientId}`,
      }),
    }));
  };

  const updateAlert = (id: string, patch: Partial<ClinicalAlert>) => {
    setStore((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      ...appendAuditAndNotify(prev, {
        action: 'ALERT_UPDATE',
        tableName: 'clinical_alerts',
        recordId: id,
        summary: `Alert ${id} updated to ${patch.status ?? 'modified'}`,
      }),
    }));
  };

  const markNotificationRead = (id: string) => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  };

  const updateUserRole = (userId: string, role: UserRole) => {
    setStore((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      ...appendAuditAndNotify(prev, {
        action: 'ROLE_CHANGE',
        tableName: 'user_roles',
        recordId: userId,
        summary: `Updated role for user ${userId} to ${role}`,
      }),
    }));
  };

  const toggleUserActive = (userId: string) => {
    setStore((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, isActive: !u.isActive } : u)),
    }));
  };

  const addHospital = (h: Omit<Hospital, 'id'>) => {
    setStore((prev) => ({
      ...prev,
      hospitals: [...prev.hospitals, { ...h, id: uid('hosp') }],
    }));
  };

  const hospitalName = (id: string) => store.hospitals.find((h) => h.id === id)?.name ?? 'Unknown Hospital';

  const latestRiskForPatient = (type: 'adult' | 'neonatal', id: string) =>
    store.predictions
      .filter((p) => p.patientType === type && p.patientId === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

  return (
    <AppContext.Provider
      value={{
        ...store,
        currentUser,
        globalSearch,
        setGlobalSearch,
        login,
        loginAsRole,
        registerUser,
        logout,
        updateSettings,
        resetDemoData,
        addAdultPatient,
        updateAdultPatient,
        deleteAdultPatient,
        addAdultLab,
        deleteAdultLab,
        addNeonatalPatient,
        updateNeonatalPatient,
        deleteNeonatalPatient,
        addNeonatalMeasurement,
        savePrediction,
        addTreatment,
        updateTreatment,
        addFollowUp,
        updateFollowUp,
        recordOutcome,
        updateAlert,
        markNotificationRead,
        markAllNotificationsRead,
        updateUserRole,
        toggleUserActive,
        addHospital,
        hospitalName,
        latestRiskForPatient,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
