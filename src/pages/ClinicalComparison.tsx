import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { ADULT_LAB_FIELDS, formatRefRange, getLabFlag } from '../lib/referenceRanges';
import { PageHeader, Panel } from '../components/ui/Primitives';

export const ClinicalComparison: React.FC = () => {
  const { adultPatients, adultLabs } = useApp();
  const [patientId, setPatientId] = useState(adultPatients[0]?.id ?? '');

  const labs = useMemo(
    () =>
      adultLabs
        .filter((l) => l.patientId === patientId)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()),
    [adultLabs, patientId]
  );

  const [currId, setCurrId] = useState('');
  const [prevId, setPrevId] = useState('');

  const curr = labs.find((l) => l.id === currId) ?? labs[0];
  const prev = labs.find((l) => l.id === prevId) ?? labs[1] ?? labs[0];

  const rows = ADULT_LAB_FIELDS.map((meta) => {
    const pv = prev ? prev[meta.key] : 0;
    const cv = curr ? curr[meta.key] : 0;
    const delta = Math.round((cv - pv) * 100) / 100;
    const pct = pv !== 0 ? Math.round((delta / pv) * 1000) / 10 : 0;
    const prevFlag = prev ? getLabFlag(meta, pv) : 'normal';
    const currFlag = curr ? getLabFlag(meta, cv) : 'normal';
    let transition = 'Unchanged';
    if (prevFlag === 'normal' && currFlag !== 'normal') transition = 'Newly Abnormal';
    else if (prevFlag !== 'normal' && currFlag === 'normal') transition = 'Resolved to Normal';
    else if (currFlag === 'critical' && prevFlag !== 'critical') transition = 'Worsened (Critical)';
    else if (currFlag !== 'normal') transition = 'Still Abnormal';
    else transition = 'Within Reference';
    return { meta, pv, cv, delta, pct, transition, currFlag };
  });

  const barData = rows
    .filter((r) => ['totalBilirubin', 'directBilirubin', 'alt', 'ast', 'albumin', 'inr'].includes(r.meta.key))
    .map((r) => ({ name: r.meta.shortLabel, Previous: r.pv, Current: r.cv }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Smart Clinical Comparison"
        subtitle="Compare any two laboratory panels side-by-side to catch newly abnormal or worsening trends."
        badge="Innovation"
        actions={
          <select value={patientId} onChange={(e) => { setPatientId(e.target.value); setCurrId(''); setPrevId(''); }} className="px-3 py-1.5 border border-[#E2E8F0] rounded bg-white text-[12.5px]">
            {adultPatients.map((p) => (
              <option key={p.id} value={p.id}>{p.patientCode} — {p.fullName}</option>
            ))}
          </select>
        }
      />

      {labs.length < 2 ? (
        <Panel title="Insufficient Readings">
          <p className="text-[12.5px] text-[#475569]">Add at least two laboratory panels for this patient to run a comparison.</p>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white border border-[#E2E8F0] rounded-lg p-3 text-[12.5px]">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#475569] mb-1">Previous Reading</label>
              <select value={prev?.id ?? ''} onChange={(e) => setPrevId(e.target.value)} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white tabular-nums">
                {labs.map((l) => <option key={l.id} value={l.id}>{l.recordedAt.slice(0, 10)} — T.Bili {l.totalBilirubin} mg/dL</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#475569] mb-1">Current Reading</label>
              <select value={curr?.id ?? ''} onChange={(e) => setCurrId(e.target.value)} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white tabular-nums">
                {labs.map((l) => <option key={l.id} value={l.id}>{l.recordedAt.slice(0, 10)} — T.Bili {l.totalBilirubin} mg/dL</option>)}
              </select>
            </div>
          </div>

          <Panel title="Comparison Matrix">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead className="bg-[#F6F8FA] text-[#475569] text-[10.5px] uppercase border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2">Parameter</th>
                    <th className="px-3 py-2">Previous</th>
                    <th className="px-3 py-2">Current</th>
                    <th className="px-3 py-2">Change (Δ / %)</th>
                    <th className="px-3 py-2">Reference</th>
                    <th className="px-3 py-2">Status Transition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                  {rows.map((r) => (
                    <tr key={r.meta.key}>
                      <td className="px-3 py-2 font-medium text-[#0F2942]">{r.meta.label}</td>
                      <td className="px-3 py-2 text-[#475569]">{r.pv}</td>
                      <td className="px-3 py-2 font-semibold">{r.cv} {r.meta.unit}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1 font-medium">
                          {r.delta > 0 ? <ArrowUp className="w-3 h-3 text-[#B91C1C]" /> : r.delta < 0 ? <ArrowDown className="w-3 h-3 text-[#15803D]" /> : <Minus className="w-3 h-3 text-[#64748B]" />}
                          {r.delta > 0 ? `+${r.delta}` : r.delta} ({r.pct}%)
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#64748B]">{formatRefRange(r.meta)}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10.5px] font-semibold border ${
                            r.transition.includes('Newly') || r.transition.includes('Worsened')
                              ? 'bg-red-50 text-[#B91C1C] border-red-200'
                              : r.transition === 'Resolved to Normal'
                              ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                              : r.transition === 'Still Abnormal'
                              ? 'bg-amber-50 text-[#B45309] border-amber-200'
                              : 'bg-slate-50 text-[#475569] border-slate-200'
                          }`}
                        >
                          {r.transition}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Visual Delta Snapshot">
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Previous" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Current" fill="#0D7377" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
};
