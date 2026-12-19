import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { predictNeonatalRisk } from '../lib/predictionApi';
import { ClinicalBanner, PageHeader, Panel, RiskBadge } from '../components/ui/Primitives';

export const NeonatalPrediction: React.FC = () => {
  const { neonatalPatients, neonatalMeasurements, predictions, savePrediction, settings } = useApp();
  const [babyId, setBabyId] = useState(neonatalPatients[0]?.id ?? '');
  const [loading, setLoading] = useState(false);

  const baby = neonatalPatients.find((b) => b.id === babyId);
  const latest = useMemo(
    () =>
      neonatalMeasurements
        .filter((m) => m.babyId === babyId)
        .sort((a, b) => b.ageHours - a.ageHours)[0],
    [neonatalMeasurements, babyId]
  );

  const latestPred = predictions.find((p) => p.patientType === 'neonatal' && p.patientId === babyId);

  const run = async () => {
    if (!baby || !latest) return;
    setLoading(true);
    try {
      const res = await predictNeonatalRisk(settings.mlApiUrl, baby, latest);
      savePrediction({
        patientType: 'neonatal',
        patientId: baby.id,
        modelMode: res.modelMode,
        modelVersion: res.modelVersion,
        riskCategory: res.riskCategory,
        riskScore: res.riskScore,
        confidence: res.confidence,
        inputSnapshot: {
          ageHours: latest.ageHours,
          gestationalAgeWeeks: baby.gestationalAgeWeeks,
          tsbMgDl: latest.tsbMgDl,
          birthWeightG: baby.birthWeightG,
        },
        contributingFactors: res.contributingFactors,
        abnormalFlags: res.abnormalFlags,
        clinicalNextSteps: res.clinicalNextSteps,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Neonatal AI Risk Prediction"
        subtitle="Dedicated neonatal model endpoint (/api/v1/predict/neonatal) — isolated from adult predictions."
        badge="Secondary Module"
      />
      <ClinicalBanner tone="warn">
        Uses hour-of-life and gestational-age contextual features. Runs against <code className="font-mono">{settings.mlApiUrl}</code> when online, otherwise transparently runs in <strong>Demo Rule Preview</strong> mode.
      </ClinicalBanner>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="Newborn Inputs" className="lg:col-span-5">
          <div className="space-y-3 text-[12.5px]">
            <select value={babyId} onChange={(e) => setBabyId(e.target.value)} className="w-full px-2.5 py-2 border border-[#E2E8F0] rounded bg-white">
              {neonatalPatients.map((b) => (
                <option key={b.id} value={b.id}>{b.babyCode} — {b.babyName}</option>
              ))}
            </select>
            {baby && latest && (
              <div className="grid grid-cols-2 gap-2 p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded tabular-nums text-[12px]">
                <div>Age: <strong>{latest.ageHours} hrs</strong></div>
                <div>GA: <strong>{baby.gestationalAgeWeeks} wks</strong></div>
                <div>TSB: <strong>{latest.tsbMgDl} mg/dL</strong></div>
                <div>Direct: <strong>{latest.directBilirubin} mg/dL</strong></div>
                <div>Birth Wt: <strong>{baby.birthWeightG} g</strong></div>
                <div>Coombs: <strong>{baby.coombsResult}</strong></div>
              </div>
            )}
            <button onClick={run} disabled={loading || !latest} className="w-full py-2.5 rounded-md bg-[#0D7377] hover:bg-[#09585B] text-white font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50">
              <Sparkles className="w-4 h-4" />
              {loading ? 'Evaluating...' : 'Run Neonatal Risk Assessment'}
            </button>
          </div>
        </Panel>

        <Panel title="Neonatal Assessment Output" className="lg:col-span-7">
          {!latestPred ? (
            <p className="text-[12.5px] text-[#64748B] py-6 text-center">No assessment recorded yet.</p>
          ) : (
            <div className="space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between p-3 bg-[#F6F8FA] border border-[#E2E8F0] rounded">
                <div className="flex items-center gap-2">
                  <RiskBadge risk={latestPred.riskCategory} />
                  <span className="text-[11px] font-mono px-2 py-0.5 bg-white border border-[#E2E8F0] rounded">
                    {latestPred.modelMode === 'fastapi_ml' ? 'LIVE ML API' : 'DEMO RULES'}
                  </span>
                </div>
                <span className="tabular-nums font-semibold text-[#0F2942]">Score: {latestPred.riskScore ?? 'N/A'}/100</span>
              </div>
              <div className="space-y-1.5">
                {latestPred.contributingFactors.map((f) => (
                  <div key={f.feature} className="flex justify-between px-2.5 py-1.5 border border-[#E2E8F0] rounded text-[12px]">
                    <span>{f.feature} <span className="text-[#64748B]">({f.value})</span></span>
                    <span className={`font-semibold tabular-nums ${f.impact >= 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'}`}>
                      {f.impact >= 0 ? `+${f.impact}` : f.impact}
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-3 bg-[#F0F7F8] border border-[#BCE0E2] rounded">
                <p className="font-semibold text-[#0D7377] text-[11px] uppercase">Suggested Clinical Step</p>
                <p className="mt-0.5">{latestPred.clinicalNextSteps}</p>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};
