import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, FileScan, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ClinicalBanner, PageHeader, Panel, RiskBadge, StatTile } from '../components/ui/Primitives';

const RISK_COLORS: Record<string, string> = {
  low: '#15803D',
  moderate: '#B45309',
  high: '#EA580C',
  critical: '#B91C1C',
};

export const Dashboard: React.FC = () => {
  const {
    adultPatients,
    neonatalPatients,
    adultLabs,
    predictions,
    outcomes,
    alerts,
    currentUser,
  } = useApp();
  const [cohortFilter, setCohortFilter] = useState<'all' | 'real' | 'demo'>('all');

  const filteredAdults = useMemo(
    () => adultPatients.filter((p) => (cohortFilter === 'all' ? true : cohortFilter === 'demo' ? p.isDemo : !p.isDemo)),
    [adultPatients, cohortFilter]
  );
  const filteredNeo = useMemo(
    () => neonatalPatients.filter((b) => (cohortFilter === 'all' ? true : cohortFilter === 'demo' ? b.isDemo : !b.isDemo)),
    [neonatalPatients, cohortFilter]
  );

  const openAlerts = alerts.filter((a) => a.status === 'open');
  const recovered = outcomes.filter((o) => o.outcome === 'recovered').length;
  const deceased = outcomes.filter((o) => o.outcome === 'deceased').length;

  const riskCounts = useMemo(() => {
    const map = { low: 0, moderate: 0, high: 0, critical: 0 };
    predictions.forEach((pr) => {
      map[pr.riskCategory] += 1;
    });
    return Object.entries(map).map(([name, count]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      key: name,
      count,
    }));
  }, [predictions]);

  const outcomeData = useMemo(() => {
    const map: Record<string, number> = {};
    outcomes.forEach((o) => {
      map[o.outcome] = (map[o.outcome] ?? 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({
      name: name.replace('_', ' '),
      value,
    }));
  }, [outcomes]);

  const populationData = [
    { name: 'Adult (Primary)', count: filteredAdults.length, fill: '#0F2942' },
    { name: 'Neonatal (Secondary)', count: filteredNeo.length, fill: '#0D7377' },
  ];

  const bilirubinTrend = useMemo(() => {
    const byDate: Record<string, { sum: number; count: number }> = {};
    adultLabs.forEach((l) => {
      const d = l.recordedAt.slice(5, 10);
      if (!byDate[d]) byDate[d] = { sum: 0, count: 0 };
      byDate[d].sum += l.totalBilirubin;
      byDate[d].count += 1;
    });
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([date, v]) => ({ date, avgBilirubin: Math.round((v.sum / v.count) * 10) / 10 }));
  }, [adultLabs]);

  const isAnalyst = currentUser?.role === 'research_analyst';

  return (
    <div className="space-y-4">
      <PageHeader
        title="Clinical Overview Dashboard"
        subtitle="Live database summary — Adult Jaundice (primary 75% focus) and Neonatal Jaundice (secondary 25%)."
        badge={cohortFilter === 'demo' ? 'Demo Data' : cohortFilter === 'real' ? 'Real Records' : 'All Records'}
        actions={
          <div className="flex items-center border border-[#E2E8F0] rounded-md bg-white overflow-hidden text-[11.5px]">
            {(['all', 'real', 'demo'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setCohortFilter(m)}
                className={`px-2.5 py-1 capitalize font-medium ${
                  cohortFilter === m ? 'bg-[#0F2942] text-white' : 'text-[#475569] hover:bg-[#F6F8FA]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        }
      />

      <ClinicalBanner tone="info">
        Predictions currently run in <strong>Demo Rule Preview</strong> unless your Python FastAPI ML backend is connected in{' '}
        <Link to="/settings" className="underline font-semibold text-[#0D7377]">
          Settings
        </Link>
        . Mortality statistics reflect recorded outcomes only.
      </ClinicalBanner>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
        <StatTile label="Total Patients" value={filteredAdults.length + filteredNeo.length} hint="Adult + Neonatal" />
        <StatTile label="Adult Cohort" value={filteredAdults.length} tone="default" hint="Primary population" />
        <StatTile label="Neonatal Cohort" value={filteredNeo.length} tone="teal" hint="Secondary population" />
        <StatTile label="Open Alerts" value={openAlerts.length} tone={openAlerts.length > 0 ? 'warn' : 'ok'} hint="Needs review" />
        <StatTile label="Recovered" value={recovered} tone="ok" hint="Recorded outcomes" />
        <StatTile label="Recorded Mortality" value={deceased} tone="crit" hint="Actual outcomes only" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel title="Risk Assessment Distribution" subtitle="Across saved Adult & Neonatal evaluations" className="lg:col-span-1">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskCounts} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                  {riskCounts.map((r) => (
                    <Cell key={r.key} fill={RISK_COLORS[r.key]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Mean Adult Total Bilirubin Trend" subtitle="mg/dL across recorded lab dates" className="lg:col-span-2">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bilirubinTrend} margin={{ top: 8, right: 16, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="avgBilirubin"
                  name="Avg T. Bilirubin (mg/dL)"
                  stroke="#0D7377"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#0F2942' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel title="Population Split" subtitle="Separate clinical models">
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={populationData} dataKey="count" nameKey="name" innerRadius={48} outerRadius={74} paddingAngle={3}>
                  {populationData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Recorded Outcomes" subtitle="From patient_outcomes table">
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outcomeData} layout="vertical" margin={{ top: 4, right: 16, left: 24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="value" fill="#0F2942" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Recent Assessments"
          subtitle={isAnalyst ? 'De-identified summary' : 'Click to inspect clinical workflow'}
          action={
            !isAnalyst && (
              <Link to="/adult/prediction" className="text-[11.5px] font-medium text-[#0D7377] hover:underline flex items-center gap-1">
                New <ArrowRight className="w-3 h-3" />
              </Link>
            )
          }
        >
          <div className="divide-y divide-[#E2E8F0]">
            {predictions.slice(0, 5).map((pr) => {
              const label = isAnalyst
                ? `${pr.patientType.toUpperCase()} Cohort #${pr.patientId.slice(-3)}`
                : pr.patientType === 'adult'
                ? adultPatients.find((p) => p.id === pr.patientId)?.patientCode ?? pr.patientId
                : neonatalPatients.find((b) => b.id === pr.patientId)?.babyCode ?? pr.patientId;
              return (
                <div key={pr.id} className="py-2 flex items-center justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <p className="font-mono font-medium text-[#0F2942] tabular-nums">{label}</p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {pr.modelMode === 'fastapi_ml' ? 'Live ML' : 'Demo Rules'} · {new Date(pr.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <RiskBadge risk={pr.riskCategory} />
                </div>
              );
            })}
          </div>
          {!isAnalyst && (
            <div className="mt-3 pt-3 border-t border-[#E2E8F0] grid grid-cols-3 gap-2 text-[11.5px]">
              <Link to="/intelligence/scanner" className="flex items-center justify-center gap-1 py-1.5 rounded border border-[#E2E8F0] hover:bg-[#F6F8FA] text-[#0F2942] font-medium">
                <FileScan className="w-3.5 h-3.5 text-[#0D7377]" /> OCR
              </Link>
              <Link to="/adult/prediction" className="flex items-center justify-center gap-1 py-1.5 rounded border border-[#E2E8F0] hover:bg-[#F6F8FA] text-[#0F2942] font-medium">
                <Sparkles className="w-3.5 h-3.5 text-[#0D7377]" /> Predict
              </Link>
              <Link to="/intelligence/priority-board" className="flex items-center justify-center gap-1 py-1.5 rounded border border-[#E2E8F0] hover:bg-[#F6F8FA] text-[#0F2942] font-medium">
                <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" /> Alerts
              </Link>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};
