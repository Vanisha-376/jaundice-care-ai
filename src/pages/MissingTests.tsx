import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { evaluateAdultCompleteness, evaluateNeonatalCompleteness } from '../lib/clinicalRules';
import { PageHeader, Panel } from '../components/ui/Primitives';

export const MissingTests: React.FC = () => {
  const { adultPatients, adultLabs, neonatalPatients, neonatalMeasurements, followUps } = useApp();

  const reports = [
    ...adultPatients.map((p) =>
      evaluateAdultCompleteness(
        p,
        adultLabs.filter((l) => l.patientId === p.id),
        followUps
      )
    ),
    ...neonatalPatients.map((b) =>
      evaluateNeonatalCompleteness(
        b,
        neonatalMeasurements.filter((m) => m.babyId === b.id),
        followUps
      )
    ),
  ].sort((a, b) => a.score - b.score);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Missing Test Identifier"
        subtitle="Prevents misleading risk assessments by flagging incomplete or outdated clinical data."
        badge="Innovation"
      />

      <Panel title="Assessment Readiness Audit">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="bg-[#F6F8FA] text-[#475569] text-[10.5px] uppercase border-b border-[#E2E8F0]">
              <tr>
                <th className="px-3 py-2">Patient</th>
                <th className="px-3 py-2">Cohort</th>
                <th className="px-3 py-2">Completeness</th>
                <th className="px-3 py-2">Missing / Outdated Items</th>
                <th className="px-3 py-2">Prediction Ready</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {reports.map((r) => (
                <tr key={`${r.patientType}-${r.patientId}`}>
                  <td className="px-3 py-2.5">
                    <span className="font-mono font-medium text-[#0F2942]">{r.code}</span>
                    <span className="ml-2 text-[#475569]">{r.name}</span>
                  </td>
                  <td className="px-3 py-2.5 uppercase text-[10.5px] font-semibold text-[#475569]">{r.patientType}</td>
                  <td className="px-3 py-2.5 tabular-nums">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-slate-200 rounded overflow-hidden">
                        <div
                          className={`h-full ${r.score >= 85 ? 'bg-[#15803D]' : r.score >= 60 ? 'bg-[#B45309]' : 'bg-[#B91C1C]'}`}
                          style={{ width: `${r.score}%` }}
                        />
                      </div>
                      <span className="font-semibold">{r.score}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[#475569]">
                    {r.missingItems.length === 0 && r.outdatedItems.length === 0 ? (
                      <span className="text-[#15803D] font-medium">All essential items recorded</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {[...r.missingItems, ...r.outdatedItems].map((m) => (
                          <span key={m} className="px-1.5 py-0.5 text-[10.5px] rounded bg-amber-50 text-[#B45309] border border-amber-200">{m}</span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {r.canPredict ? (
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-medium"><CheckCircle2 className="w-3.5 h-3.5" /> Ready</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#B91C1C] font-medium"><AlertCircle className="w-3.5 h-3.5" /> Blocked</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <Link
                      to={r.patientType === 'adult' ? `/adult/assessment?patientId=${r.patientId}` : `/neonatal/assessment?babyId=${r.patientId}`}
                      className="text-[#0D7377] font-semibold hover:underline"
                    >
                      Complete Data →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};
