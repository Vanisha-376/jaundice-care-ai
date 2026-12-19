import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { evaluateAdultCompleteness } from '../lib/clinicalRules';
import { predictAdultRisk } from '../lib/predictionApi';
import { ClinicalBanner, PageHeader, Panel, RiskBadge } from '../components/ui/Primitives';

export const AdultPrediction: React.FC = () => {
  const { adultPatients, adultLabs, followUps, predictions, savePrediction, settings } = useApp();
  const [patientId, setPatientId] = useState(adultPatients[0]?.id ?? '');
  const [loading, setLoading] = useState(false);

  const patient = adultPatients.find((p) => p.id === patientId);
  const labs = useMemo(
    () =>
      adultLabs
        .filter((l) => l.patientId === patientId)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()),
    [adultLabs, patientId]
  );
  const latestLab = labs[0];

  const completeness = patient ? evaluateAdultCompleteness(patient, labs, followUps) : null;
  const history = predictions.filter((pr) => pr.patientType === 'adult' && pr.patientId === patientId);
  const latestPred = history[0];

  const handlePredict = async () => {
    if (!patient || !latestLab || !completeness?.canPredict) return;
    setLoading(true);
    try {
      const res = await predictAdultRisk(settings.mlApiUrl, patient, latestLab);
      savePrediction({
        patientType: 'adult',
        patientId: patient.id,
        modelMode: res.modelMode,
        modelVersion: res.modelVersion,
        riskCategory: res.riskCategory,
        riskScore: res.riskScore,
        confidence: res.confidence,
        inputSnapshot: {
          age: patient.age,
          totalBilirubin: latestLab.totalBilirubin,
          directBilirubin: latestLab.directBilirubin,
          alt: latestLab.alt,
          ast: latestLab.ast,
          albumin: latestLab.albumin,
          inr: latestLab.inr,
          creatinine: latestLab.creatinine,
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
        title="Adult Jaundice AI Risk Prediction"
        subtitle="Dedicated adult model endpoint (/api/v1/predict/adult) kept strictly separate from neonatal prediction."
        badge="Primary Module"
      />

      <ClinicalBanner tone="warn" title="Model Honesty &amp; Clinical Disclaimer">
        Attempts live connection to <code className="font-mono">{settings.mlApiUrl || '(unset)'}</code>. When unreachable, falls back to a clearly marked{' '}
        <strong>Demo Rule Preview (non-ML)</strong> with confidence reported as <code className="font-mono">N/A</code>. Never use unvalidated predictions for diagnosis.
      </ClinicalBanner>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="Assessment Input Snapshot" className="lg:col-span-5">
          <div className="space-y-3 text-[12.5px]">
            <div>
              <label className="block font-medium mb-1">Select Adult Patient</label>
              <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full px-2.5 py-2 border border-[#E2E8F0] rounded bg-white">
                {adultPatients.map((p) => (
                  <option key={p.id} value={p.id}>{p.patientCode} — {p.fullName} ({p.age}y)</option>
                ))}
              </select>
            </div>

            {completeness && !completeness.canPredict && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-[#991B1B] text-[12px]">
                <p className="font-semibold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Assessment incomplete</p>
                <p className="mt-1">Required clinical inputs (Total Bilirubin, INR, Albumin) are missing.</p>
                <Link to={`/adult/assessment?patientId=${patientId}`} className="inline-block mt-2 underline font-semibold">
                  Enter Missing Laboratory Data →
                </Link>
              </div>
            )}

            {latestLab && (
              <div className="grid grid-cols-2 gap-2 text-[12px] bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3 tabular-nums">
                <div><span className="text-[#64748B]">T. Bilirubin:</span> <strong>{latestLab.totalBilirubin} mg/dL</strong></div>
                <div><span className="text-[#64748B]">D. Bilirubin:</span> <strong>{latestLab.directBilirubin} mg/dL</strong></div>
                <div><span className="text-[#64748B]">ALT / AST:</span> <strong>{latestLab.alt} / {latestLab.ast}</strong></div>
                <div><span className="text-[#64748B]">ALP / GGT:</span> <strong>{latestLab.alp} / {latestLab.ggt}</strong></div>
                <div><span className="text-[#64748B]">Albumin:</span> <strong>{latestLab.albumin} g/dL</strong></div>
                <div><span className="text-[#64748B]">INR:</span> <strong>{latestLab.inr}</strong></div>
                <div><span className="text-[#64748B]">Creatinine:</span> <strong>{latestLab.creatinine} mg/dL</strong></div>
                <div><span className="text-[#64748B]">Completeness:</span> <strong>{completeness?.score}%</strong></div>
              </div>
            )}

            <button
              onClick={handlePredict}
              disabled={loading || !completeness?.canPredict}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-[#0D7377] hover:bg-[#09585B] disabled:opacity-50 text-white font-semibold"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Evaluating Model...' : 'Run Adult Risk Assessment'}
            </button>
          </div>
        </Panel>

        <Panel
          title="Latest Clinical Assessment Sheet"
          subtitle={latestPred ? `${latestPred.modelVersion} · ${new Date(latestPred.createdAt).toLocaleString()}` : 'No prediction recorded yet'}
          className="lg:col-span-7"
        >
          {!latestPred ? (
            <p className="text-[12.5px] text-[#475569] py-6 text-center">Click "Run Adult Risk Assessment" to evaluate this patient.</p>
          ) : (
            <div className="space-y-4 text-[12.5px]">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#F6F8FA] border border-[#E2E8F0] rounded-md">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-[#475569]">Risk Classification</p>
                  <div className="mt-1 flex items-center gap-2">
                    <RiskBadge risk={latestPred.riskCategory} />
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#E2E8F0]">
                      {latestPred.modelMode === 'fastapi_ml' ? 'LIVE FASTAPI ML' : 'DEMO RULES (NON-ML)'}
                    </span>
                  </div>
                </div>
                <div className="flex gap-5 tabular-nums text-right">
                  <div>
                    <p className="text-[10.5px] uppercase text-[#64748B]">Composite Index</p>
                    <p className="text-[18px] font-semibold text-[#0F2942]">{latestPred.riskScore ?? 'N/A'} / 100</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] uppercase text-[#64748B]">ML Confidence</p>
                    <p className="text-[18px] font-semibold text-[#0F2942]">
                      {latestPred.confidence !== null ? `${latestPred.confidence}%` : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="font-semibold text-[#0F2942] mb-1.5">Contributing Factors</p>
                <div className="space-y-1.5">
                  {latestPred.contributingFactors.slice(0, 6).map((f) => (
                    <div key={f.feature} className="flex items-center justify-between text-[12px] px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded">
                      <span>{f.feature} <span className="text-[#64748B] font-mono">({f.value})</span></span>
                      <span className={`font-semibold tabular-nums ${f.impact >= 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'}`}>
                        {f.impact >= 0 ? `+${f.impact}` : f.impact}
                      </span>
                    </div>
                  ))}
                </div>
                <Link to="/intelligence/explainability" className="inline-block mt-2 text-[11.5px] font-semibold text-[#0D7377] hover:underline">
                  Open Explainable AI Breakdown →
                </Link>
              </div>

              {latestPred.abnormalFlags.length > 0 && (
                <div>
                  <p className="font-semibold text-[#0F2942] mb-1">Abnormal Laboratory Flags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {latestPred.abnormalFlags.map((fl) => (
                      <span key={fl} className="px-2 py-0.5 text-[11px] rounded bg-amber-50 text-[#B45309] border border-amber-200">{fl}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3 rounded border border-[#BCE0E2] bg-[#F0F7F8]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0D7377]">Suggested Next Clinical Step (Physician Review Required)</p>
                <p className="mt-1 text-[#0F2942]">{latestPred.clinicalNextSteps}</p>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};
