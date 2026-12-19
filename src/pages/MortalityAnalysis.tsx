import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { ClinicalBanner, PageHeader, Panel, StatTile } from '../components/ui/Primitives';

export const MortalityAnalysis: React.FC<{ defaultTab?: 'adult' | 'neonatal' }> = ({ defaultTab = 'adult' }) => {
  const { adultPatients, adultLabs, neonatalPatients, neonatalMeasurements, outcomes, hospitals } = useApp();
  const [tab, setTab] = useState<'adult' | 'neonatal'>(defaultTab);
  const [hospFilter, setHospFilter] = useState('all');

  const adultStats = useMemo(() => {
    const pts = adultPatients.filter((p) => hospFilter === 'all' || p.hospitalId === hospFilter);
    const out = outcomes.filter((o) => o.patientType === 'adult' && pts.some((p) => p.id === o.patientId));
    const deceased = out.filter((o) => o.outcome === 'deceased').length;
    const recovered = out.filter((o) => o.outcome === 'recovered').length;
    const total = pts.length;

    const ageBands = ['18–39', '40–59', '60+'].map((band) => {
      const members = pts.filter((p) => (band === '18–39' ? p.age < 40 : band === '40–59' ? p.age >= 40 && p.age < 60 : p.age >= 60));
      const mOut = out.filter((o) => members.some((m) => m.id === o.patientId));
      return {
        band,
        Recovered: mOut.filter((o) => o.outcome === 'recovered').length,
        Ongoing: mOut.filter((o) => o.outcome === 'under_treatment' || o.outcome === 'improved').length,
        Deceased: mOut.filter((o) => o.outcome === 'deceased').length,
      };
    });

    const labByOutcome = ['recovered', 'under_treatment', 'deceased'].map((st) => {
      const ids = out.filter((o) => o.outcome === st).map((o) => o.patientId);
      const latestVals = ids
        .map((id) => adultLabs.filter((l) => l.patientId === id).sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0])
        .filter(Boolean);
      const avg = (fn: (l: (typeof latestVals)[number]) => number) =>
        latestVals.length ? Math.round((latestVals.reduce((a, b) => a + fn(b), 0) / latestVals.length) * 10) / 10 : 0;
      return { outcome: st.replace('_', ' '), avgBili: avg((l) => l.totalBilirubin), avgInr: avg((l) => l.inr), avgAlb: avg((l) => l.albumin) };
    });

    return {
      total,
      deceased,
      recovered,
      mortalityRate: total ? ((deceased / total) * 100).toFixed(1) : '0.0',
      recoveryRate: total ? ((recovered / total) * 100).toFixed(1) : '0.0',
      ageBands,
      labByOutcome,
      pie: [
        { name: 'Recovered', value: recovered, fill: '#15803D' },
        { name: 'Ongoing / Improved', value: Math.max(0, total - recovered - deceased), fill: '#0D7377' },
        { name: 'Recorded Mortality', value: deceased, fill: '#B91C1C' },
      ],
    };
  }, [adultPatients, adultLabs, outcomes, hospFilter]);

  const neoStats = useMemo(() => {
    const babies = neonatalPatients.filter((b) => hospFilter === 'all' || b.hospitalId === hospFilter);
    const out = outcomes.filter((o) => o.patientType === 'neonatal' && babies.some((b) => b.id === o.patientId));
    const deceased = out.filter((o) => o.outcome === 'deceased').length;
    const recovered = out.filter((o) => o.outcome === 'recovered').length;
    const gaBands = ['<35w (Preterm)', '35–37w (Late)', '38w+ (Term)'].map((band) => {
      const members = babies.filter((b) =>
        band.startsWith('<35') ? b.gestationalAgeWeeks < 35 : band.startsWith('35') ? b.gestationalAgeWeeks >= 35 && b.gestationalAgeWeeks < 38 : b.gestationalAgeWeeks >= 38
      );
      const mOut = out.filter((o) => members.some((m) => m.id === o.patientId));
      return {
        band,
        Recovered: mOut.filter((o) => o.outcome === 'recovered').length,
        Ongoing: mOut.filter((o) => o.outcome === 'under_treatment').length,
        Deceased: mOut.filter((o) => o.outcome === 'deceased').length,
      };
    });
    const avgTsb = neonatalMeasurements.length
      ? Math.round((neonatalMeasurements.reduce((a, b) => a + b.tsbMgDl, 0) / neonatalMeasurements.length) * 10) / 10
      : 0;
    return {
      total: babies.length,
      deceased,
      recovered,
      mortalityRate: babies.length ? ((deceased / babies.length) * 100).toFixed(1) : '0.0',
      gaBands,
      avgTsb,
    };
  }, [neonatalPatients, neonatalMeasurements, outcomes, hospFilter]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Mortality Pattern Intelligence"
        subtitle="Recorded-outcome statistical analytics — Adult and Neonatal cohorts analyzed strictly separately."
        actions={
          <div className="flex items-center gap-2">
            <select value={hospFilter} onChange={(e) => setHospFilter(e.target.value)} className="px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white text-[12px]">
              <option value="all">All Hospitals</option>
              {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <div className="flex border border-[#E2E8F0] rounded overflow-hidden text-[12px]">
              <button onClick={() => setTab('adult')} className={`px-3 py-1.5 font-medium ${tab === 'adult' ? 'bg-[#0F2942] text-white' : 'bg-white text-[#475569]'}`}>Adult</button>
              <button onClick={() => setTab('neonatal')} className={`px-3 py-1.5 font-medium ${tab === 'neonatal' ? 'bg-[#0D7377] text-white' : 'bg-white text-[#475569]'}`}>Neonatal</button>
            </div>
          </div>
        }
      />

      <ClinicalBanner tone="warn" title="Association ≠ Causation Notice">
        Statistics below reflect <strong>recorded historical outcomes only</strong>. Presence of jaundice or elevated bilirubin does not establish direct causation of mortality unless clinically verified.
      </ClinicalBanner>

      {tab === 'adult' ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <StatTile label="Adult Cohort" value={adultStats.total} />
            <StatTile label="Recovered" value={adultStats.recovered} tone="ok" />
            <StatTile label="Recorded Deaths" value={adultStats.deceased} tone="crit" />
            <StatTile label="Mortality Rate" value={`${adultStats.mortalityRate}%`} tone="crit" />
            <StatTile label="Recovery Rate" value={`${adultStats.recoveryRate}%`} tone="teal" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Panel title="Age-Group Outcome Distribution" className="lg:col-span-2">
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={adultStats.ageBands}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Recovered" fill="#15803D" />
                    <Bar dataKey="Ongoing" fill="#0D7377" />
                    <Bar dataKey="Deceased" fill="#B91C1C" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Outcome Share">
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={adultStats.pie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                      {adultStats.pie.map((d) => <Cell key={d.name} fill={d.fill} />)}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <Panel title="Associated Laboratory Profile by Outcome (Mean)">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px] tabular-nums">
                <thead className="bg-[#F6F8FA] text-[#475569] text-[11px] uppercase border-b border-[#E2E8F0]">
                  <tr><th className="px-3 py-2">Outcome Group</th><th className="px-3 py-2">Avg Total Bilirubin</th><th className="px-3 py-2">Avg INR</th><th className="px-3 py-2">Avg Albumin</th></tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {adultStats.labByOutcome.map((r) => (
                    <tr key={r.outcome}>
                      <td className="px-3 py-2 capitalize font-medium">{r.outcome}</td>
                      <td className="px-3 py-2">{r.avgBili} mg/dL</td>
                      <td className="px-3 py-2">{r.avgInr}</td>
                      <td className="px-3 py-2">{r.avgAlb} g/dL</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatTile label="Neonatal Cohort" value={neoStats.total} tone="teal" />
            <StatTile label="Recovered" value={neoStats.recovered} tone="ok" />
            <StatTile label="Recorded Mortality" value={neoStats.deceased} tone="crit" />
            <StatTile label="Mean TSB (all)" value={`${neoStats.avgTsb} mg/dL`} />
          </div>
          <Panel title="Gestational-Age Band Outcomes">
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={neoStats.gaBands}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Recovered" fill="#15803D" />
                  <Bar dataKey="Ongoing" fill="#0D7377" />
                  <Bar dataKey="Deceased" fill="#B91C1C" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
};
