import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { ClinicalBanner, PageHeader, Panel } from '../components/ui/Primitives';

export const AdultProgress: React.FC = () => {
  const { adultPatients, adultLabs, treatments } = useApp();
  const [patientId, setPatientId] = useState(adultPatients[0]?.id ?? '');
  const [metricGroup, setMetricGroup] = useState<'bilirubin' | 'enzymes' | 'function'>('bilirubin');

  const chartData = useMemo(() => {
    return adultLabs
      .filter((l) => l.patientId === patientId)
      .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
      .map((l) => ({
        date: l.recordedAt.slice(0, 10),
        totalBilirubin: l.totalBilirubin,
        directBilirubin: l.directBilirubin,
        indirectBilirubin: l.indirectBilirubin,
        alt: l.alt,
        ast: l.ast,
        alp: l.alp,
        ggt: l.ggt,
        albumin: l.albumin,
        inr: l.inr,
        creatinine: l.creatinine,
      }));
  }, [adultLabs, patientId]);

  const patientTreatments = treatments.filter((t) => t.patientType === 'adult' && t.patientId === patientId);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Jaundice Progress Tracker"
        subtitle="Track longitudinal changes across bilirubin, liver enzymes, and synthetic function."
        actions={
          <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="px-3 py-1.5 border border-[#E2E8F0] rounded-md bg-white text-[12.5px]">
            {adultPatients.map((p) => (
              <option key={p.id} value={p.id}>{p.patientCode} — {p.fullName}</option>
            ))}
          </select>
        }
      />

      <ClinicalBanner tone="info">
        Longitudinal biochemical trends must be interpreted alongside clinical examination — declining values alone do not confirm recovery.
      </ClinicalBanner>

      <Panel
        title="Biochemical Trajectory"
        action={
          <div className="flex border border-[#E2E8F0] rounded overflow-hidden text-[11.5px]">
            {(
              [
                ['bilirubin', 'Bilirubin'],
                ['enzymes', 'ALT / AST / ALP'],
                ['function', 'Albumin / INR / Creat'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setMetricGroup(k)}
                className={`px-2.5 py-1 font-medium ${metricGroup === k ? 'bg-[#0F2942] text-white' : 'bg-white text-[#475569]'}`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      >
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11.5 }} />
              {metricGroup === 'bilirubin' && (
                <>
                  <Line type="monotone" dataKey="totalBilirubin" name="Total Bilirubin (mg/dL)" stroke="#0F2942" strokeWidth={2.2} />
                  <Line type="monotone" dataKey="directBilirubin" name="Direct Bilirubin" stroke="#0D7377" strokeWidth={2} />
                  <Line type="monotone" dataKey="indirectBilirubin" name="Indirect Bilirubin" stroke="#B45309" strokeWidth={1.8} strokeDasharray="4 4" />
                </>
              )}
              {metricGroup === 'enzymes' && (
                <>
                  <Line type="monotone" dataKey="alt" name="ALT (U/L)" stroke="#0F2942" strokeWidth={2} />
                  <Line type="monotone" dataKey="ast" name="AST (U/L)" stroke="#0D7377" strokeWidth={2} />
                  <Line type="monotone" dataKey="alp" name="ALP (U/L)" stroke="#B45309" strokeWidth={2} />
                </>
              )}
              {metricGroup === 'function' && (
                <>
                  <Line type="monotone" dataKey="albumin" name="Albumin (g/dL)" stroke="#15803D" strokeWidth={2} />
                  <Line type="monotone" dataKey="inr" name="INR" stroke="#B91C1C" strokeWidth={2} />
                  <Line type="monotone" dataKey="creatinine" name="Creatinine (mg/dL)" stroke="#0F2942" strokeWidth={2} />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title="Concurrent Treatment Log">
        {patientTreatments.length === 0 ? (
          <p className="text-[12.5px] text-[#64748B]">No treatments recorded for this patient yet.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-[12.5px]">
            {patientTreatments.map((t) => (
              <div key={t.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#0F2942]">{t.medicationOrProtocol}</p>
                  <p className="text-[11.5px] text-[#475569]">{t.doseOrIntensity} · {t.doctorObservations}</p>
                </div>
                <span className="font-mono text-[11.5px] text-[#64748B] tabular-nums">
                  {t.startDatetime.slice(0, 10)} → {t.endDatetime ? t.endDatetime.slice(0, 10) : 'Active'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};
