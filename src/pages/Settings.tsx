import React, { useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { testMlConnection } from '../lib/predictionApi';
import { PageHeader, Panel } from '../components/ui/Primitives';

export const Settings: React.FC = () => {
  const { settings, updateSettings, resetDemoData } = useApp();
  const [urlInput, setUrlInput] = useState(settings.mlApiUrl);
  const [status, setStatus] = useState<{ online: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);

  const testConn = async () => {
    setTesting(true);
    updateSettings({ mlApiUrl: urlInput });
    const res = await testMlConnection(urlInput);
    setStatus(res);
    setTesting(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="System Settings &amp; Integrations" subtitle="Configure your optional Python FastAPI ML server and inspect database mode." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title="Python FastAPI ML Backend Connection" subtitle="Connect backend/main.py for live Random Forest / XGBoost + SHAP">
          <div className="space-y-3 text-[12.5px]">
            <div>
              <label className="block font-medium mb-1">FastAPI Base URL</label>
              <input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="http://localhost:8000" className="w-full px-3 py-2 border border-[#E2E8F0] rounded font-mono text-[12px]" />
            </div>
            <button onClick={testConn} disabled={testing} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0D7377] text-white font-semibold">
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} /> Save &amp; Test Connection
            </button>
            {status && (
              <div className={`p-2.5 rounded border text-[12px] ${status.online ? 'bg-emerald-50 border-emerald-200 text-[#15803D]' : 'bg-amber-50 border-amber-200 text-[#B45309]'}`}>
                <strong>{status.online ? 'Online:' : 'Offline / Fallback:'}</strong> {status.message}
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Database &amp; Alert Thresholds">
          <div className="space-y-3 text-[12.5px]">
            <div className="p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="font-semibold">Supabase Status: </span>
              {isSupabaseConfigured ? (
                <span className="text-[#15803D] font-medium">Configured via .env</span>
              ) : (
                <span className="text-[#B45309] font-medium">Local Persistent Store (add VITE_SUPABASE_URL to .env to connect cloud DB)</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Adult Bilirubin Alert (mg/dL)</label>
                <input type="number" step="0.5" value={settings.bilirubinAlertThreshold} onChange={(e) => updateSettings({ bilirubinAlertThreshold: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
              <div>
                <label className="block font-medium mb-1">INR Alert Threshold</label>
                <input type="number" step="0.1" value={settings.inrAlertThreshold} onChange={(e) => updateSettings({ inrAlertThreshold: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
              </div>
            </div>
            <button
              onClick={() => {
                if (window.confirm('Reset all local records back to the initial seeded demo cohort?')) {
                  resetDemoData();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#E2E8F0] text-[#B91C1C] hover:bg-red-50 text-[12px] font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
};
