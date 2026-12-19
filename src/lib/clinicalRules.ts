import {
  AdultLabRecord,
  AdultPatient,
  ContributingFactor,
  FollowUpRecord,
  NeonatalMeasurement,
  NeonatalPatient,
  RiskCategory,
} from '../types/clinical';
import { ADULT_LAB_FIELDS, getLabFlag } from './referenceRanges';

export interface CompletenessReport {
  patientType: 'adult' | 'neonatal';
  patientId: string;
  code: string;
  name: string;
  score: number;
  missingItems: string[];
  outdatedItems: string[];
  canPredict: boolean;
}

export function evaluateAdultCompleteness(
  patient: AdultPatient,
  labs: AdultLabRecord[],
  followUps: FollowUpRecord[]
): CompletenessReport {
  const missing: string[] = [];
  const outdated: string[] = [];
  const latest = [...labs].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  )[0];

  const hasSymptomChecked = Object.values(patient.symptoms).some(Boolean);
  if (!hasSymptomChecked) missing.push('Symptom checklist review');
  if (!patient.bloodGroup) missing.push('Blood group');
  if (!patient.phone) missing.push('Contact number');

  if (!latest) {
    missing.push('Core liver panel (Total/Direct Bilirubin, ALT, AST, ALP, GGT)');
    missing.push('Liver function & renal panel (Albumin, INR, Creatinine)');
  } else {
    if (!latest.totalBilirubin || !latest.directBilirubin) missing.push('Total/Direct Bilirubin');
    if (!latest.alt || !latest.ast) missing.push('ALT / AST enzymes');
    if (!latest.albumin || !latest.inr) missing.push('Albumin / INR');
    if (!latest.creatinine) missing.push('Serum Creatinine');

    const daysOld = (Date.now() - new Date(latest.recordedAt).getTime()) / 86400000;
    if (daysOld > 7) outdated.push(`Last lab is ${Math.floor(daysOld)} days old (>7d)`);
  }

  const hasFollowUp = followUps.some(
    (f) => f.patientType === 'adult' && f.patientId === patient.id && f.status !== 'cancelled'
  );
  if (!hasFollowUp && (patient.status === 'active' || patient.status === 'monitored')) {
    missing.push('Scheduled follow-up');
  }

  const totalChecks = 8;
  const penalty = Math.min(totalChecks, missing.length + outdated.length * 0.5);
  const score = Math.max(0, Math.round(((totalChecks - penalty) / totalChecks) * 100));

  return {
    patientType: 'adult',
    patientId: patient.id,
    code: patient.patientCode,
    name: patient.fullName,
    score,
    missingItems: missing,
    outdatedItems: outdated,
    canPredict: Boolean(latest && latest.totalBilirubin > 0 && latest.inr > 0 && latest.albumin > 0),
  };
}

export function evaluateNeonatalCompleteness(
  baby: NeonatalPatient,
  measurements: NeonatalMeasurement[],
  followUps: FollowUpRecord[]
): CompletenessReport {
  const missing: string[] = [];
  const outdated: string[] = [];
  const latest = [...measurements].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  )[0];

  if (baby.coombsResult === 'Pending') missing.push('Coombs test result');
  if (!baby.motherBloodGroup) missing.push("Mother's blood group");
  if (!latest) {
    missing.push('TSB / Direct bilirubin measurement');
    missing.push('Feeding & hydration assessment');
  } else {
    if (!latest.tsbMgDl) missing.push('Total Serum Bilirubin (TSB)');
    if (!latest.feedingFrequencyPerDay) missing.push('Feeding frequency / 24h');
    const hoursOld = (Date.now() - new Date(latest.recordedAt).getTime()) / 3600000;
    if (hoursOld > 24 && (baby.status === 'active' || baby.status === 'monitored')) {
      outdated.push(`Last reading is ${Math.floor(hoursOld)}h old (>24h)`);
    }
  }
  const hasFollowUp = followUps.some(
    (f) => f.patientType === 'neonatal' && f.patientId === baby.id && f.status !== 'cancelled'
  );
  if (!hasFollowUp && (baby.status === 'active' || baby.status === 'monitored')) {
    missing.push('Neonatal follow-up schedule');
  }

  const totalChecks = 6;
  const penalty = Math.min(totalChecks, missing.length + outdated.length * 0.5);
  const score = Math.max(0, Math.round(((totalChecks - penalty) / totalChecks) * 100));

  return {
    patientType: 'neonatal',
    patientId: baby.id,
    code: baby.babyCode,
    name: baby.babyName,
    score,
    missingItems: missing,
    outdatedItems: outdated,
    canPredict: Boolean(latest && latest.tsbMgDl > 0 && latest.ageHours >= 0),
  };
}

/** Transparent rule-based preview engine used ONLY when FastAPI ML server is offline */
export function runDemoAdultRules(patient: AdultPatient, lab: AdultLabRecord) {
  let pts = 0;
  const factors: ContributingFactor[] = [];
  const addFactor = (feature: string, value: number | string, impact: number) => {
    pts += impact;
    factors.push({
      feature,
      value,
      impact: Math.round(impact * 10) / 10,
      direction: impact >= 0 ? 'increases_risk' : 'reduces_risk',
      method: 'Clinical Rule Weight (Demo Mode)',
    });
  };

  if (lab.totalBilirubin > 12) addFactor('Total Bilirubin (mg/dL)', lab.totalBilirubin, 32);
  else if (lab.totalBilirubin > 5) addFactor('Total Bilirubin (mg/dL)', lab.totalBilirubin, 20);
  else if (lab.totalBilirubin > 1.2) addFactor('Total Bilirubin (mg/dL)', lab.totalBilirubin, 9);
  else addFactor('Total Bilirubin (mg/dL)', lab.totalBilirubin, -4);

  if (lab.inr >= 2.0) addFactor('INR', lab.inr, 26);
  else if (lab.inr > 1.4) addFactor('INR', lab.inr, 15);
  else if (lab.inr > 1.2) addFactor('INR', lab.inr, 6);

  if (lab.albumin < 2.5) addFactor('Albumin (g/dL)', lab.albumin, 18);
  else if (lab.albumin < 3.5) addFactor('Albumin (g/dL)', lab.albumin, 9);
  else addFactor('Albumin (g/dL)', lab.albumin, -3);

  if (lab.creatinine >= 2.0) addFactor('Creatinine (mg/dL)', lab.creatinine, 14);
  else if (lab.creatinine > 1.2) addFactor('Creatinine (mg/dL)', lab.creatinine, 7);

  if (lab.alt > 300 || lab.ast > 300) addFactor('ALT / AST (U/L)', `${lab.alt} / ${lab.ast}`, 12);
  else if (lab.alt > 80 || lab.ast > 80) addFactor('ALT / AST (U/L)', `${lab.alt} / ${lab.ast}`, 6);

  const symCount = Object.values(patient.symptoms).filter(Boolean).length;
  if (symCount > 0) addFactor('Active Symptoms Count', symCount, symCount * 1.4);
  if (patient.history.liverDisease || patient.history.hepatitisHistory) {
    addFactor('Prior Liver / Hepatitis Hx', 'Yes', 8);
  }
  if (patient.history.alcoholHistory) {
    addFactor('Alcohol History', 'Yes', 6);
  }
  if (patient.age >= 60) addFactor('Age (years)', patient.age, 5);

  const score = Math.min(100, Math.max(4, Math.round(pts)));
  let riskCategory: RiskCategory = 'low';
  if (score >= 72) riskCategory = 'critical';
  else if (score >= 48) riskCategory = 'high';
  else if (score >= 24) riskCategory = 'moderate';

  const abnormalFlags = ADULT_LAB_FIELDS.filter((m) => {
    const val = lab[m.key];
    return typeof val === 'number' && getLabFlag(m, val) !== 'normal';
  }).map((m) => `${m.shortLabel}: ${lab[m.key]} ${m.unit} (${getLabFlag(m, lab[m.key]).toUpperCase()})`);

  const steps: Record<RiskCategory, string> = {
    low: 'Routine hepatology monitoring and repeat LFT if symptoms develop or worsen.',
    moderate: 'Schedule physician review within 24–48 hours; evaluate viral, biliary, and medication etiologies.',
    high: 'Urgent specialist evaluation advised. Consider abdominal ultrasound and serial LFT/INR trends.',
    critical: 'Immediate clinical escalation required. Evaluate for acute liver injury, coagulopathy, or sepsis.',
  };

  return {
    modelMode: 'demo_clinical_rules' as const,
    modelVersion: 'Demo-Rule-Preview v1.0 (Non-ML)',
    riskCategory,
    riskScore: score,
    confidence: null,
    contributingFactors: factors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
    abnormalFlags,
    clinicalNextSteps: steps[riskCategory],
  };
}

/** Separate rule-based preview engine for Neonatal Jaundice */
export function runDemoNeonatalRules(baby: NeonatalPatient, m: NeonatalMeasurement) {
  let pts = 0;
  const factors: ContributingFactor[] = [];
  const addFactor = (feature: string, value: number | string, impact: number) => {
    pts += impact;
    factors.push({
      feature,
      value,
      impact: Math.round(impact * 10) / 10,
      direction: impact >= 0 ? 'increases_risk' : 'reduces_risk',
      method: 'Neonatal Rule Weight (Demo Mode)',
    });
  };

  // Approximate hour & gestational-age contextual reference (educational prototype only)
  const contextualRef = Math.min(18, 5 + m.ageHours * 0.11) - Math.max(0, (38 - baby.gestationalAgeWeeks) * 0.9);
  const delta = Math.round((m.tsbMgDl - contextualRef) * 10) / 10;

  if (delta >= 4) addFactor('TSB vs Age/GA Reference', `${m.tsbMgDl} mg/dL (+${delta})`, 36);
  else if (delta >= 1.5) addFactor('TSB vs Age/GA Reference', `${m.tsbMgDl} mg/dL (+${delta})`, 22);
  else if (delta >= -0.5) addFactor('TSB vs Age/GA Reference', `${m.tsbMgDl} mg/dL`, 10);
  else addFactor('TSB vs Age/GA Reference', `${m.tsbMgDl} mg/dL (${delta})`, -4);

  if (baby.gestationalAgeWeeks < 35) addFactor('Gestational Age (weeks)', baby.gestationalAgeWeeks, 16);
  else if (baby.gestationalAgeWeeks < 38) addFactor('Gestational Age (weeks)', baby.gestationalAgeWeeks, 8);

  if (baby.bloodIncompatibility || baby.coombsResult === 'Positive') {
    addFactor('Blood Incompatibility / Coombs', baby.coombsResult, 16);
  }
  if (m.infectionSigns) addFactor('Infection Signs', 'Present', 16);
  if (m.dehydrationSigns) addFactor('Dehydration Signs', 'Present', 12);
  if (m.feedingFrequencyPerDay < 7) addFactor('Low Feeding Frequency', `${m.feedingFrequencyPerDay}/24h`, 9);

  const weightLossPct = ((baby.birthWeightG - m.currentWeightG) / baby.birthWeightG) * 100;
  if (weightLossPct > 10) addFactor('Weight Loss vs Birth', `${weightLossPct.toFixed(1)}%`, 10);

  const score = Math.min(100, Math.max(4, Math.round(pts)));
  let riskCategory: RiskCategory = 'low';
  if (score >= 70) riskCategory = 'critical';
  else if (score >= 46) riskCategory = 'high';
  else if (score >= 22) riskCategory = 'moderate';

  const flags: string[] = [];
  if (delta >= 1.5) flags.push(`TSB ${m.tsbMgDl} mg/dL elevated for ${m.ageHours}h / ${baby.gestationalAgeWeeks}w GA`);
  if (m.directBilirubin > 1.0) flags.push(`Direct Bilirubin elevated (${m.directBilirubin} mg/dL)`);
  if (baby.bloodIncompatibility) flags.push('Blood group incompatibility');
  if (m.dehydrationSigns) flags.push('Dehydration indicators present');
  if (m.infectionSigns) flags.push('Infection signs noted');

  const steps: Record<RiskCategory, string> = {
    low: 'Routine feeding support and repeat bilirubin check per age-in-hours protocol.',
    moderate: 'Close repeat TSB/TcB monitoring; review feeding adequacy and hydration.',
    high: 'Prompt neonatologist evaluation; assess phototherapy threshold using clinical nomogram.',
    critical: 'Urgent NICU clinical review. Evaluate immediate intensive phototherapy per protocol.',
  };

  return {
    modelMode: 'demo_clinical_rules' as const,
    modelVersion: 'Neonatal-Rule-Preview v1.0 (Non-ML)',
    riskCategory,
    riskScore: score,
    confidence: null,
    contributingFactors: factors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
    abnormalFlags: flags,
    clinicalNextSteps: steps[riskCategory],
  };
}

export function pearsonCorrelation(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length || xs.length < 3) return null;
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den === 0) return null;
  return Math.round((num / den) * 100) / 100;
}
