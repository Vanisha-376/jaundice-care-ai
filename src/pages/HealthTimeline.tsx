import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, ClipboardList, FlaskConical, Sparkles, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader, Panel } from '../components/ui/Primitives';

type Cat = 'all' | 'registration' | 'lab' | 'prediction' | 'alert' | 'treatment' | 'followup';

export const HealthTimeline: React.FC = () => {
  const { adultPatients, neonatalPatients, adultLabs, neonatalMeasurements, predictions, alerts, treatments, followUps } = useApp();
  const [selection, setSelection] = useState(`adult:${adultPatients[0]?.id ?? ''}`);
  const [category, setCategory] = useState<Cat>('all');

  const [type, id] = selection.split(':') as ['adult' | 'neonatal', string];

  const events = useMemo(() => {
    const list: { id: string; cat: Exclude<Cat, 'all'>; date: string; title: string; detail: string }[] = [];

    if (type === 'adult') {
      const p = adultPatients.find((x) => x.id === id);
      if (p) {
        list.push({
          id: `reg-${p.id}`,
          cat: 'registration',
          date: p.createdAt,
          title: `Registered ${p.patientCode} (${p.fullName})`,
          detail: `${p.age}y ${p.gender} · Active symptoms: ${Object.entries(p.symptoms).filter(([, v]) => v).map(([k]) => k).join(', ') || 'None noted'}`,
        });
      }
      adultLabs.filter((l) => l.patientId === id).forEach((l) =>
        list.push({
          id: l.id,
          cat: 'lab',
          date: l.recordedAt,
          title: `Lab Panel (${l.source === 'ocr_verified' ? 'OCR Verified' : 'Manual'})`,
          detail: `T.Bili ${l.totalBilirubin} mg/dL · D.Bili ${l.directBilirubin} · ALT ${l.alt} · AST ${l.ast} · INR ${l.inr} · Albumin ${l.albumin}`,
        })
      );
    } else {
      const b = neonatalPatients.find((x) => x.id === id);
      if (b) {
        list.push({
          id: `reg-${b.id}`,
          cat: 'registration',
          date: b.createdAt,
          title: `Registered Newborn ${b.babyCode} (${b.babyName})`,
          detail: `GA ${b.gestationalAgeWeeks}w · Birth Wt ${b.birthWeightG}g · Coombs: ${b.coombsResult}`,
        });
      }
      neonatalMeasurements.filter((m) => m.babyId === id).forEach((m) =>
        list.push({
          id: m.id,
          cat: 'lab',
          date: m.recordedAt,
          title: `Neonatal Bilirubin (${m.ageHours}h of life)`,
          detail: `TSB ${m.tsbMgDl} mg/dL · TcB ${m.tcbMgDl} · Direct ${m.directBilirubin} · Feeds ${m.feedingFrequencyPerDay}/24h`,
        })
      );
    }

    predictions.filter((pr) => pr.patientType === type && pr.patientId === id).forEach((pr) =>
      list.push({
        id: pr.id,
        cat: 'prediction',
        date: pr.createdAt,
        title: `Risk Assessment: ${pr.riskCategory.toUpperCase()} (${pr.modelMode === 'fastapi_ml' ? 'Live ML' : 'Demo Rules'})`,
        detail: pr.clinicalNextSteps,
      })
    );

    alerts.filter((a) => a.patientType === type && a.patientId === id).forEach((a) =>
      list.push({
        id: a.id,
        cat: 'alert',
        date: a.createdAt,
        title: `Alert (${a.priority.toUpperCase()}): ${a.title}`,
        detail: `${a.reason} · Status: ${a.status}`,
      })
    );

    treatments.filter((t) => t.patientType === type && t.patientId === id).forEach((t) =>
      list.push({
        id: t.id,
        cat: 'treatment',
        date: t.startDatetime,
        title: `Treatment: ${t.treatmentType}`,
        detail: `${t.medicationOrProtocol} (${t.doseOrIntensity})`,
      })
    );

    followUps.filter((f) => f.patientType === type && f.patientId === id).forEach((f) =>
      list.push({
        id: f.id,
        cat: 'followup',
        date: f.scheduledAt,
        title: `Follow-up (${f.status.toUpperCase()})`,
        detail: f.reason,
      })
    );

    return list
      .filter((e) => category === 'all' || e.cat === category)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [type, id, category, adultPatients, neonatalPatients, adultLabs, neonatalMeasurements, predictions, alerts, treatments, followUps]);

  const iconFor = (cat: Exclude<Cat, 'all'>) => {
    switch (cat) {
      case 'registration': return <UserPlus className="w-3.5 h-3.5 text-[#0F2942]" />;
      case 'lab': return <FlaskConical className="w-3.5 h-3.5 text-[#0D7377]" />;
      case 'prediction': return <Sparkles className="w-3.5 h-3.5 text-[#0D7377]" />;
      case 'alert': return <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C]" />;
      case 'treatment': return <ClipboardList className="w-3.5 h-3.5 text-[#15803D]" />;
      default: return <CalendarClock className="w-3.5 h-3.5 text-[#B45309]" />;
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Health Timeline"
        subtitle="Chronological unified clinical journey combining labs, OCR imports, predictions, alerts, and treatments."
        badge="Innovation"
        actions={
          <select value={selection} onChange={(e) => setSelection(e.target.value)} className="px-3 py-1.5 border border-[#E2E8F0] rounded bg-white text-[12.5px]">
            <optgroup label="Adult Patients">
              {adultPatients.map((p) => <option key={p.id} value={`adult:${p.id}`}>{p.patientCode} — {p.fullName}</option>)}
            </optgroup>
            <optgroup label="Neonatal Patients">
              {neonatalPatients.map((b) => <option key={b.id} value={`neonatal:${b.id}`}>{b.babyCode} — {b.babyName}</option>)}
            </optgroup>
          </select>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'registration', 'lab', 'prediction', 'alert', 'treatment', 'followup'] as Cat[]).map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-2.5 py-1 rounded text-[11.5px] font-medium capitalize border ${
              category === c ? 'bg-[#0F2942] text-white border-[#0F2942]' : 'bg-white text-[#475569] border-[#E2E8F0]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <Panel title={`Clinical Events (${events.length})`}>
        <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[#E2E8F0]">
          {events.map((ev) => (
            <div key={ev.id} className="relative">
              <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-white border border-[#CBD5E1] flex items-center justify-center">
                {iconFor(ev.cat)}
              </div>
              <div className="border border-[#E2E8F0] rounded-md p-3 bg-[#F8FAFC]">
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="text-[12.5px] font-semibold text-[#0F2942]">{ev.title}</p>
                  <span className="font-mono text-[11px] text-[#64748B] tabular-nums">{ev.date.slice(0, 16).replace('T', ' ')}</span>
                </div>
                <p className="text-[12px] text-[#475569] mt-1">{ev.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
};
