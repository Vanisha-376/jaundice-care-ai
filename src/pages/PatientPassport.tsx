import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader, Panel, RiskBadge, StatusBadge } from '../components/ui/Primitives';

export const PatientPassport: React.FC = () => {
  const [params] = useSearchParams();
  const { adultPatients, neonatalPatients, adultLabs, neonatalMeasurements, predictions, treatments, followUps, outcomes, hospitalName } = useApp();

  const initType = params.get('type') === 'neonatal' ? 'neonatal' : 'adult';
  const initId = params.get('id') || (initType === 'adult' ? adultPatients[0]?.id : neonatalPatients[0]?.id) || '';
  const [selection, setSelection] = useState(`${initType}:${initId}`);
  const [type, id] = selection.split(':') as ['adult' | 'neonatal', string];

  const adult = type === 'adult' ? adultPatients.find((p) => p.id === id) : undefined;
  const baby = type === 'neonatal' ? neonatalPatients.find((b) => b.id === id) : undefined;
  const preds = predictions.filter((p) => p.patientType === type && p.patientId === id);
  const trs = treatments.filter((t) => t.patientType === type && t.patientId === id);
  const fus = followUps.filter((f) => f.patientType === type && f.patientId === id);
  const out = outcomes.find((o) => o.patientType === type && o.patientId === id);

  return (
    <div className="space-y-4">
      <div className="no-print">
        <PageHeader
          title="Patient Health Passport"
          subtitle="Consolidated printable medical summary restricted to authorized clinical staff."
          actions={
            <div className="flex gap-2">
              <select value={selection} onChange={(e) => setSelection(e.target.value)} className="px-3 py-1.5 border border-[#E2E8F0] rounded bg-white text-[12.5px]">
                <optgroup label="Adult">
                  {adultPatients.map((p) => <option key={p.id} value={`adult:${p.id}`}>{p.patientCode} — {p.fullName}</option>)}
                </optgroup>
                <optgroup label="Neonatal">
                  {neonatalPatients.map((b) => <option key={b.id} value={`neonatal:${b.id}`}>{b.babyCode} — {b.babyName}</option>)}
                </optgroup>
              </select>
              <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0F2942] text-white text-[12.5px] font-semibold">
                <Printer className="w-4 h-4" /> Print A4
              </button>
            </div>
          }
        />
      </div>

      <div className="print-only-full bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-5">
        <div className="border-b border-[#0F2942] pb-3 flex flex-wrap justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D7377]">JAUNDICE CARE AI · Health Passport</p>
            <h2 className="text-[20px] font-semibold text-[#0F2942] mt-0.5">
              {adult ? `${adult.fullName} (${adult.patientCode})` : baby ? `${baby.babyName} (${baby.babyCode})` : 'Select Patient'}
            </h2>
            <p className="text-[12px] text-[#475569]">{hospitalName(adult?.hospitalId ?? baby?.hospitalId ?? '')}</p>
          </div>
          <div className="text-right space-y-1">
            <StatusBadge status={adult?.status ?? baby?.status ?? 'active'} />
            <div><RiskBadge risk={preds[0]?.riskCategory} /></div>
          </div>
        </div>

        {adult && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px] tabular-nums">
            <div><span className="text-[#64748B] block">Age / Sex</span><strong>{adult.age} yrs / {adult.gender}</strong></div>
            <div><span className="text-[#64748B] block">Blood Group</span><strong>{adult.bloodGroup}</strong></div>
            <div><span className="text-[#64748B] block">Admission</span><strong>{adult.admissionDate}</strong></div>
            <div><span className="text-[#64748B] block">Doctor</span><strong>{adult.assignedDoctor}</strong></div>
          </div>
        )}

        {baby && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px] tabular-nums">
            <div><span className="text-[#64748B] block">Gestational Age</span><strong>{baby.gestationalAgeWeeks} wks</strong></div>
            <div><span className="text-[#64748B] block">Birth Weight</span><strong>{baby.birthWeightG} g</strong></div>
            <div><span className="text-[#64748B] block">Incompatibility</span><strong>{baby.bloodIncompatibility ? 'Yes' : 'No'} ({baby.coombsResult})</strong></div>
            <div><span className="text-[#64748B] block">Delivery</span><strong>{baby.deliveryType}</strong></div>
          </div>
        )}

        {type === 'adult' && (
          <Panel title="Recent Lab Panels">
            <div className="overflow-x-auto">
              <table className="w-full text-[11.5px] text-left tabular-nums">
                <thead className="border-b border-[#E2E8F0] text-[#475569]">
                  <tr><th className="py-1.5">Date</th><th>T.Bili</th><th>D.Bili</th><th>ALT</th><th>AST</th><th>ALP</th><th>Albumin</th><th>INR</th></tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {adultLabs.filter((l) => l.patientId === id).slice(0, 5).map((l) => (
                    <tr key={l.id}><td className="py-1.5">{l.recordedAt.slice(0, 10)}</td><td>{l.totalBilirubin}</td><td>{l.directBilirubin}</td><td>{l.alt}</td><td>{l.ast}</td><td>{l.alp}</td><td>{l.albumin}</td><td>{l.inr}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        {type === 'neonatal' && (
          <Panel title="Neonatal Bilirubin Log">
            <table className="w-full text-[11.5px] text-left tabular-nums">
              <thead className="border-b border-[#E2E8F0] text-[#475569]">
                <tr><th className="py-1.5">Age (h)</th><th>TSB</th><th>Direct</th><th>TcB</th><th>Wt (g)</th><th>Feeds/24h</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {neonatalMeasurements.filter((m) => m.babyId === id).map((m) => (
                  <tr key={m.id}><td className="py-1.5">{m.ageHours}h</td><td>{m.tsbMgDl}</td><td>{m.directBilirubin}</td><td>{m.tcbMgDl}</td><td>{m.currentWeightG}</td><td>{m.feedingFrequencyPerDay}</td></tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12px]">
          <Panel title="Treatments">
            {trs.length === 0 ? <p className="text-[#64748B]">None recorded.</p> : trs.map((t) => (
              <div key={t.id} className="mb-2"><strong>{t.medicationOrProtocol}</strong> ({t.doseOrIntensity}) — {t.startDatetime.slice(0, 10)}</div>
            ))}
          </Panel>
          <Panel title="Follow-ups &amp; Outcome">
            {out && <p className="mb-2"><strong>Outcome:</strong> {out.outcome.toUpperCase()} ({out.outcomeDate}) — {out.recordedCauseNote}</p>}
            {fus.map((f) => <div key={f.id}>{f.scheduledAt.slice(0, 10)}: {f.reason} ({f.status})</div>)}
          </Panel>
        </div>
      </div>
    </div>
  );
};
