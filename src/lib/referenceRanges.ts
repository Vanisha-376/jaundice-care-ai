import { AdultLabRecord } from '../types/clinical';

export interface LabFieldMeta {
  key: keyof Pick<
    AdultLabRecord,
    | 'totalBilirubin'
    | 'directBilirubin'
    | 'indirectBilirubin'
    | 'alt'
    | 'ast'
    | 'alp'
    | 'ggt'
    | 'albumin'
    | 'inr'
    | 'creatinine'
    | 'urea'
    | 'hemoglobin'
    | 'wbc'
    | 'platelets'
  >;
  label: string;
  shortLabel: string;
  unit: string;
  min: number;
  max: number;
  critLow?: number;
  critHigh?: number;
  group: 'liver' | 'function' | 'cbc';
}

export const ADULT_LAB_FIELDS: LabFieldMeta[] = [
  { key: 'totalBilirubin', label: 'Total Bilirubin', shortLabel: 'T. Bilirubin', unit: 'mg/dL', min: 0.1, max: 1.2, critHigh: 10.0, group: 'liver' },
  { key: 'directBilirubin', label: 'Direct Bilirubin', shortLabel: 'D. Bilirubin', unit: 'mg/dL', min: 0.0, max: 0.3, critHigh: 5.0, group: 'liver' },
  { key: 'indirectBilirubin', label: 'Indirect Bilirubin', shortLabel: 'I. Bilirubin', unit: 'mg/dL', min: 0.1, max: 0.9, critHigh: 6.0, group: 'liver' },
  { key: 'alt', label: 'ALT (SGPT)', shortLabel: 'ALT', unit: 'U/L', min: 7, max: 40, critHigh: 500, group: 'liver' },
  { key: 'ast', label: 'AST (SGOT)', shortLabel: 'AST', unit: 'U/L', min: 10, max: 40, critHigh: 500, group: 'liver' },
  { key: 'alp', label: 'Alkaline Phosphatase (ALP)', shortLabel: 'ALP', unit: 'U/L', min: 44, max: 147, critHigh: 600, group: 'liver' },
  { key: 'ggt', label: 'GGT', shortLabel: 'GGT', unit: 'U/L', min: 9, max: 48, critHigh: 400, group: 'liver' },
  { key: 'albumin', label: 'Albumin', shortLabel: 'Albumin', unit: 'g/dL', min: 3.5, max: 5.2, critLow: 2.2, group: 'function' },
  { key: 'inr', label: 'INR', shortLabel: 'INR', unit: 'ratio', min: 0.8, max: 1.2, critHigh: 2.5, group: 'function' },
  { key: 'creatinine', label: 'Creatinine', shortLabel: 'Creatinine', unit: 'mg/dL', min: 0.6, max: 1.2, critHigh: 3.0, group: 'function' },
  { key: 'urea', label: 'Blood Urea', shortLabel: 'Urea', unit: 'mg/dL', min: 15, max: 40, critHigh: 100, group: 'function' },
  { key: 'hemoglobin', label: 'Hemoglobin', shortLabel: 'Hb', unit: 'g/dL', min: 12.0, max: 16.5, critLow: 7.5, group: 'cbc' },
  { key: 'wbc', label: 'WBC Count', shortLabel: 'WBC', unit: '10³/µL', min: 4.0, max: 11.0, critLow: 2.0, critHigh: 25.0, group: 'cbc' },
  { key: 'platelets', label: 'Platelets', shortLabel: 'Platelets', unit: '10³/µL', min: 150, max: 450, critLow: 50, group: 'cbc' },
];

export type LabFlag = 'normal' | 'low' | 'high' | 'critical';

export function getLabFlag(meta: LabFieldMeta, value: number): LabFlag {
  if (meta.critHigh !== undefined && value >= meta.critHigh) return 'critical';
  if (meta.critLow !== undefined && value <= meta.critLow) return 'critical';
  if (value > meta.max) return 'high';
  if (value < meta.min) return 'low';
  return 'normal';
}

export function flagBadgeClass(flag: LabFlag): string {
  switch (flag) {
    case 'critical':
      return 'bg-red-50 text-[#B91C1C] border border-red-200';
    case 'high':
      return 'bg-amber-50 text-[#B45309] border border-amber-200';
    case 'low':
      return 'bg-sky-50 text-[#0F2942] border border-sky-200';
    default:
      return 'bg-emerald-50 text-[#15803D] border border-emerald-200';
  }
}

export function formatRefRange(meta: LabFieldMeta): string {
  return `${meta.min}–${meta.max} ${meta.unit}`;
}

export function computeAgeHours(birthDatetime: string, refDatetime?: string): number {
  const start = new Date(birthDatetime).getTime();
  const end = refDatetime ? new Date(refDatetime).getTime() : Date.now();
  return Math.max(0, Math.round(((end - start) / 3600000) * 10) / 10);
}
