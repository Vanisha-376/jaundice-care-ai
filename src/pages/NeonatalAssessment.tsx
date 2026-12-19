import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeAgeHours } from '../lib/referenceRanges';
import { ClinicalBanner, PageHeader, Panel } from '../components/ui/Primitives';

export const NeonatalAssessment: React.FC = () => {
  const [params] = useSearchParams();
  const { neonatalPatients, neonatalMeasurements, addNeonatalMeasurement, treatments, addTreatment } = useApp();
  const [babyId, setBabyId] = useState(params.get('babyId') || neonatalPatients[0]?.id || '');
  const baby = neonatalPatients.find((b) => b.id === babyId);

  const [form, setForm] = useState({
    ageHours: baby ? computeAgeHours(baby.birthDatetime) : 48,
    tsbMgDl: 11.2,
    directBilirubin: 0.6,
    tcbMgDl: 11.5,
    currentWeightG: baby?.currentWeightG ?? 2800,
    feedingFrequencyPerDay: 8,
    dehydrationSigns: false,
    infectionSigns: false,
    notes: '',
  });

  const series = useMemo(
    () =>
      neonatalMeasurements
        .filter((m) => m.babyId === babyId)
        .sort((a, b) => a.ageHours - b.ageHours),
    [neonatalMeasurements, babyId]
  );

  const photoSessions = treatments.filter((t) => t.patientType === 'neonatal' && t.patientId === babyId);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!babyId) return;
    addNeonatalMeasurement({
      babyId,
      recordedAt: new Date().toISOString(),
      ...form,
      isDemo: false,
    });
    setForm((f) => ({ ...f, notes: '' }));
  };

  const startPhototherapy = () => {
    if (!babyId) return;
    addTreatment({
      patientType: 'neonatal',
      patientId: babyId,
      treatmentType: 'Phototherapy',
      medicationOrProtocol: 'Double-surface LED Phototherapy',
      doseOrIntensity: '32 µW/cm²/nm',
      startDatetime: new Date().toISOString(),
      doctorObservations: 'Initiated per clinician review; eye shield confirmed.',
      responseNotes: 'Repeat TSB scheduled in 6h.',
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Neonatal Bilirubin Monitoring"
        subtitle="Age-in-hours TSB/TcB serial tracking with gestational-age context and phototherapy log."
        actions={
          <select value={babyId} onChange={(e) => setBabyId(e.target.value)} className="px-3 py-1.5 border border-[#E2E8F0] rounded bg-white text-[12.5px]">
            {neonatalPatients.map((b) => (
              <option key={b.id} value={b.id}>{b.babyCode} — {b.babyName} (GA {b.gestationalAgeWeeks}w)</option>
            ))}
          </select>
        }
      />

      <ClinicalBanner tone="info">
        Neonatal bilirubin interpretation depends on <strong>age in hours</strong>, <strong>gestational age</strong>, and clinical risk factors — do not rely on a single fixed threshold.
      </ClinicalBanner>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Panel title="Record New Measurement" className="xl:col-span-4">
          <form onSubmit={handleAdd} className="space-y-2.5 text-[12px]">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium mb-1">Age (hours)</label>
                <input type="number" step="0.5" value={form.ageHours} onChange={(e) => setForm({ ...form, ageHours: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
              <div>
                <label className="block font-medium mb-1">TSB (mg/dL)</label>
                <input type="number" step="0.1" value={form.tsbMgDl} onChange={(e) => setForm({ ...form, tsbMgDl: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
              <div>
                <label className="block font-medium mb-1">Direct Bili (mg/dL)</label>
                <input type="number" step="0.1" value={form.directBilirubin} onChange={(e) => setForm({ ...form, directBilirubin: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
              <div>
                <label className="block font-medium mb-1">TcB (mg/dL)</label>
                <input type="number" step="0.1" value={form.tcbMgDl} onChange={(e) => setForm({ ...form, tcbMgDl: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
              <div>
                <label className="block font-medium mb-1">Current Wt (g)</label>
                <input type="number" value={form.currentWeightG} onChange={(e) => setForm({ ...form, currentWeightG: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
              <div>
                <label className="block font-medium mb-1">Feeds / 24h</label>
                <input type="number" value={form.feedingFrequencyPerDay} onChange={(e) => setForm({ ...form, feedingFrequencyPerDay: Number(e.target.value) })} className="w-full px-2 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
            </div>
            <div className="flex gap-4 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.dehydrationSigns} onChange={(e) => setForm({ ...form, dehydrationSigns: e.target.checked })} />
                <span>Dehydration signs</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.infectionSigns} onChange={(e) => setForm({ ...form, infectionSigns: e.target.checked })} />
                <span>Infection signs</span>
              </label>
            </div>
            <button type="submit" className="w-full py-2 bg-[#0D7377] hover:bg-[#09585B] text-white rounded font-semibold inline-flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> Save Bilirubin Reading
            </button>
          </form>
        </Panel>

        <div className="xl:col-span-8 space-y-4">
          <Panel title="TSB &amp; TcB vs Age in Hours">
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="ageHours" unit="h" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="tsbMgDl" name="TSB (mg/dL)" stroke="#0F2942" strokeWidth={2.2} />
                  <Line type="monotone" dataKey="tcbMgDl" name="TcB (mg/dL)" stroke="#0D7377" strokeWidth={2} strokeDasharray="4 4" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Phototherapy Log"
            action={
              <button onClick={startPhototherapy} className="px-2.5 py-1 text-[11.5px] font-semibold bg-[#0F2942] text-white rounded">
                + Log Phototherapy Session
              </button>
            }
          >
            {photoSessions.length === 0 ? (
              <p className="text-[12px] text-[#64748B]">No phototherapy sessions logged.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] text-[12px]">
                {photoSessions.map((s) => (
                  <div key={s.id} className="py-2 flex justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F2942]">{s.medicationOrProtocol} ({s.doseOrIntensity})</p>
                      <p className="text-[#475569]">{s.doctorObservations}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {s.startDatetime.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
};
