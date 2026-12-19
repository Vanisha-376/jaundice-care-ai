import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader, Panel } from '../components/ui/Primitives';

export const FollowUps: React.FC = () => {
  const { followUps, adultPatients, neonatalPatients, addFollowUp, updateFollowUp } = useApp();
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'overdue' | 'completed'>('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    patientType: 'adult' as 'adult' | 'neonatal',
    patientId: adultPatients[0]?.id ?? '',
    scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    reason: '',
    doctorRecommendation: '',
  });

  const rows = followUps.filter((f) => filter === 'all' || f.status === filter);
  const label = (type: 'adult' | 'neonatal', id: string) =>
    type === 'adult'
      ? adultPatients.find((p) => p.id === id)?.patientCode ?? id
      : neonatalPatients.find((b) => b.id === id)?.babyCode ?? id;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addFollowUp({ ...form, scheduledAt: new Date(form.scheduledAt).toISOString(), status: 'scheduled' });
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Smart Follow-up Assistant"
        subtitle="Track scheduled, overdue, and completed repeat bilirubin tests and clinical reviews."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0D7377] text-white text-[12.5px] font-semibold">
            <Plus className="w-4 h-4" /> Schedule Follow-up
          </button>
        }
      />

      <div className="flex gap-1.5">
        {(['all', 'overdue', 'scheduled', 'completed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-2.5 py-1 rounded text-[12px] capitalize font-medium border ${
              filter === f ? 'bg-[#0F2942] text-white border-[#0F2942]' : 'bg-white text-[#475569] border-[#E2E8F0]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <Panel>
        <div className="divide-y divide-[#E2E8F0] text-[12.5px]">
          {rows.map((f) => (
            <div key={f.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#0F2942]">{label(f.patientType, f.patientId)}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase border ${f.status === 'overdue' ? 'bg-red-50 text-[#B91C1C] border-red-200' : f.status === 'completed' ? 'bg-emerald-50 text-[#15803D] border-emerald-200' : 'bg-sky-50 text-[#0F2942] border-sky-200'}`}>
                    {f.status}
                  </span>
                </div>
                <p className="text-[#0F2942] mt-0.5">{f.reason}</p>
                <p className="text-[11.5px] text-[#64748B]">Due: {f.scheduledAt.slice(0, 10)} · {f.doctorRecommendation}</p>
              </div>
              {f.status !== 'completed' && (
                <button
                  onClick={() => updateFollowUp(f.id, { status: 'completed', completedAt: new Date().toISOString() })}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0D7377] text-white text-[11.5px] font-semibold"
                >
                  <Check className="w-3.5 h-3.5" /> Mark Done
                </button>
              )}
            </div>
          ))}
        </div>
      </Panel>

      <Modal open={open} title="Schedule Follow-up Appointment" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-3 text-[12.5px]">
          <select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
            {adultPatients.map((p) => <option key={p.id} value={p.id}>{p.patientCode} — {p.fullName}</option>)}
          </select>
          <input type="date" required value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          <input required placeholder="Reason (e.g., Repeat LFT & INR)..." value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          <input placeholder="Clinician recommendation..." value={form.doctorRecommendation} onChange={(e) => setForm({ ...form, doctorRecommendation: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 border border-[#E2E8F0] rounded">Cancel</button>
            <button type="submit" className="px-4 py-1.5 bg-[#0D7377] text-white rounded font-semibold">Schedule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
