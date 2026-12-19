import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader, Panel } from '../components/ui/Primitives';

export const Treatments: React.FC = () => {
  const { treatments, adultPatients, neonatalPatients, addTreatment, updateTreatment } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    patientType: 'adult' as 'adult' | 'neonatal',
    patientId: adultPatients[0]?.id ?? '',
    treatmentType: 'Medical Management',
    medicationOrProtocol: '',
    doseOrIntensity: '',
    doctorObservations: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addTreatment({
      ...form,
      startDatetime: new Date().toISOString(),
      responseNotes: 'Active treatment under clinical monitoring.',
    });
    setOpen(false);
  };

  const label = (type: 'adult' | 'neonatal', id: string) =>
    type === 'adult'
      ? adultPatients.find((p) => p.id === id)?.patientCode ?? id
      : neonatalPatients.find((b) => b.id === id)?.babyCode ?? id;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Treatment Management"
        subtitle="Track adult supportive/medical protocols and neonatal phototherapy sessions."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0D7377] text-white text-[12.5px] font-semibold">
            <Plus className="w-4 h-4" /> Record Treatment
          </button>
        }
      />

      <Panel title={`All Treatment Records (${treatments.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead className="bg-[#F6F8FA] text-[#475569] text-[10.5px] uppercase border-b border-[#E2E8F0]">
              <tr>
                <th className="px-3 py-2">Patient</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Protocol / Medication</th>
                <th className="px-3 py-2">Dose / Intensity</th>
                <th className="px-3 py-2">Start → End</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {treatments.map((t) => (
                <tr key={t.id}>
                  <td className="px-3 py-2 font-mono font-medium">{label(t.patientType, t.patientId)}</td>
                  <td className="px-3 py-2">{t.treatmentType}</td>
                  <td className="px-3 py-2 font-medium text-[#0F2942]">{t.medicationOrProtocol}</td>
                  <td className="px-3 py-2 text-[#475569]">{t.doseOrIntensity}</td>
                  <td className="px-3 py-2 font-mono tabular-nums text-[11px]">{t.startDatetime.slice(0, 10)} → {t.endDatetime ? t.endDatetime.slice(0, 10) : 'Active'}</td>
                  <td className="px-3 py-2 text-right">
                    {!t.endDatetime && (
                      <button
                        onClick={() => updateTreatment(t.id, { endDatetime: new Date().toISOString(), responseNotes: 'Completed per clinician review.' })}
                        className="text-[11px] font-semibold text-[#0D7377] hover:underline"
                      >
                        Mark Complete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal open={open} title="Record Treatment / Phototherapy" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-3 text-[12.5px]">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Population</label>
              <select
                value={form.patientType}
                onChange={(e) => {
                  const pt = e.target.value as 'adult' | 'neonatal';
                  setForm({ ...form, patientType: pt, patientId: pt === 'adult' ? adultPatients[0]?.id ?? '' : neonatalPatients[0]?.id ?? '', treatmentType: pt === 'neonatal' ? 'Phototherapy' : 'Medical Management' });
                }}
                className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white"
              >
                <option value="adult">Adult</option><option value="neonatal">Neonatal</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Patient</label>
              <select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
                {(form.patientType === 'adult' ? adultPatients : neonatalPatients).map((p) => (
                  <option key={p.id} value={p.id}>
                    {'patientCode' in p ? `${p.patientCode} — ${p.fullName}` : `${p.babyCode} — ${p.babyName}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <input required placeholder="Medication or phototherapy protocol..." value={form.medicationOrProtocol} onChange={(e) => setForm({ ...form, medicationOrProtocol: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          <input required placeholder="Dose or irradiance intensity..." value={form.doseOrIntensity} onChange={(e) => setForm({ ...form, doseOrIntensity: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          <textarea rows={2} placeholder="Clinician observations..." value={form.doctorObservations} onChange={(e) => setForm({ ...form, doctorObservations: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 border border-[#E2E8F0] rounded">Cancel</button>
            <button type="submit" className="px-4 py-1.5 bg-[#0D7377] text-white rounded font-semibold">Save Treatment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
