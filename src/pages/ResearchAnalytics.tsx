import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pearsonCorrelation } from '../lib/clinicalRules';
import { downloadCsv } from '../lib/exports';
import { ClinicalBanner, PageHeader, Panel, StatTile } from '../components/ui/Primitives';

const CORR_KEYS = ['totalBilirubin', 'alt', 'ast', 'albumin', 'inr', 'creatinine'] as const;

export const ResearchAnalytics: React.FC = () => {
  const { adultPatients, adultLabs, neonatalPatients, neonatalMeasurements, outcomes } = useApp();

  const anonymizedAdult = useMemo(
    () =>
      adultPatients.map((p, i) => {
        const latest = adultLabs
          .filter((l) => l.patientId === p.id)
          .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
        const out = outcomes.find((o) => o.patientType === 'adult' && o.patientId === p.id);
        return {
          cohort_id: `A-ANON-${String(i + 1).padStart(3, '0')}`,
          age: p.age,
          gender: p.gender,
          totalBilirubin: latest?.totalBilirubin ?? null,
          directBilirubin: latest?.directBilirubin ?? null,
          alt: latest?.alt ?? null,
          ast: latest?.ast ?? null,
          albumin: latest?.albumin ?? null,
          inr: latest?.inr ?? null,
          creatinine: latest?.creatinine ?? null,
          outcome: out?.outcome ?? 'unknown',
          is_demo: p.isDemo,
        };
      }),
    [adultPatients, adultLabs, outcomes]
  );

  const anonymizedNeo = useMemo(
    () =>
      neonatalPatients.map((b, i) => {
        const latest = neonatalMeasurements.filter((m) => m.babyId === b.id).sort((a, c) => c.ageHours - a.ageHours)[0];
        const out = outcomes.find((o) => o.patientType === 'neonatal' && o.patientId === b.id);
        return {
          cohort_id: `N-ANON-${String(i + 1).padStart(3, '0')}`,
          gestational_age_weeks: b.gestationalAgeWeeks,
          birth_weight_g: b.birthWeightG,
          blood_incompatibility: b.bloodIncompatibility,
          age_hours: latest?.ageHours ?? null,
          tsb_mg_dl: latest?.tsbMgDl ?? null,
          outcome: out?.outcome ?? 'unknown',
          is_demo: b.isDemo,
        };
      }),
    [neonatalPatients, neonatalMeasurements, outcomes]
  );

  const matrix = useMemo(() => {
    const complete = anonymizedAdult.filter((r) => CORR_KEYS.every((k) => typeof r[k] === 'number'));
    return CORR_KEYS.map((rowK) => ({
      rowK,
      values: CORR_KEYS.map((colK) => ({
        colK,
        r: pearsonCorrelation(
          complete.map((x) => x[rowK] as number),
          complete.map((x) => x[colK] as number)
        ),
      })),
    }));
  }, [anonymizedAdult]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Research Analytics &amp; Anonymized Datasets"
        subtitle="Zero PII exposed — safe cohort statistics, correlation matrix, and CSV dataset exports."
        badge="De-Identified"
        actions={
          <div className="flex gap-2">
            <button
              onClick={() => downloadCsv('jaundice_adult_anonymized.csv', anonymizedAdult)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0F2942] text-white text-[12px] font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Adult CSV
            </button>
            <button
              onClick={() => downloadCsv('jaundice_neonatal_anonymized.csv', anonymizedNeo)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0D7377] text-white text-[12px] font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Neonatal CSV
            </button>
          </div>
        }
      />

      <ClinicalBanner tone="ok">
        All patient names, phone numbers, emails, and addresses are stripped before rendering or exporting datasets.
      </ClinicalBanner>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Adult Rows" value={anonymizedAdult.length} />
        <StatTile label="Neonatal Rows" value={anonymizedNeo.length} tone="teal" />
        <StatTile label="Adult Missing Labs" value={anonymizedAdult.filter((r) => r.totalBilirubin === null).length} tone="warn" />
        <StatTile label="Demo Tagged Rows" value={anonymizedAdult.filter((r) => r.is_demo).length + anonymizedNeo.filter((r) => r.is_demo).length} />
      </div>

      <Panel title="Adult Lab Pearson Correlation Matrix (r)" subtitle="Computed live from latest adult lab snapshot">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-[11.5px] border-collapse tabular-nums">
            <thead>
              <tr>
                <th className="p-2 text-left text-[#475569]">Metric</th>
                {CORR_KEYS.map((k) => (
                  <th key={k} className="p-2 text-[#475569] font-medium">{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row) => (
                <tr key={row.rowK}>
                  <td className="p-2 text-left font-medium text-[#0F2942] border border-[#E2E8F0]">{row.rowK}</td>
                  {row.values.map(({ colK, r }) => {
                    const val = r ?? 0;
                    const bg =
                      val >= 0.7 ? 'rgba(13, 115, 119, 0.35)' :
                      val >= 0.3 ? 'rgba(13, 115, 119, 0.16)' :
                      val <= -0.5 ? 'rgba(185, 28, 28, 0.24)' :
                      val <= -0.2 ? 'rgba(185, 28, 28, 0.10)' :
                      '#FFFFFF';
                    return (
                      <td key={colK} style={{ backgroundColor: bg }} className="p-2 border border-[#E2E8F0] font-mono">
                        {r !== null ? r.toFixed(2) : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};
