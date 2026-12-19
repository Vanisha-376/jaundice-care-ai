import React, { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, FileScan, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ADULT_LAB_FIELDS, flagBadgeClass, formatRefRange, getLabFlag } from '../lib/referenceRanges';
import { PageHeader, Panel } from '../components/ui/Primitives';

const DEFAULT_VALUES = {
  totalBilirubin: 1.0,
  directBilirubin: 0.3,
  indirectBilirubin: 0.7,
  alt: 32,
  ast: 28,
  alp: 95,
  ggt: 30,
  albumin: 4.0,
  inr: 1.0,
  creatinine: 0.9,
  urea: 26,
  hemoglobin: 13.5,
  wbc: 7.4,
  platelets: 240,
};

export const AdultAssessment: React.FC = () => {
  const [params] = useSearchParams();
  const { adultPatients, adultLabs, addAdultLab, deleteAdultLab } = useApp();
  const [patientId, setPatientId] = useState(params.get('patientId') || adultPatients[0]?.id || '');
  const [recordedAt, setRecordedAt] = useState(new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [vals, setVals] = useState<Record<string, number>>({ ...DEFAULT_VALUES });
  const [savedBanner, setSavedBanner] = useState(false);

  const patientLabs = useMemo(
    () =>
      adultLabs
        .filter((l) => l.patientId === patientId)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()),
    [adultLabs, patientId]
  );

  const handleField = (key: string, raw: string) => {
    const n = parseFloat(raw);
    const next = { ...vals, [key]: Number.isNaN(n) ? 0 : n };
    if (key === 'totalBilirubin' || key === 'directBilirubin') {
      next.indirectBilirubin = Math.max(0, Math.round((next.totalBilirubin - next.directBilirubin) * 100) / 100);
    }
    setVals(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return;
    addAdultLab({
      patientId,
      recordedAt: new Date(recordedAt).toISOString(),
      totalBilirubin: vals.totalBilirubin,
      directBilirubin: vals.directBilirubin,
      indirectBilirubin: vals.indirectBilirubin,
      alt: vals.alt,
      ast: vals.ast,
      alp: vals.alp,
      ggt: vals.ggt,
      albumin: vals.albumin,
      inr: vals.inr,
      creatinine: vals.creatinine,
      urea: vals.urea,
      hemoglobin: vals.hemoglobin,
      wbc: vals.wbc,
      platelets: vals.platelets,
      source: 'manual',
      notes,
      isDemo: false,
    });
    setNotes('');
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3500);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Adult Medical Assessment & Laboratory Panel"
        subtitle="Enter timestamped Liver Profile, Renal/Function, and CBC values with live reference flags."
        actions={
          <Link
            to="/intelligence/scanner"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#0D7377] text-[#0D7377] hover:bg-[#F0F7F8] text-[12.5px] font-semibold"
          >
            <FileScan className="w-4 h-4" /> Scan Report (OCR)
          </Link>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Panel title="New Laboratory Entry" subtitle="Indirect bilirubin auto-calculates from Total − Direct" className="xl:col-span-5">
          <form onSubmit={handleSave} className="space-y-3 text-[12px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium mb-1">Adult Patient</label>
                <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
                  {adultPatients.map((p) => (
                    <option key={p.id} value={p.id}>{p.patientCode} — {p.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Test Date &amp; Time</label>
                <input type="datetime-local" value={recordedAt} onChange={(e) => setRecordedAt(e.target.value)} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
            </div>

            {(['liver', 'function', 'cbc'] as const).map((grp) => (
              <div key={grp} className="pt-2 border-t border-[#E2E8F0]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#475569] mb-2">
                  {grp === 'liver' ? 'Liver Profile' : grp === 'function' ? 'Liver Function & Renal' : 'Complete Blood Count'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {ADULT_LAB_FIELDS.filter((f) => f.group === grp).map((meta) => {
                    const flag = getLabFlag(meta, vals[meta.key]);
                    return (
                      <div key={meta.key} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded p-2">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <label className="font-medium text-[#0F2942] truncate">{meta.shortLabel}</label>
                          <span className={`px-1.5 py-0.2 rounded text-[9.5px] font-semibold uppercase ${flagBadgeClass(flag)}`}>
                            {flag}
                          </span>
                        </div>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={vals[meta.key]}
                          onChange={(e) => handleField(meta.key, e.target.value)}
                          className="w-full px-2 py-1 border border-[#E2E8F0] rounded bg-white tabular-nums text-[12.5px]"
                        />
                        <p className="text-[10px] text-[#64748B] mt-0.5 tabular-nums">Ref: {formatRefRange(meta)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <div>
              <label className="block font-medium mb-1">Clinical Notes</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Specimen notes or clinician observation..." className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
            </div>

            {savedBanner && (
              <div className="flex items-center gap-1.5 text-[12px] text-[#15803D] bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5">
                <CheckCircle2 className="w-4 h-4" /> Laboratory panel saved &amp; alert criteria evaluated.
              </div>
            )}

            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-md bg-[#0D7377] hover:bg-[#09585B] text-white font-semibold">
              <Plus className="w-4 h-4" /> Save Laboratory Panel
            </button>
          </form>
        </Panel>

        <Panel title="Patient Laboratory History" subtitle={`${patientLabs.length} recorded panel(s)`} className="xl:col-span-7">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead className="bg-[#F6F8FA] text-[#475569] text-[10.5px] uppercase border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-2.5 py-2">Date</th>
                  <th className="px-2.5 py-2">T.Bili</th>
                  <th className="px-2.5 py-2">D.Bili</th>
                  <th className="px-2.5 py-2">ALT</th>
                  <th className="px-2.5 py-2">AST</th>
                  <th className="px-2.5 py-2">ALP</th>
                  <th className="px-2.5 py-2">Alb</th>
                  <th className="px-2.5 py-2">INR</th>
                  <th className="px-2.5 py-2">Source</th>
                  <th className="px-2.5 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {patientLabs.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-2.5 py-2 whitespace-nowrap text-[#475569]">{l.recordedAt.slice(0, 10)}</td>
                    <td className={`px-2.5 py-2 font-semibold ${l.totalBilirubin > 5 ? 'text-[#B91C1C]' : l.totalBilirubin > 1.2 ? 'text-[#B45309]' : 'text-[#15803D]'}`}>{l.totalBilirubin}</td>
                    <td className="px-2.5 py-2">{l.directBilirubin}</td>
                    <td className={`px-2.5 py-2 ${l.alt > 40 ? 'text-[#B45309] font-medium' : ''}`}>{l.alt}</td>
                    <td className={`px-2.5 py-2 ${l.ast > 40 ? 'text-[#B45309] font-medium' : ''}`}>{l.ast}</td>
                    <td className="px-2.5 py-2">{l.alp}</td>
                    <td className={`px-2.5 py-2 ${l.albumin < 3.5 ? 'text-[#B45309] font-medium' : ''}`}>{l.albumin}</td>
                    <td className={`px-2.5 py-2 ${l.inr > 1.2 ? 'text-[#B91C1C] font-semibold' : ''}`}>{l.inr}</td>
                    <td className="px-2.5 py-2">
                      <span className="px-1.5 py-0.5 rounded text-[10px] border border-[#E2E8F0] bg-slate-50 uppercase">
                        {l.source === 'ocr_verified' ? 'OCR' : 'Manual'}
                      </span>
                    </td>
                    <td className="px-2.5 py-2 text-right">
                      <button onClick={() => deleteAdultLab(l.id)} className="text-[#94A3B8] hover:text-[#B91C1C]" title="Delete reading">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
};
