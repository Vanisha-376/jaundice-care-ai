import { ADULT_LAB_FIELDS, LabFieldMeta } from './referenceRanges';

export interface ParsedLabItem {
  key: LabFieldMeta['key'];
  label: string;
  unit: string;
  value: number | null;
  status: 'found' | 'missing';
  rawMatch?: string;
}

const REGEX_MAP: Record<LabFieldMeta['key'], RegExp[]> = {
  totalBilirubin: [
    /total\s*bilirubin[^0-9]{0,20}(\d+(?:\.\d+)?)/i,
    /t\.?\s*bili(?:rubin)?[^0-9]{0,15}(\d+(?:\.\d+)?)/i,
    /bilirubin[\s,:-]*total[^0-9]{0,15}(\d+(?:\.\d+)?)/i,
  ],
  directBilirubin: [
    /direct\s*bilirubin[^0-9]{0,20}(\d+(?:\.\d+)?)/i,
    /d\.?\s*bili(?:rubin)?[^0-9]{0,15}(\d+(?:\.\d+)?)/i,
    /conjugated\s*bilirubin[^0-9]{0,15}(\d+(?:\.\d+)?)/i,
  ],
  indirectBilirubin: [
    /indirect\s*bilirubin[^0-9]{0,20}(\d+(?:\.\d+)?)/i,
    /unconjugated\s*bilirubin[^0-9]{0,15}(\d+(?:\.\d+)?)/i,
  ],
  alt: [/(?:\balt\b|\bsgpt\b)[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  ast: [/(?:\bast\b|\bsgot\b)[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  alp: [/(?:alkaline\s*phosphatase|\balp\b)[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  ggt: [/(?:\bggt\b|gamma\s*gt)[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  albumin: [/albumin[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  inr: [/\binr\b[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  creatinine: [/creatinine[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  urea: [/(?:blood\s*)?urea[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  hemoglobin: [/(?:hemoglobin|haemoglobin|\bhb\b)[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  wbc: [/(?:\bwbc\b|total\s*leucocyte)[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
  platelets: [/platelet(?:s)?[^0-9]{0,20}(\d+(?:\.\d+)?)/i],
};

export function parseLabText(rawText: string): ParsedLabItem[] {
  return ADULT_LAB_FIELDS.map((meta) => {
    const patterns = REGEX_MAP[meta.key];
    for (const pattern of patterns) {
      const match = rawText.match(pattern);
      if (match && match[1]) {
        const parsed = parseFloat(match[1]);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed < 5000) {
          return {
            key: meta.key,
            label: meta.label,
            unit: meta.unit,
            value: parsed,
            status: 'found',
            rawMatch: match[0].trim(),
          };
        }
      }
    }
    return {
      key: meta.key,
      label: meta.label,
      unit: meta.unit,
      value: null,
      status: 'missing',
    };
  });
}

export const SAMPLE_OCR_REPORT_TEXT = `
CITY CLINICAL DIAGNOSTICS LABORATORY
Liver Function & Renal Panel Report
Total Bilirubin : 8.4 mg/dL
Direct Bilirubin : 5.1 mg/dL
Indirect Bilirubin : 3.3 mg/dL
ALT (SGPT) : 215 U/L
AST (SGOT) : 188 U/L
Alkaline Phosphatase (ALP) : 312 U/L
GGT : 164 U/L
Albumin : 2.9 g/dL
INR : 1.55
Creatinine : 1.4 mg/dL
Blood Urea : 46 mg/dL
Hemoglobin : 11.4 g/dL
WBC : 12.6
Platelets : 142
`.trim();
