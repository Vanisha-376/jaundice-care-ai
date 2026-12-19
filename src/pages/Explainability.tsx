import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { ClinicalBanner, PageHeader, Panel, RiskBadge } from '../components/ui/Primitives';

export const Explainability: React.FC = () => {
  const { predictions, adultPatients, neonatalPatients, currentUser } = useApp();
  const [selectedId, setSelectedId] = useState(predictions[0]?.id ?? '');
  const pred = predictions.find((p) => p.id === selectedId) ?? predictions[0];
  const isAnalyst = currentUser?.role === 'research_analyst';

  const labelFor = (patientType: 'adult' | 'neonatal', id: string) => {
    if (isAnalyst) return `${patientType.toUpperCase()} Cohort #${id.slice(-3)}`;
    if (patientType === 'adult') return adultPatients.find((p) => p.id === id)?.patientCode ?? id;
    return neonatalPatients.find((b) => b.id === id)?.babyCode ?? id;
  };

  const chartData = pred
    ? pred.contributingFactors.map((f) => ({
        name: f.feature,
        impact: f.impact,
      }))
    : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Explainable AI Attribution View"
        subtitle="Inspect feature contributions behind each saved Adult or Neonatal prediction."
        badge={pred?.modelMode === 'fastapi_ml' ? 'SHAP / ML' : 'Demo Rule Weights'}
        actions={
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="px-3 py-1.5 border border-[#E2E8F0] rounded bg-white text-[12px]">
            {predictions.map((p) => (
              <option key={p.id} value={p.id}>
                {labelFor(p.patientType, p.patientId)} · {p.patientType.toUpperCase()} · {p.riskCategory.toUpperCase()}
              </option>
            ))}
          </select>
        }
      />

      {pred?.modelMode !== 'fastapi_ml' && (
        <ClinicalBanner tone="warn">
          Showing <strong>transparent clinical rule weights</strong> (Demo Mode). Connect your Python FastAPI backend (<code className="font-mono">backend/main.py</code>) to view real <strong>SHAP TreeExplainer</strong> attributions from trained Random Forest / XGBoost models.
        </ClinicalBanner>
      )}

      {pred && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Panel
            title="Factor Contribution Chart"
            subtitle={`Positive values push toward higher risk · Method: ${pred.contributingFactors[0]?.method ?? 'N/A'}`}
            className="lg:col-span-8"
          >
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 24, left: 40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <ReferenceLine x={0} stroke="#0F2942" />
                  <Bar dataKey="impact" radius={[0, 3, 3, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.impact >= 0 ? '#B91C1C' : '#15803D'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Model Metadata &amp; Limits" className="lg:col-span-4">
            <div className="space-y-2.5 text-[12.5px]">
              <div className="flex justify-between"><span className="text-[#64748B]">Population</span><strong className="uppercase">{pred.patientType}</strong></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Risk Output</span><RiskBadge risk={pred.riskCategory} /></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Version</span><span className="font-mono text-[11.5px]">{pred.modelVersion}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Confidence</span><span className="tabular-nums font-medium">{pred.confidence !== null ? `${pred.confidence}%` : 'N/A (Demo)'}</span></div>
              <div className="pt-2 border-t border-[#E2E8F0]">
                <p className="font-semibold text-[#0F2942] mb-1">Key Limitations</p>
                <p className="text-[11.5px] text-[#475569] leading-relaxed">
                  Jaundice is a clinical sign with multiple distinct etiologies (hepatocellular, cholestatic, hemolytic). Feature attributions reflect statistical associations in the model and do not establish causal diagnosis.
                </p>
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
};
