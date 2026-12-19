import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ClinicalBanner, PageHeader } from '../components/ui/Primitives';

export const PriorityBoard: React.FC = () => {
  const { alerts, adultPatients, neonatalPatients, updateAlert, currentUser } = useApp();
  const [actionNotes, setActionNotes] = useState<Record<string, string>>({});

  const cols: { key: 'routine' | 'attention' | 'urgent'; title: string; border: string; headerBg: string }[] = [
    { key: 'routine', title: 'Routine Review', border: 'border-t-[#0D7377]', headerBg: 'text-[#0D7377]' },
    { key: 'attention', title: 'Attention Required', border: 'border-t-[#B45309]', headerBg: 'text-[#B45309]' },
    { key: 'urgent', title: 'Urgent Clinical Review', border: 'border-t-[#B91C1C]', headerBg: 'text-[#B91C1C]' },
  ];

  const nameFor = (type: 'adult' | 'neonatal', id: string) =>
    type === 'adult'
      ? adultPatients.find((p) => p.id === id)?.patientCode ?? id
      : neonatalPatients.find((b) => b.id === id)?.babyCode ?? id;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Emergency Priority Board"
        subtitle="Clinical alert triage queue driven by configured lab and risk thresholds."
        badge={`${alerts.filter((a) => a.status === 'open').length} open`}
      />
      <ClinicalBanner tone="info">
        Alerts assist clinician prioritization only and do not independently diagnose medical emergencies.
      </ClinicalBanner>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {cols.map((col) => {
          const items = alerts.filter((a) => a.priority === col.key);
          return (
            <div key={col.key} className={`bg-white border border-[#E2E8F0] border-t-[3px] ${col.border} rounded-lg flex flex-col`}>
              <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between">
                <h2 className={`text-[13px] font-semibold ${col.headerBg}`}>{col.title}</h2>
                <span className="text-[11px] font-mono text-[#475569] tabular-nums">{items.length}</span>
              </div>
              <div className="p-3 space-y-2.5">
                {items.length === 0 && <p className="text-[12px] text-[#94A3B8] py-4 text-center">No alerts in this lane.</p>}
                {items.map((a) => (
                  <div key={a.id} className={`border rounded-md p-3 text-[12px] ${a.status === 'resolved' ? 'bg-slate-50 opacity-75 border-[#E2E8F0]' : 'bg-white border-[#CBD5E1]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <Link to={`/care/passport?type=${a.patientType}&id=${a.patientId}`} className="font-mono font-semibold text-[#0F2942] hover:text-[#0D7377] hover:underline">
                        {nameFor(a.patientType, a.patientId)}
                      </Link>
                      <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-[#475569]">{a.status}</span>
                    </div>
                    <p className="font-medium text-[#0F2942] mt-1">{a.title}</p>
                    <p className="text-[#475569] mt-0.5">{a.reason}</p>
                    <p className="text-[11px] font-mono text-[#64748B] mt-1 tabular-nums">{a.triggerMetric}: {a.triggerValue}</p>

                    {a.status !== 'resolved' && (
                      <div className="mt-2.5 pt-2 border-t border-[#E2E8F0] space-y-1.5">
                        <input
                          value={actionNotes[a.id] ?? ''}
                          onChange={(e) => setActionNotes((p) => ({ ...p, [a.id]: e.target.value }))}
                          placeholder="Clinician action note..."
                          className="w-full px-2 py-1 border border-[#E2E8F0] rounded text-[11.5px]"
                        />
                        <div className="flex gap-1.5">
                          {a.status === 'open' && (
                            <button
                              onClick={() => updateAlert(a.id, { status: 'acknowledged', acknowledgedBy: currentUser?.fullName, acknowledgedAt: new Date().toISOString() })}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded border border-[#E2E8F0] text-[11px] font-medium hover:bg-[#F6F8FA]"
                            >
                              <Check className="w-3 h-3" /> Ack
                            </button>
                          )}
                          <button
                            onClick={() => updateAlert(a.id, { status: 'resolved', actionTaken: actionNotes[a.id] || 'Reviewed by clinician' })}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-[#0D7377] text-white text-[11px] font-semibold"
                          >
                            <CheckCheck className="w-3 h-3" /> Resolve
                          </button>
                        </div>
                      </div>
                    )}
                    {a.actionTaken && <p className="text-[11px] text-[#15803D] mt-1.5">Action: {a.actionTaken}</p>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
