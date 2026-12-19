import {
  AdultLabRecord,
  AdultPatient,
  AppNotification,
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
} from '../types/clinical';
import { runDemoAdultRules, runDemoNeonatalRules } from './clinicalRules';

export const SEED_HOSPITALS: Hospital[] = [
  {
    id: 'hosp-1',
    name: 'Apollo Hepatology & General Hospital',
    code: 'AHG-CHN',
    city: 'Chennai',
    state: 'Tamil Nadu',
    contactPhone: '+91 44 2829 3333',
  },
  {
    id: 'hosp-2',
    name: 'KMCH Liver & Neonatal Institute',
    code: 'KLM-CBE',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    contactPhone: '+91 422 432 3800',
  },
];

export const SEED_USERS: AppUser[] = [
  {
    id: 'u-admin',
    fullName: 'Dr. Kavitha Subramanian',
    email: 'admin@jaundicecare.org',
    password: 'demo',
    role: 'admin',
    hospitalId: 'hosp-1',
    department: 'Clinical Informatics',
    licenseNo: 'TNMC-41092',
    isActive: true,
  },
  {
    id: 'u-doc',
    fullName: 'Dr. Arjun Krishnan',
    email: 'doctor@jaundicecare.org',
    password: 'demo',
    role: 'doctor',
    hospitalId: 'hosp-1',
    department: 'Hepatology & Gastroenterology',
    licenseNo: 'TNMC-58321',
    isActive: true,
  },
  {
    id: 'u-nurse',
    fullName: 'Meera Nair, RN',
    email: 'nurse@jaundicecare.org',
    password: 'demo',
    role: 'nurse',
    hospitalId: 'hosp-1',
    department: 'Liver Ward & NICU',
    isActive: true,
  },
  {
    id: 'u-research',
    fullName: 'Rohan Deshmukh',
    email: 'analyst@jaundicecare.org',
    password: 'demo',
    role: 'research_analyst',
    hospitalId: 'hosp-2',
    department: 'Biostatistics & Outcomes',
    isActive: true,
  },
];

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

const adultBaseSpecs = [
  { code: 'JC-A-1001', name: 'Rajeshwari Murugan', age: 52, gender: 'Female' as const, bg: 'O+', hosp: 'hosp-1', doc: 'Dr. Arjun Krishnan', status: 'monitored' as const, tb: 11.8, db: 7.4, alt: 310, ast: 265, alp: 340, ggt: 210, alb: 2.6, inr: 1.9, creat: 1.6, liver: true, alc: false, outcome: 'under_treatment' as const, adm: 9 },
  { code: 'JC-A-1002', name: 'Karthikeyan Selvam', age: 46, gender: 'Male' as const, bg: 'A+', hosp: 'hosp-1', doc: 'Dr. Arjun Krishnan', status: 'active' as const, tb: 16.2, db: 10.1, alt: 195, ast: 340, alp: 280, ggt: 410, alb: 2.2, inr: 2.4, creat: 2.3, liver: true, alc: true, outcome: 'under_treatment' as const, adm: 5 },
  { code: 'JC-A-1003', name: 'Lakshmi Narayanan', age: 34, gender: 'Female' as const, bg: 'B+', hosp: 'hosp-1', doc: 'Dr. Kavitha Subramanian', status: 'recovered' as const, tb: 1.1, db: 0.25, alt: 36, ast: 32, alp: 98, ggt: 34, alb: 4.1, inr: 1.0, creat: 0.8, liver: false, alc: false, outcome: 'recovered' as const, adm: 42 },
  { code: 'JC-A-1004', name: 'Suresh Babu', age: 63, gender: 'Male' as const, bg: 'AB+', hosp: 'hosp-2', doc: 'Dr. Arjun Krishnan', status: 'deceased' as const, tb: 21.5, db: 14.2, alt: 420, ast: 510, alp: 490, ggt: 460, alb: 1.9, inr: 3.1, creat: 3.2, liver: true, alc: true, outcome: 'deceased' as const, adm: 68 },
  { code: 'JC-A-1005', name: 'Anitha Venkat', age: 29, gender: 'Female' as const, bg: 'O-', hosp: 'hosp-1', doc: 'Dr. Arjun Krishnan', status: 'monitored' as const, tb: 4.8, db: 2.9, alt: 185, ast: 150, alp: 160, ggt: 88, alb: 3.8, inr: 1.15, creat: 0.9, liver: false, alc: false, outcome: 'improved' as const, adm: 14 },
  { code: 'JC-A-1006', name: 'Vijayakumar R.', age: 58, gender: 'Male' as const, bg: 'A+', hosp: 'hosp-2', doc: 'Dr. Kavitha Subramanian', status: 'deceased' as const, tb: 18.4, db: 12.1, alt: 240, ast: 315, alp: 510, ggt: 390, alb: 2.1, inr: 2.6, creat: 2.5, liver: true, alc: true, outcome: 'deceased' as const, adm: 95 },
  { code: 'JC-A-1007', name: 'Priya Dharshini', age: 41, gender: 'Female' as const, bg: 'B+', hosp: 'hosp-1', doc: 'Dr. Arjun Krishnan', status: 'recovered' as const, tb: 1.4, db: 0.4, alt: 44, ast: 38, alp: 112, ggt: 42, alb: 3.9, inr: 1.05, creat: 0.8, liver: false, alc: false, outcome: 'recovered' as const, adm: 56 },
  { code: 'JC-A-1008', name: 'Mohamed Farooq', age: 37, gender: 'Male' as const, bg: 'O+', hosp: 'hosp-2', doc: 'Dr. Arjun Krishnan', status: 'active' as const, tb: 6.9, db: 4.2, alt: 265, ast: 210, alp: 220, ggt: 135, alb: 3.4, inr: 1.32, creat: 1.0, liver: false, alc: false, outcome: 'under_treatment' as const, adm: 8 },
  { code: 'JC-A-1009', name: 'Sundaram Pillai', age: 71, gender: 'Male' as const, bg: 'A-', hosp: 'hosp-1', doc: 'Dr. Kavitha Subramanian', status: 'monitored' as const, tb: 9.2, db: 6.8, alt: 120, ast: 134, alp: 410, ggt: 325, alb: 2.9, inr: 1.55, creat: 1.5, liver: true, alc: false, outcome: 'under_treatment' as const, adm: 11 },
  { code: 'JC-A-1010', name: 'Deepika Sharma', age: 26, gender: 'Female' as const, bg: 'B-', hosp: 'hosp-1', doc: 'Dr. Arjun Krishnan', status: 'recovered' as const, tb: 0.9, db: 0.2, alt: 28, ast: 25, alp: 86, ggt: 24, alb: 4.3, inr: 0.98, creat: 0.7, liver: false, alc: false, outcome: 'recovered' as const, adm: 110 },
  { code: 'JC-A-1011', name: 'Natarajan K.', age: 65, gender: 'Male' as const, bg: 'O+', hosp: 'hosp-2', doc: 'Dr. Arjun Krishnan', status: 'recovered' as const, tb: 2.1, db: 0.8, alt: 58, ast: 64, alp: 135, ggt: 62, alb: 3.6, inr: 1.12, creat: 1.1, liver: false, alc: false, outcome: 'recovered' as const, adm: 84 },
  { code: 'JC-A-1012', name: 'Sangeetha Ravi', age: 49, gender: 'Female' as const, bg: 'A+', hosp: 'hosp-2', doc: 'Dr. Kavitha Subramanian', status: 'monitored' as const, tb: 8.4, db: 5.5, alt: 290, ast: 225, alp: 245, ggt: 180, alb: 3.1, inr: 1.48, creat: 1.2, liver: true, alc: false, outcome: 'improved' as const, adm: 21 },
];

export function buildSeedData() {
  const adultPatients: AdultPatient[] = [];
  const adultLabs: AdultLabRecord[] = [];
  const predictions: PredictionRecord[] = [];
  const outcomes: PatientOutcome[] = [];
  const alerts: ClinicalAlert[] = [];
  const treatments: TreatmentRecord[] = [];
  const followUps: FollowUpRecord[] = [];

  adultBaseSpecs.forEach((s, idx) => {
    const id = `ap-${idx + 1}`;
    const p: AdultPatient = {
      id,
      patientCode: s.code,
      fullName: s.name,
      age: s.age,
      gender: s.gender,
      dob: `${2026 - s.age}-04-12`,
      heightCm: s.gender === 'Male' ? 171 : 158,
      weightKg: s.gender === 'Male' ? 72 : 59,
      bloodGroup: s.bg,
      phone: idx === 10 ? '' : `+91 98400 10${100 + idx}`,
      email: `${s.name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 10)}@mail.example`,
      address: s.hosp === 'hosp-1' ? 'Anna Nagar, Chennai' : 'Race Course, Coimbatore',
      hospitalId: s.hosp,
      assignedDoctor: s.doc,
      admissionDate: daysAgo(s.adm).slice(0, 10),
      status: s.status,
      symptoms: {
        yellowSkin: s.tb > 2.5,
        yellowEyes: s.tb > 1.8,
        darkUrine: s.tb > 3.0,
        paleStools: s.db > 5.0,
        abdominalPain: s.tb > 6.0,
        fever: s.alt > 250,
        fatigue: s.tb > 2.0,
        nausea: s.tb > 4.0,
        vomiting: s.tb > 10.0,
        lossOfAppetite: s.tb > 3.5,
        itching: s.alp > 250,
      },
      history: {
        previousJaundice: s.liver,
        liverDisease: s.liver,
        hepatitisHistory: idx % 4 === 0,
        diabetes: s.age > 50 && idx % 2 === 0,
        alcoholHistory: s.alc,
        previousSurgery: idx === 8,
        medications: s.liver ? 'Ursodeoxycholic acid 300 mg BD' : 'Multivitamin',
        familyHistory: idx % 5 === 0 ? 'Chronic liver disease in father' : 'None significant',
      },
      isDemo: true,
      createdAt: daysAgo(s.adm),
    };
    adultPatients.push(p);

    // 3 historical lab readings to power Progress Tracker & Clinical Comparison
    const multipliers = [1.35, 1.15, 1.0];
    const offsets = [Math.min(s.adm, 12), Math.min(s.adm, 5), s.status === 'recovered' ? 2 : 0.5];
    multipliers.forEach((m, mi) => {
      const tb = Math.round(s.tb * (s.status === 'recovered' ? [3.2, 1.8, 1.0][mi] : m) * 10) / 10;
      const db = Math.round(Math.min(tb * 0.65, s.db * (s.status === 'recovered' ? [2.8, 1.6, 1.0][mi] : m)) * 10) / 10;
      const lab: AdultLabRecord = {
        id: `al-${idx + 1}-${mi + 1}`,
        patientId: id,
        recordedAt: daysAgo(offsets[mi]),
        totalBilirubin: tb,
        directBilirubin: db,
        indirectBilirubin: Math.round((tb - db) * 10) / 10,
        alt: Math.round(s.alt * (s.status === 'recovered' ? [2.4, 1.4, 1.0][mi] : m)),
        ast: Math.round(s.ast * (s.status === 'recovered' ? [2.1, 1.3, 1.0][mi] : m)),
        alp: Math.round(s.alp * (mi === 0 ? 1.12 : 1.0)),
        ggt: Math.round(s.ggt * (mi === 0 ? 1.1 : 1.0)),
        albumin: Math.round(Math.min(5.0, s.alb + (mi === 2 ? 0.1 : -0.1)) * 10) / 10,
        inr: Math.round(s.inr * (mi === 0 ? 1.08 : 1.0) * 100) / 100,
        creatinine: Math.round(s.creat * (mi === 0 ? 1.06 : 1.0) * 10) / 10,
        urea: Math.round(28 + s.creat * 16),
        hemoglobin: Math.round((13.4 - (s.tb > 10 ? 2.1 : 0.4)) * 10) / 10,
        wbc: Math.round((7.2 + (s.alt > 200 ? 4.8 : 0.9)) * 10) / 10,
        platelets: Math.round(260 - (s.liver ? 110 : 25)),
        source: mi === 2 && idx === 0 ? 'ocr_verified' : 'manual',
        notes: mi === 2 ? 'Latest clinical panel reviewed.' : 'Serial follow-up measurement.',
        isDemo: true,
        enteredBy: 'Meera Nair, RN',
      };
      adultLabs.push(lab);

      if (mi === 2) {
        const res = runDemoAdultRules(p, lab);
        predictions.push({
          id: `pred-a-${idx + 1}`,
          patientType: 'adult',
          patientId: id,
          ...res,
          inputSnapshot: {
            totalBilirubin: lab.totalBilirubin,
            inr: lab.inr,
            albumin: lab.albumin,
            alt: lab.alt,
          },
          createdBy: 'Dr. Arjun Krishnan',
          createdAt: daysAgo(offsets[mi]),
        });

        if (res.riskCategory === 'critical' || res.riskCategory === 'high') {
          alerts.push({
            id: `alert-a-${idx + 1}`,
            patientType: 'adult',
            patientId: id,
            priority: res.riskCategory === 'critical' ? 'urgent' : 'attention',
            title: res.riskCategory === 'critical' ? 'Urgent Hepatology Review Required' : 'Elevated Bilirubin / LFT Trend',
            reason: res.abnormalFlags[0] ?? 'Elevated multi-parameter clinical risk.',
            triggerMetric: 'Total Bilirubin',
            triggerValue: `${lab.totalBilirubin} mg/dL`,
            status: s.status === 'deceased' ? 'resolved' : 'open',
            createdAt: daysAgo(offsets[mi]),
          });
        }
      }
    });

    outcomes.push({
      id: `out-a-${idx + 1}`,
      patientType: 'adult',
      patientId: id,
      outcome: s.outcome,
      outcomeDate: daysAgo(s.status === 'recovered' || s.status === 'deceased' ? Math.max(2, s.adm - 14) : 1).slice(0, 10),
      recordedCauseNote:
        s.outcome === 'deceased'
          ? 'Multi-organ dysfunction recorded; underlying etiology documented clinically.'
          : s.outcome === 'recovered'
          ? 'Serial bilirubin normalized and symptoms resolved.'
          : 'Ongoing clinical monitoring.',
      jaundiceRelationStatus: s.outcome === 'deceased' ? 'associated' : s.outcome === 'recovered' ? 'ruled_out' : 'under_review',
      hospitalId: s.hosp,
      recordedBy: 'Dr. Arjun Krishnan',
    });

    if (s.tb > 4.5) {
      treatments.push({
        id: `tr-a-${idx + 1}`,
        patientType: 'adult',
        patientId: id,
        treatmentType: 'Medical Management',
        medicationOrProtocol: s.liver ? 'Ursodeoxycholic Acid + Supportive Liver Care' : 'IV Hydration + Etiology-directed therapy',
        doseOrIntensity: s.liver ? '300 mg PO twice daily' : '1.5 L/day',
        startDatetime: daysAgo(Math.min(s.adm, 7)),
        endDatetime: s.status === 'recovered' ? daysAgo(2) : undefined,
        doctorObservations: 'Monitoring serial bilirubin, INR, and urine output.',
        responseNotes: s.status === 'recovered' ? 'Good biochemical response.' : 'Under active observation.',
        recordedBy: 'Dr. Arjun Krishnan',
      });
    }

    if (s.status === 'active' || s.status === 'monitored') {
      followUps.push({
        id: `fu-a-${idx + 1}`,
        patientType: 'adult',
        patientId: id,
        scheduledAt: idx === 1 ? daysAgo(2) : new Date(Date.now() + (idx + 1) * 86400000).toISOString(),
        reason: idx === 1 ? 'Urgent repeat LFT & INR' : 'Hepatology follow-up & bilirubin recheck',
        status: idx === 1 ? 'overdue' : 'scheduled',
        doctorRecommendation: 'Review trend before adjusting medication.',
        createdBy: 'Dr. Arjun Krishnan',
      });
    }
  });

  // Secondary Neonatal Cohort (25%)
  const neoSpecs = [
    { code: 'JC-N-2001', name: 'Baby of Divya', gender: 'Female' as const, ageH: 52, ga: 37.5, bw: 2740, tsb: 15.8, db: 0.7, incompat: true, coombs: 'Positive' as const, status: 'monitored' as const, hosp: 'hosp-1', outcome: 'under_treatment' as const },
    { code: 'JC-N-2002', name: 'Baby of Priya', gender: 'Male' as const, ageH: 78, ga: 39.0, bw: 3180, tsb: 9.4, db: 0.4, incompat: false, coombs: 'Negative' as const, status: 'recovered' as const, hosp: 'hosp-1', outcome: 'recovered' as const },
    { code: 'JC-N-2003', name: 'Baby of Rekha', gender: 'Male' as const, ageH: 36, ga: 34.0, bw: 1920, tsb: 14.9, db: 0.9, incompat: true, coombs: 'Positive' as const, status: 'active' as const, hosp: 'hosp-2', outcome: 'under_treatment' as const },
    { code: 'JC-N-2004', name: 'Baby of Kavya', gender: 'Female' as const, ageH: 96, ga: 38.5, bw: 2980, tsb: 11.2, db: 0.5, incompat: false, coombs: 'Negative' as const, status: 'recovered' as const, hosp: 'hosp-2', outcome: 'recovered' as const },
    { code: 'JC-N-2005', name: 'Baby of Nithya', gender: 'Male' as const, ageH: 44, ga: 33.5, bw: 1680, tsb: 17.6, db: 1.4, incompat: true, coombs: 'Positive' as const, status: 'deceased' as const, hosp: 'hosp-2', outcome: 'deceased' as const },
  ];

  const neonatalPatients: NeonatalPatient[] = [];
  const neonatalMeasurements: NeonatalMeasurement[] = [];

  neoSpecs.forEach((n, idx) => {
    const id = `np-${idx + 1}`;
    const baby: NeonatalPatient = {
      id,
      babyCode: n.code,
      babyName: n.name,
      gender: n.gender,
      birthDatetime: hoursAgo(n.ageH),
      birthWeightG: n.bw,
      currentWeightG: Math.round(n.bw * 0.94),
      gestationalAgeWeeks: n.ga,
      deliveryType: idx % 2 === 0 ? 'LSCS (C-Section)' : 'Normal Vaginal',
      babyBloodGroup: n.incompat ? 'A+' : 'O+',
      motherBloodGroup: 'O+',
      fatherBloodGroup: n.incompat ? 'A+' : 'O+',
      bloodIncompatibility: n.incompat,
      coombsResult: n.coombs,
      hospitalId: n.hosp,
      assignedDoctor: 'Dr. Kavitha Subramanian',
      admissionDate: hoursAgo(n.ageH).slice(0, 10),
      status: n.status,
      previousJaundiceHistory: idx === 0,
      phototherapyHistory: n.tsb >= 14,
      notes: 'Monitored under neonatal hyperbilirubinemia protocol.',
      isDemo: true,
      createdAt: hoursAgo(n.ageH),
    };
    neonatalPatients.push(baby);

    [0.65, 0.85, 1.0].forEach((frac, mi) => {
      const m: NeonatalMeasurement = {
        id: `nm-${idx + 1}-${mi + 1}`,
        babyId: id,
        recordedAt: hoursAgo(Math.max(2, n.ageH - Math.round(n.ageH * frac))),
        ageHours: Math.round(n.ageH * frac),
        tsbMgDl: Math.round(n.tsb * (0.68 + mi * 0.16) * 10) / 10,
        directBilirubin: Math.round(n.db * (0.7 + mi * 0.15) * 10) / 10,
        tcbMgDl: Math.round(n.tsb * (0.7 + mi * 0.16) * 10) / 10,
        currentWeightG: Math.round(n.bw * (0.98 - mi * 0.02)),
        feedingFrequencyPerDay: n.incompat ? 6 : 9,
        dehydrationSigns: n.status === 'deceased' && mi === 2,
        infectionSigns: n.status === 'deceased' && mi === 2,
        notes: 'Scheduled age-in-hours check.',
        isDemo: true,
        enteredBy: 'Meera Nair, RN',
      };
      neonatalMeasurements.push(m);

      if (mi === 2) {
        const res = runDemoNeonatalRules(baby, m);
        predictions.push({
          id: `pred-n-${idx + 1}`,
          patientType: 'neonatal',
          patientId: id,
          ...res,
          inputSnapshot: {
            ageHours: m.ageHours,
            tsbMgDl: m.tsbMgDl,
            gestationalAgeWeeks: baby.gestationalAgeWeeks,
          },
          createdBy: 'Dr. Kavitha Subramanian',
          createdAt: m.recordedAt,
        });

        if (res.riskCategory === 'high' || res.riskCategory === 'critical') {
          alerts.push({
            id: `alert-n-${idx + 1}`,
            patientType: 'neonatal',
            patientId: id,
            priority: res.riskCategory === 'critical' ? 'urgent' : 'attention',
            title: 'Neonatal TSB Review Needed',
            reason: `TSB ${m.tsbMgDl} mg/dL at ${m.ageHours}h (GA ${baby.gestationalAgeWeeks}w)`,
            triggerMetric: 'TSB',
            triggerValue: `${m.tsbMgDl} mg/dL`,
            status: n.status === 'deceased' ? 'resolved' : 'open',
            createdAt: m.recordedAt,
          });
        }
      }
    });

    if (n.tsb >= 14) {
      treatments.push({
        id: `tr-n-${idx + 1}`,
        patientType: 'neonatal',
        patientId: id,
        treatmentType: 'Phototherapy',
        medicationOrProtocol: 'Double-surface LED Phototherapy',
        doseOrIntensity: '32 µW/cm²/nm',
        startDatetime: hoursAgo(Math.max(4, n.ageH - 18)),
        endDatetime: n.status === 'recovered' ? hoursAgo(6) : undefined,
        doctorObservations: 'Eye protection verified; temperature monitored q4h.',
        responseNotes: 'Repeat TSB scheduled in 6 hours.',
        recordedBy: 'Meera Nair, RN',
      });
    }

    outcomes.push({
      id: `out-n-${idx + 1}`,
      patientType: 'neonatal',
      patientId: id,
      outcome: n.outcome,
      outcomeDate: daysAgo(n.status === 'deceased' ? 3 : 0).slice(0, 10),
      recordedCauseNote:
        n.outcome === 'deceased'
          ? 'Preterm sepsis and respiratory complication recorded; hyperbilirubinemia present concurrently.'
          : 'Routine neonatal outcome entry.',
      jaundiceRelationStatus: n.outcome === 'deceased' ? 'under_review' : 'not_established',
      hospitalId: n.hosp,
      recordedBy: 'Dr. Kavitha Subramanian',
    });
  });

  const notifications: AppNotification[] = [
    {
      id: 'not-1',
      category: 'alert',
      title: 'Urgent Adult Review: JC-A-1002',
      message: 'Total Bilirubin 16.2 mg/dL and INR 2.4 flagged for immediate clinical review.',
      linkPath: '/intelligence/priority-board',
      isRead: false,
      createdAt: hoursAgo(3),
    },
    {
      id: 'not-2',
      category: 'followup',
      title: 'Overdue Follow-up: JC-A-1002',
      message: 'Repeat LFT & INR appointment is overdue by 2 days.',
      linkPath: '/care/follow-ups',
      isRead: false,
      createdAt: hoursAgo(6),
    },
    {
      id: 'not-3',
      category: 'ocr',
      title: 'OCR Lab Report Verified: JC-A-1001',
      message: 'Verified liver panel imported into patient laboratory history.',
      linkPath: '/adult/labs',
      isRead: true,
      createdAt: hoursAgo(12),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-1',
      userId: 'u-nurse',
      userName: 'Meera Nair, RN',
      action: 'OCR_VERIFY',
      tableName: 'adult_lab_records',
      recordId: 'al-1-3',
      summary: 'Verified OCR-extracted lab report for JC-A-1001',
      createdAt: hoursAgo(12),
    },
    {
      id: 'aud-2',
      userId: 'u-doc',
      userName: 'Dr. Arjun Krishnan',
      action: 'PREDICT_RUN',
      tableName: 'predictions',
      recordId: 'pred-a-2',
      summary: 'Generated Demo Rule Preview risk assessment for JC-A-1002',
      createdAt: hoursAgo(3),
    },
  ];

  return {
    hospitals: SEED_HOSPITALS,
    users: SEED_USERS,
    adultPatients,
    adultLabs,
    neonatalPatients,
    neonatalMeasurements,
    predictions,
    treatments,
    followUps,
    outcomes,
    alerts,
    notifications,
    auditLogs,
  };
}
