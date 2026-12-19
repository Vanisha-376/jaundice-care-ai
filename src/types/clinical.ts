export type UserRole = 'admin' | 'doctor' | 'nurse' | 'research_analyst';
export type Population = 'adult' | 'neonatal';
export type RiskCategory = 'low' | 'moderate' | 'high' | 'critical';
export type PatientStatus = 'active' | 'monitored' | 'discharged' | 'recovered' | 'deceased';
export type LangCode = 'en' | 'ta' | 'hi';

export interface Hospital {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  contactPhone: string;
}

export interface AppUser {
  id: string;
  fullName: string;
  email: string;
  password?: string;
  role: UserRole;
  hospitalId: string;
  department: string;
  licenseNo?: string;
  isActive: boolean;
}

export interface AdultSymptoms {
  yellowSkin: boolean;
  yellowEyes: boolean;
  darkUrine: boolean;
  paleStools: boolean;
  abdominalPain: boolean;
  fever: boolean;
  fatigue: boolean;
  nausea: boolean;
  vomiting: boolean;
  lossOfAppetite: boolean;
  itching: boolean;
}

export interface AdultHistory {
  previousJaundice: boolean;
  liverDisease: boolean;
  hepatitisHistory: boolean;
  diabetes: boolean;
  alcoholHistory: boolean;
  previousSurgery: boolean;
  medications: string;
  familyHistory: string;
}

export interface AdultPatient {
  id: string;
  patientCode: string;
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  heightCm: number;
  weightKg: number;
  bloodGroup: string;
  phone: string;
  email: string;
  address: string;
  hospitalId: string;
  assignedDoctor: string;
  admissionDate: string;
  status: PatientStatus;
  symptoms: AdultSymptoms;
  history: AdultHistory;
  isDemo: boolean;
  createdAt: string;
}

export interface AdultLabRecord {
  id: string;
  patientId: string;
  recordedAt: string;
  totalBilirubin: number;
  directBilirubin: number;
  indirectBilirubin: number;
  alt: number;
  ast: number;
  alp: number;
  ggt: number;
  albumin: number;
  inr: number;
  creatinine: number;
  urea: number;
  hemoglobin: number;
  wbc: number;
  platelets: number;
  source: 'manual' | 'ocr_verified' | 'import';
  notes: string;
  isDemo: boolean;
  enteredBy: string;
}

export interface NeonatalPatient {
  id: string;
  babyCode: string;
  babyName: string;
  gender: 'Male' | 'Female';
  birthDatetime: string;
  birthWeightG: number;
  currentWeightG: number;
  gestationalAgeWeeks: number;
  deliveryType: 'Normal Vaginal' | 'LSCS (C-Section)' | 'Assisted';
  babyBloodGroup: string;
  motherBloodGroup: string;
  fatherBloodGroup: string;
  bloodIncompatibility: boolean;
  coombsResult: 'Negative' | 'Positive' | 'Pending';
  hospitalId: string;
  assignedDoctor: string;
  admissionDate: string;
  status: PatientStatus;
  previousJaundiceHistory: boolean;
  phototherapyHistory: boolean;
  notes: string;
  isDemo: boolean;
  createdAt: string;
}

export interface NeonatalMeasurement {
  id: string;
  babyId: string;
  recordedAt: string;
  ageHours: number;
  tsbMgDl: number;
  directBilirubin: number;
  tcbMgDl: number;
  currentWeightG: number;
  feedingFrequencyPerDay: number;
  dehydrationSigns: boolean;
  infectionSigns: boolean;
  notes: string;
  isDemo: boolean;
  enteredBy: string;
}

export interface ContributingFactor {
  feature: string;
  value: number | string;
  impact: number;
  direction: 'increases_risk' | 'reduces_risk';
  method: string;
}

export interface PredictionRecord {
  id: string;
  patientType: Population;
  patientId: string;
  modelMode: 'fastapi_ml' | 'demo_clinical_rules';
  modelVersion: string;
  riskCategory: RiskCategory;
  riskScore: number | null;
  confidence: number | null;
  inputSnapshot: Record<string, number | string | boolean>;
  contributingFactors: ContributingFactor[];
  abnormalFlags: string[];
  clinicalNextSteps: string;
  createdBy: string;
  createdAt: string;
}

export interface TreatmentRecord {
  id: string;
  patientType: Population;
  patientId: string;
  treatmentType: string;
  medicationOrProtocol: string;
  doseOrIntensity: string;
  startDatetime: string;
  endDatetime?: string;
  doctorObservations: string;
  responseNotes: string;
  recordedBy: string;
}

export interface FollowUpRecord {
  id: string;
  patientType: Population;
  patientId: string;
  scheduledAt: string;
  reason: string;
  status: 'scheduled' | 'completed' | 'overdue' | 'cancelled';
  doctorRecommendation: string;
  completedAt?: string;
  createdBy: string;
}

export interface PatientOutcome {
  id: string;
  patientType: Population;
  patientId: string;
  outcome: 'recovered' | 'improved' | 'referred' | 'under_treatment' | 'deceased';
  outcomeDate: string;
  recordedCauseNote: string;
  jaundiceRelationStatus: 'not_established' | 'associated' | 'ruled_out' | 'under_review';
  hospitalId: string;
  recordedBy: string;
}

export interface ClinicalAlert {
  id: string;
  patientType: Population;
  patientId: string;
  priority: 'routine' | 'attention' | 'urgent';
  title: string;
  reason: string;
  triggerMetric: string;
  triggerValue: string;
  status: 'open' | 'acknowledged' | 'resolved';
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  actionTaken?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  category: 'registration' | 'lab' | 'ocr' | 'prediction' | 'alert' | 'followup' | 'treatment';
  title: string;
  message: string;
  linkPath: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  tableName: string;
  recordId: string;
  summary: string;
  createdAt: string;
}

export interface AppSettings {
  mlApiUrl: string;
  defaultHospitalId: string;
  dataFilterMode: 'all' | 'real' | 'demo';
  bilirubinAlertThreshold: number;
  inrAlertThreshold: number;
}
