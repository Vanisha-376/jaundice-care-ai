import {
  AdultLabRecord,
  AdultPatient,
  ContributingFactor,
  NeonatalMeasurement,
  NeonatalPatient,
  RiskCategory,
} from '../types/clinical';
import { runDemoAdultRules, runDemoNeonatalRules } from './clinicalRules';

export interface PredictionResponse {
  modelMode: 'fastapi_ml' | 'demo_clinical_rules';
  modelVersion: string;
  riskCategory: RiskCategory;
  riskScore: number | null;
  confidence: number | null;
  contributingFactors: ContributingFactor[];
  abnormalFlags: string[];
  clinicalNextSteps: string;
  isSyntheticTrainingData?: boolean;
}

export async function testMlConnection(baseUrl: string): Promise<{
  online: boolean;
  message: string;
  details?: Record<string, unknown>;
}> {
  const clean = baseUrl.replace(/\/+$/, '');
  if (!clean) return { online: false, message: 'No URL configured — Demo Rule Mode active.' };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(`${clean}/health`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return { online: false, message: `Server responded HTTP ${res.status}` };
    const data = await res.json();
    return {
      online: true,
      message: `Connected (Adult model: ${data.adult_model_loaded ? 'Loaded' : 'Missing'}, Neonatal model: ${data.neonatal_model_loaded ? 'Loaded' : 'Missing'}, SHAP: ${data.shap_available ? 'Yes' : 'No'})`,
      details: data,
    };
  } catch {
    return {
      online: false,
      message: 'Unreachable — running in clearly labeled Demo Rule Preview mode.',
    };
  }
}

export async function predictAdultRisk(
  baseUrl: string,
  patient: AdultPatient,
  lab: AdultLabRecord
): Promise<PredictionResponse> {
  const clean = baseUrl.replace(/\/+$/, '');
  if (clean) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(`${clean}/api/v1/predict/adult`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          age: patient.age,
          total_bilirubin: lab.totalBilirubin,
          direct_bilirubin: lab.directBilirubin,
          alt: lab.alt,
          ast: lab.ast,
          alp: lab.alp,
          ggt: lab.ggt,
          albumin: lab.albumin,
          inr: lab.inr,
          creatinine: lab.creatinine,
          symptom_count: Object.values(patient.symptoms).filter(Boolean).length,
          has_liver_history: patient.history.liverDisease || patient.history.hepatitisHistory ? 1 : 0,
          alcohol_history: patient.history.alcoholHistory ? 1 : 0,
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        const d = await res.json();
        return {
          modelMode: 'fastapi_ml',
          modelVersion: d.model_version,
          riskCategory: d.risk_category,
          riskScore: d.risk_score,
          confidence: d.confidence,
          contributingFactors: d.contributing_factors ?? [],
          abnormalFlags: d.abnormal_flags ?? [],
          clinicalNextSteps: d.clinical_next_steps,
          isSyntheticTrainingData: d.is_synthetic_training_data,
        };
      }
    } catch {
      // Fallback clearly to Demo Rule Preview
    }
  }
  return runDemoAdultRules(patient, lab);
}

export async function predictNeonatalRisk(
  baseUrl: string,
  baby: NeonatalPatient,
  measurement: NeonatalMeasurement
): Promise<PredictionResponse> {
  const clean = baseUrl.replace(/\/+$/, '');
  if (clean) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(`${clean}/api/v1/predict/neonatal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          age_hours: measurement.ageHours,
          gestational_age_weeks: baby.gestationalAgeWeeks,
          birth_weight_g: baby.birthWeightG,
          current_weight_g: measurement.currentWeightG,
          tsb_mg_dl: measurement.tsbMgDl,
          direct_bilirubin: measurement.directBilirubin,
          feeding_frequency_per_day: measurement.feedingFrequencyPerDay,
          blood_incompatibility: baby.bloodIncompatibility ? 1 : 0,
          dehydration_signs: measurement.dehydrationSigns ? 1 : 0,
          infection_signs: measurement.infectionSigns ? 1 : 0,
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        const d = await res.json();
        return {
          modelMode: 'fastapi_ml',
          modelVersion: d.model_version,
          riskCategory: d.risk_category,
          riskScore: d.risk_score,
          confidence: d.confidence,
          contributingFactors: d.contributing_factors ?? [],
          abnormalFlags: d.abnormal_flags ?? [],
          clinicalNextSteps: d.clinical_next_steps,
          isSyntheticTrainingData: d.is_synthetic_training_data,
        };
      }
    } catch {
      // Fallback clearly to Demo Rule Preview
    }
  }
  return runDemoNeonatalRules(baby, measurement);
}
