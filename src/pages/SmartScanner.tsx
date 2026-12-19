import React, { useState } from 'react';
import { CheckCircle2, FileScan, Upload } from 'lucide-react';
import Tesseract from 'tesseract.js';
import { useApp } from '../context/AppContext';
import { ParsedLabItem, parseLabText, SAMPLE_OCR_REPORT_TEXT } from '../lib/ocrParser';
import { ClinicalBanner, PageHeader, Panel } from '../components/ui/Primitives';

export const SmartScanner: React.FC = () => {
  const { adultPatients, addAdultLab } = useApp();
  const [patientId, setPatientId] = useState(adultPatients[0]?.id ?? '');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState('Upload a JPG/PNG lab report image or load the sample report to test OCR extraction.');
  const [items, setItems] = useState<ParsedLabItem[]>([]);
  const [saved, setSaved] = useState(false);

  const handleFile = async (file: File) => {
    setSaved(false);
    const url = URL.createObjectURL(file);
    setPreviewUrl(file.type.startsWith('image/') ? url : null);

    if (file.type === 'application/pdf') {
      setStatusMsg('PDF selected — for direct browser OCR, please upload a JPG/PNG image screenshot of the report, or paste text below to parse instantly.');
      return;
    }

    setProgress(0);
    setStatusMsg('Running in-browser Tesseract OCR...');
    try {
      const result = await Tesseract.recognize(file, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100));
        },
      });
      setRawText(result.data.text);
      const parsed = parseLabText(result.data.text);
      setItems(parsed);
      const foundCount = parsed.filter((x) => x.status === 'found').length;
      setStatusMsg(`OCR complete: extracted ${foundCount} of ${parsed.length} lab parameters. Please verify every value before saving.`);
    } catch {
      setStatusMsg('OCR extraction failed on this image. Please try a clearer image or paste report text.');
    } finally {
      setProgress(null);
    }
  };

  const loadSample = () => {
    setSaved(false);
    setPreviewUrl(null);
    setRawText(SAMPLE_OCR_REPORT_TEXT);
    const parsed = parseLabText(SAMPLE_OCR_REPORT_TEXT);
    setItems(parsed);
    setStatusMsg(`Sample report parsed: ${parsed.filter((x) => x.status === 'found').length} parameters ready for clinician verification.`);
  };

  const reparseText = () => {
    setItems(parseLabText(rawText));
  };

  const updateValue = (key: string, val: string) => {
    setItems((prev) =>
      prev.map((it) =>
        it.key === key
          ? { ...it, value: val === '' ? null : parseFloat(val), status: val === '' ? 'missing' : 'found' }
          : it
      )
    );
  };

  const handleSaveVerified = () => {
    const get = (k: string, fallback = 0) => items.find((i) => i.key === k)?.value ?? fallback;
    const total = get('totalBilirubin');
    if (!patientId || total <= 0) {
      setStatusMsg('Please verify at least Total Bilirubin (> 0) before saving.');
      return;
    }
    const direct = get('directBilirubin');
    addAdultLab({
      patientId,
      recordedAt: new Date().toISOString(),
      totalBilirubin: total,
      directBilirubin: direct,
      indirectBilirubin: get('indirectBilirubin', Math.max(0, Math.round((total - direct) * 100) / 100)),
      alt: get('alt'),
      ast: get('ast'),
      alp: get('alp'),
      ggt: get('ggt'),
      albumin: get('albumin'),
      inr: get('inr'),
      creatinine: get('creatinine'),
      urea: get('urea'),
      hemoglobin: get('hemoglobin'),
      wbc: get('wbc'),
      platelets: get('platelets'),
      source: 'ocr_verified',
      notes: 'Imported via Smart Report Scanner after manual verification.',
      isDemo: false,
    });
    setSaved(true);
    setStatusMsg('Verified values saved as a new laboratory record (existing history preserved).');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Smart Report Scanner (OCR)"
        subtitle="Real browser OCR via Tesseract.js — mandatory human verification before saving to patient records."
        badge="Innovation"
        actions={
          <button
            onClick={loadSample}
            className="px-3 py-1.5 rounded border border-[#0D7377] text-[#0D7377] hover:bg-[#F0F7F8] text-[12px] font-semibold"
          >
            Load Sample Lab Report
          </button>
        }
      />

      <ClinicalBanner tone="warn">
        OCR never overwrites existing records automatically. Review every extracted value against the original report before clicking <strong>Verify &amp; Save</strong>.
      </ClinicalBanner>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="1. Upload &amp; Raw OCR Text" className="lg:col-span-5">
          <div className="space-y-3 text-[12.5px]">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#CBD5E1] rounded-md p-5 cursor-pointer hover:border-[#0D7377] bg-[#F8FAFC]">
              <Upload className="w-5 h-5 text-[#0D7377] mb-1" />
              <span className="font-medium text-[#0F2942]">Choose JPG / PNG Lab Report</span>
              <span className="text-[11px] text-[#64748B] mt-0.5">Processed privately in your browser</span>
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </label>

            {progress !== null && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Extracting text...</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <div className="h-2 bg-slate-200 rounded overflow-hidden">
                  <div className="h-full bg-[#0D7377] transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <p className="text-[11.5px] text-[#475569]">{statusMsg}</p>

            {previewUrl && (
              <img src={previewUrl} alt="Uploaded report preview" className="w-full max-h-[220px] object-contain border border-[#E2E8F0] rounded bg-white" />
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold uppercase text-[#475569]">Extracted / Pasted Text</span>
                <button onClick={reparseText} className="text-[11px] font-semibold text-[#0D7377] hover:underline">Re-parse Values</button>
              </div>
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste lab report text here or run OCR on an image..."
                className="w-full font-mono text-[11px] p-2 border border-[#E2E8F0] rounded"
              />
            </div>
          </div>
        </Panel>

        <Panel title="2. Clinician Verification Workspace" subtitle="Edit values before importing" className="lg:col-span-7">
          <div className="space-y-3 text-[12px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex-1 min-w-[220px]">
                <label className="block font-medium mb-1">Target Adult Patient</label>
                <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
                  {adultPatients.map((p) => (
                    <option key={p.id} value={p.id}>{p.patientCode} — {p.fullName}</option>
                  ))}
                </select>
              </div>
            </div>

            {items.length === 0 ? (
              <div className="py-10 text-center text-[#64748B]">
                <FileScan className="w-7 h-7 mx-auto mb-2 text-[#94A3B8]" />
                No extracted parameters yet. Upload a report or click "Load Sample Lab Report".
              </div>
            ) : (
              <>
                <div className="overflow-x-auto border border-[#E2E8F0] rounded">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#F6F8FA] text-[10.5px] uppercase text-[#475569] border-b border-[#E2E8F0]">
                      <tr>
                        <th className="px-3 py-2">Parameter</th>
                        <th className="px-3 py-2">Verified Value</th>
                        <th className="px-3 py-2">Unit</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {items.map((it) => (
                        <tr key={it.key}>
                          <td className="px-3 py-1.5 font-medium text-[#0F2942]">{it.label}</td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              step="any"
                              value={it.value ?? ''}
                              onChange={(e) => updateValue(it.key, e.target.value)}
                              className="w-24 px-2 py-1 border border-[#E2E8F0] rounded tabular-nums"
                              placeholder="—"
                            />
                          </td>
                          <td className="px-3 py-1.5 text-[#64748B]">{it.unit}</td>
                          <td className="px-3 py-1.5">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${it.status === 'found' ? 'bg-emerald-50 text-[#15803D] border border-emerald-200' : 'bg-slate-100 text-[#64748B]'}`}>
                              {it.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {saved && (
                  <div className="flex items-center gap-1.5 p-2 rounded bg-emerald-50 border border-emerald-200 text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4" /> Saved to patient lab history as <strong>OCR Verified</strong>.
                  </div>
                )}

                <button
                  onClick={handleSaveVerified}
                  className="w-full py-2 rounded-md bg-[#0D7377] hover:bg-[#09585B] text-white font-semibold"
                >
                  Verify &amp; Save to Patient Record
                </button>
              </>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
};
