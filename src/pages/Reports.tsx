import React, { useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadCsv, generateAdultPdfReport, generateNeonatalPdfReport } from '../lib/exports';
import { PageHeader, Panel } from '../components/ui/Primitives';

export const Reports: React.FC = () => {
  const { adultPatients, adultLabs, neonatalPatients, neonatalMeasurements, predictions, treatments, followUps, outcomes, hospitalName } = useApp();
  const [adultId, setAdultId] = useState(adultPatients[0]?.id ?? '');
  const [babyId, setBabyId] = useState(neonatalPatients[0]?.id ?? '');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Clinical Reports (PDF &amp; CSV)"
        subtitle="Generate hospital-formatted downloadable PDF reports and structured CSV exports."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Panel title="Adult Clinical Summary PDF" subtitle="Includes demographics, labs with flags, prediction history, treatments">
          <div className="space-y-3 text-[12.5px]">
            <select value={adultId} onChange={(e) => setAdultId(e.target.value)} className="w-full px-2.5 py-2 border border-[#E2E8F0] rounded bg-white">
              {adultPatients.map((p) => <option key={p.id} value={p.id}>{p.patientCode} — {p.fullName}</option>)}
            </select>
            <button
              onClick={() => {
                const p = adultPatients.find((x) => x.id === adultId);
                if (!p) return;
                generateAdultPdfReport({
                  patient: p,
                  hospitalName: hospitalName(p.hospitalId),
                  labs: adultLabs.filter((l) => l.patientId === p.id),
                  predictions: predictions.filter((pr) => pr.patientType === 'adult' && pr.patientId === p.id),
                  treatments: treatments.filter((t) => t.patientType === 'adult' && t.patientId === p.id),
                  followUps: followUps.filter((f) => f.patientType === 'adult' && f.patientId === p.id),
                  outcome: outcomes.find((o) => o.patientType === 'adult' && o.patientId === p.id),
                });
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2 rounded bg-[#0F2942] text-white font-semibold"
            >
              <FileDown className="w-4 h-4" /> Download Adult PDF Report
            </button>
          </div>
        </Panel>

        <Panel title="Neonatal Summary PDF" subtitle="Includes GA, birth weight, TSB/TcB log, and phototherapy">
          <div className="space-y-3 text-[12.5px]">
            <select value={babyId} onChange={(e) => setBabyId(e.target.value)} className="w-full px-2.5 py-2 border border-[#E2E8F0] rounded bg-white">
              {neonatalPatients.map((b) => <option key={b.id} value={b.id}>{b.babyCode} — {b.babyName}</option>)}
            </select>
            <button
              onClick={() => {
                const b = neonatalPatients.find((x) => x.id === babyId);
                if (!b) return;
                generateNeonatalPdfReport({
                  baby: b,
                  hospitalName: hospitalName(b.hospitalId),
                  measurements: neonatalMeasurements.filter((m) => m.babyId === b.id),
                  predictions: predictions.filter((pr) => pr.patientType === 'neonatal' && pr.patientId === b.id),
                  treatments: treatments.filter((t) => t.patientType === 'neonatal' && t.patientId === b.id),
                });
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2 rounded bg-[#0D7377] text-white font-semibold"
            >
              <FileDown className="w-4 h-4" /> Download Neonatal PDF Report
            </button>
          </div>
        </Panel>
      </div>

      <Panel title="Bulk CSV Exports">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadCsv('adult_labs_export.csv', adultLabs as unknown as Record<string, unknown>[])}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E2E8F0] rounded bg-white hover:bg-[#F6F8FA] text-[12.5px] font-medium"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#0D7377]" /> Export Adult Labs CSV
          </button>
          <button
            onClick={() => downloadCsv('neonatal_measurements_export.csv', neonatalMeasurements as unknown as Record<string, unknown>[])}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E2E8F0] rounded bg-white hover:bg-[#F6F8FA] text-[12.5px] font-medium"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#0D7377]" /> Export Neonatal Readings CSV
          </button>
        </div>
      </Panel>
    </div>
  );
};
