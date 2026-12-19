import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeAgeHours } from '../lib/referenceRanges';
import { PatientStatus } from '../types/clinical';
import { Modal, PageHeader, RiskBadge, StatusBadge } from '../components/ui/Primitives';

export const NeonatalPatients: React.FC = () => {
  const { neonatalPatients, neonatalMeasurements, hospitals, latestRiskForPatient, addNeonatalPatient, deleteNeonatalPatient } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    babyName: '',
    gender: 'Female' as 'Male' | 'Female',
    birthDatetime: new Date(Date.now() - 36 * 3600000).toISOString().slice(0, 16),
    birthWeightG: 2900,
    currentWeightG: 2780,
    gestationalAgeWeeks: 38.0,
    deliveryType: 'Normal Vaginal' as 'Normal Vaginal' | 'LSCS (C-Section)' | 'Assisted',
    babyBloodGroup: 'A+',
    motherBloodGroup: 'O+',
    fatherBloodGroup: 'A+',
    bloodIncompatibility: true,
    coombsResult: 'Pending' as 'Negative' | 'Positive' | 'Pending',
    hospitalId: hospitals[0]?.id ?? 'hosp-1',
    assignedDoctor: 'Dr. Kavitha Subramanian',
    admissionDate: new Date().toISOString().slice(0, 10),
    status: 'active' as PatientStatus,
    previousJaundiceHistory: false,
    phototherapyHistory: false,
    notes: '',
    isDemo: false,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addNeonatalPatient({ ...form, birthDatetime: new Date(form.birthDatetime).toISOString() });
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Neonatal Patients Registry"
        subtitle="Secondary population (25% focus) — kept completely separate from adult jaundice records and models."
        badge={`${neonatalPatients.length} newborns`}
        actions={
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0D7377] hover:bg-[#09585B] text-white text-[12.5px] font-semibold"
          >
            <Plus className="w-4 h-4" /> Register Newborn
          </button>
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12.5px]">
          <thead className="bg-[#F6F8FA] text-[#475569] text-[11px] uppercase border-b border-[#E2E8F0]">
            <tr>
              <th className="px-3.5 py-2.5">Baby ID</th>
              <th className="px-3.5 py-2.5">Baby Name</th>
              <th className="px-3.5 py-2.5">Age (hrs)</th>
              <th className="px-3.5 py-2.5">GA (wks)</th>
              <th className="px-3.5 py-2.5">Birth Wt</th>
              <th className="px-3.5 py-2.5">Latest TSB</th>
              <th className="px-3.5 py-2.5">Incompat / Coombs</th>
              <th className="px-3.5 py-2.5">Risk</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
            {neonatalPatients.map((b) => {
              const latest = neonatalMeasurements
                .filter((m) => m.babyId === b.id)
                .sort((a, c) => c.ageHours - a.ageHours)[0];
              const risk = latestRiskForPatient('neonatal', b.id);
              return (
                <tr key={b.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3.5 py-2.5 font-mono font-medium text-[#0F2942] whitespace-nowrap">{b.babyCode}</td>
                  <td className="px-3.5 py-2.5 font-medium">
                    <Link to={`/care/passport?type=neonatal&id=${b.id}`} className="hover:text-[#0D7377] hover:underline">{b.babyName}</Link>
                  </td>
                  <td className="px-3.5 py-2.5">{computeAgeHours(b.birthDatetime)}h</td>
                  <td className="px-3.5 py-2.5">{b.gestationalAgeWeeks}w</td>
                  <td className="px-3.5 py-2.5">{b.birthWeightG} g</td>
                  <td className="px-3.5 py-2.5 font-semibold text-[#0F2942]">{latest ? `${latest.tsbMgDl} mg/dL` : '—'}</td>
                  <td className="px-3.5 py-2.5 text-[11.5px]">
                    {b.bloodIncompatibility ? <span className="text-[#B45309] font-medium">Yes</span> : 'No'} / {b.coombsResult}
                  </td>
                  <td className="px-3.5 py-2.5"><RiskBadge risk={risk?.riskCategory} /></td>
                  <td className="px-3.5 py-2.5"><StatusBadge status={b.status} /></td>
                  <td className="px-3.5 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <Link to={`/neonatal/assessment?babyId=${b.id}`} className="p-1 border border-[#E2E8F0] rounded text-[#0D7377] hover:bg-[#F6F8FA]" title="Bilirubin Monitoring">
                        <HeartPulse className="w-3.5 h-3.5" />
                      </Link>
                      <button onClick={() => deleteNeonatalPatient(b.id)} className="p-1 border border-[#E2E8F0] rounded text-[#B91C1C] hover:bg-red-50" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={open} title="Register Newborn Patient" onClose={() => setOpen(false)} maxWidth="max-w-2xl">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
          <div>
            <label className="block font-medium mb-1">Baby Name *</label>
            <input required value={form.babyName} onChange={(e) => setForm({ ...form, babyName: e.target.value })} placeholder="Baby of ..." className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          </div>
          <div>
            <label className="block font-medium mb-1">Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
              <option>Female</option><option>Male</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Date &amp; Time of Birth</label>
            <input type="datetime-local" value={form.birthDatetime} onChange={(e) => setForm({ ...form, birthDatetime: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Gestational Age (weeks)</label>
            <input type="number" step="0.5" min={24} max={44} value={form.gestationalAgeWeeks} onChange={(e) => setForm({ ...form, gestationalAgeWeeks: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Birth Weight (g)</label>
            <input type="number" value={form.birthWeightG} onChange={(e) => setForm({ ...form, birthWeightG: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Delivery Type</label>
            <select value={form.deliveryType} onChange={(e) => setForm({ ...form, deliveryType: e.target.value as 'Normal Vaginal' | 'LSCS (C-Section)' | 'Assisted' })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
              <option>Normal Vaginal</option><option>LSCS (C-Section)</option><option>Assisted</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Baby Blood Group</label>
            <input value={form.babyBloodGroup} onChange={(e) => setForm({ ...form, babyBloodGroup: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          </div>
          <div>
            <label className="block font-medium mb-1">Mother Blood Group</label>
            <input value={form.motherBloodGroup} onChange={(e) => setForm({ ...form, motherBloodGroup: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          </div>
          <div>
            <label className="block font-medium mb-1">Coombs Test</label>
            <select value={form.coombsResult} onChange={(e) => setForm({ ...form, coombsResult: e.target.value as 'Negative' | 'Positive' | 'Pending' })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
              <option>Pending</option><option>Negative</option><option>Positive</option>
            </select>
          </div>
          <label className="flex items-center gap-2 mt-5 cursor-pointer">
            <input type="checkbox" checked={form.bloodIncompatibility} onChange={(e) => setForm({ ...form, bloodIncompatibility: e.target.checked })} />
            <span>Blood group incompatibility</span>
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 border border-[#E2E8F0] rounded">Cancel</button>
            <button type="submit" className="px-4 py-1.5 bg-[#0D7377] text-white rounded font-semibold">Register Newborn</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
