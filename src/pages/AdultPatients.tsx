import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, FlaskConical, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdultHistory, AdultPatient, AdultSymptoms, PatientStatus } from '../types/clinical';
import { EmptyState, Modal, PageHeader, RiskBadge, StatusBadge } from '../components/ui/Primitives';

const EMPTY_SYMPTOMS: AdultSymptoms = {
  yellowSkin: false,
  yellowEyes: false,
  darkUrine: false,
  paleStools: false,
  abdominalPain: false,
  fever: false,
  fatigue: false,
  nausea: false,
  vomiting: false,
  lossOfAppetite: false,
  itching: false,
};

const EMPTY_HISTORY: AdultHistory = {
  previousJaundice: false,
  liverDisease: false,
  hepatitisHistory: false,
  diabetes: false,
  alcoholHistory: false,
  previousSurgery: false,
  medications: '',
  familyHistory: '',
};

export const AdultPatients: React.FC = () => {
  const {
    adultPatients,
    adultLabs,
    hospitals,
    hospitalName,
    latestRiskForPatient,
    addAdultPatient,
    updateAdultPatient,
    deleteAdultPatient,
    globalSearch,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PatientStatus>('all');
  const [hospitalFilter, setHospitalFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdultPatient | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdultPatient | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    age: 40,
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    dob: '1986-01-01',
    heightCm: 168,
    weightKg: 68,
    bloodGroup: 'O+',
    phone: '',
    email: '',
    address: '',
    hospitalId: hospitals[0]?.id ?? 'hosp-1',
    assignedDoctor: 'Dr. Arjun Krishnan',
    admissionDate: new Date().toISOString().slice(0, 10),
    status: 'active' as PatientStatus,
    symptoms: { ...EMPTY_SYMPTOMS },
    history: { ...EMPTY_HISTORY },
    isDemo: false,
  });

  const q = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(
    () =>
      adultPatients.filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (hospitalFilter !== 'all' && p.hospitalId !== hospitalFilter) return false;
        if (q && !`${p.patientCode} ${p.fullName} ${p.assignedDoctor}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [adultPatients, statusFilter, hospitalFilter, q]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      age: 40,
      gender: 'Male',
      dob: '1986-01-01',
      heightCm: 168,
      weightKg: 68,
      bloodGroup: 'O+',
      phone: '',
      email: '',
      address: '',
      hospitalId: hospitals[0]?.id ?? 'hosp-1',
      assignedDoctor: 'Dr. Arjun Krishnan',
      admissionDate: new Date().toISOString().slice(0, 10),
      status: 'active',
      symptoms: { ...EMPTY_SYMPTOMS },
      history: { ...EMPTY_HISTORY },
      isDemo: false,
    });
    setModalOpen(true);
  };

  const openEdit = (p: AdultPatient) => {
    setEditing(p);
    setForm({
      fullName: p.fullName,
      age: p.age,
      gender: p.gender,
      dob: p.dob,
      heightCm: p.heightCm,
      weightKg: p.weightKg,
      bloodGroup: p.bloodGroup,
      phone: p.phone,
      email: p.email,
      address: p.address,
      hospitalId: p.hospitalId,
      assignedDoctor: p.assignedDoctor,
      admissionDate: p.admissionDate,
      status: p.status,
      symptoms: { ...p.symptoms },
      history: { ...p.history },
      isDemo: p.isDemo,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updateAdultPatient(editing.id, form);
    else addAdultPatient(form);
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Adult Patients Registry"
        subtitle="Primary jaundice population (75% focus) — full registration, clinical history, and symptoms."
        badge={`${filtered.length} records`}
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0D7377] hover:bg-[#09585B] text-white text-[12.5px] font-semibold"
          >
            <Plus className="w-4 h-4" /> Register Adult Patient
          </button>
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="p-3 border-b border-[#E2E8F0] flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ID, name, or doctor..."
              className="w-full pl-8 pr-2.5 py-1.5 border border-[#E2E8F0] rounded text-[12px]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PatientStatus)}
            className="px-2.5 py-1.5 border border-[#E2E8F0] rounded text-[12px] bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="monitored">Monitored</option>
            <option value="recovered">Recovered</option>
            <option value="discharged">Discharged</option>
            <option value="deceased">Deceased</option>
          </select>
          <select
            value={hospitalFilter}
            onChange={(e) => setHospitalFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-[#E2E8F0] rounded text-[12px] bg-white"
          >
            <option value="all">All Hospitals</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No adult patients match your filters"
            description="Adjust search terms or register a new adult patient record."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead className="bg-[#F6F8FA] text-[#475569] text-[11px] uppercase tracking-wide border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3.5 py-2.5">Patient ID</th>
                  <th className="px-3.5 py-2.5">Full Name</th>
                  <th className="px-3.5 py-2.5">Age / Sex</th>
                  <th className="px-3.5 py-2.5">Latest T. Bili</th>
                  <th className="px-3.5 py-2.5">Risk</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5">Hospital</th>
                  <th className="px-3.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((p) => {
                  const latestLab = adultLabs
                    .filter((l) => l.patientId === p.id)
                    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
                  const risk = latestRiskForPatient('adult', p.id);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3.5 py-2.5 font-mono text-[12px] font-medium text-[#0F2942] tabular-nums whitespace-nowrap">
                        {p.patientCode}
                        {p.isDemo && <span className="ml-1.5 text-[9.5px] px-1 py-0.5 rounded bg-amber-50 text-[#B45309] border border-amber-200">DEMO</span>}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-[#0F2942]">
                        <Link to={`/care/passport?type=adult&id=${p.id}`} className="hover:text-[#0D7377] hover:underline">
                          {p.fullName}
                        </Link>
                      </td>
                      <td className="px-3.5 py-2.5 tabular-nums text-[#475569]">{p.age}y / {p.gender[0]}</td>
                      <td className="px-3.5 py-2.5 tabular-nums">
                        {latestLab ? (
                          <span className={latestLab.totalBilirubin > 5 ? 'font-semibold text-[#B91C1C]' : latestLab.totalBilirubin > 1.2 ? 'font-semibold text-[#B45309]' : 'text-[#15803D]'}>
                            {latestLab.totalBilirubin} mg/dL
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5"><RiskBadge risk={risk?.riskCategory} /></td>
                      <td className="px-3.5 py-2.5"><StatusBadge status={p.status} /></td>
                      <td className="px-3.5 py-2.5 text-[#475569] max-w-[180px] truncate">{hospitalName(p.hospitalId)}</td>
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/adult/assessment?patientId=${p.id}`}
                            title="Add Lab / Assessment"
                            className="p-1 rounded border border-[#E2E8F0] hover:bg-[#F6F8FA] text-[#0D7377]"
                          >
                            <FlaskConical className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => openEdit(p)}
                            title="Edit"
                            className="p-1 rounded border border-[#E2E8F0] hover:bg-[#F6F8FA] text-[#0F2942]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(p)}
                            title="Delete"
                            className="p-1 rounded border border-[#E2E8F0] hover:bg-red-50 text-[#B91C1C]"
                          >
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
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit Patient ${editing.patientCode}` : 'Register New Adult Patient'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-[12.5px]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Full Name *</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
            </div>
            <div>
              <label className="block font-medium mb-1">Age (yrs) *</label>
              <input type="number" min={18} max={120} required value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
            </div>
            <div>
              <label className="block font-medium mb-1">Gender</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' | 'Other' })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Blood Group</label>
              <select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
                {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PatientStatus })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
                <option value="active">Active</option><option value="monitored">Monitored</option><option value="recovered">Recovered</option><option value="discharged">Discharged</option><option value="deceased">Deceased</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Height (cm)</label>
              <input type="number" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
            </div>
            <div>
              <label className="block font-medium mb-1">Weight (kg)</label>
              <input type="number" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
            </div>
            <div>
              <label className="block font-medium mb-1">Contact Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
            </div>
            <div>
              <label className="block font-medium mb-1">Hospital</label>
              <select value={form.hospitalId} onChange={(e) => setForm({ ...form, hospitalId: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded bg-white">
                {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Assigned Doctor</label>
              <input value={form.assignedDoctor} onChange={(e) => setForm({ ...form, assignedDoctor: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
            </div>
            <div>
              <label className="block font-medium mb-1">Admission Date</label>
              <input type="date" value={form.admissionDate} onChange={(e) => setForm({ ...form, admissionDate: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E2E8F0] rounded tabular-nums" />
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3">
            <p className="font-semibold text-[#0F2942] mb-2">Presenting Symptoms</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.keys(form.symptoms).map((k) => {
                const key = k as keyof AdultSymptoms;
                return (
                  <label key={k} className="flex items-center gap-1.5 text-[12px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.symptoms[key]}
                      onChange={(e) => setForm({ ...form, symptoms: { ...form.symptoms, [key]: e.target.checked } })}
                    />
                    <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3">
            <p className="font-semibold text-[#0F2942] mb-2">Medical History</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2.5">
              {(['previousJaundice', 'liverDisease', 'hepatitisHistory', 'diabetes', 'alcoholHistory', 'previousSurgery'] as const).map((key) => (
                <label key={key} className="flex items-center gap-1.5 text-[12px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.history[key]}
                    onChange={(e) => setForm({ ...form, history: { ...form.history, [key]: e.target.checked } })}
                  />
                  <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                </label>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input placeholder="Current medications..." value={form.history.medications} onChange={(e) => setForm({ ...form, history: { ...form.history, medications: e.target.value } })} className="px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
              <input placeholder="Relevant family history..." value={form.history.familyHistory} onChange={(e) => setForm({ ...form, history: { ...form.history, familyHistory: e.target.value } })} className="px-2.5 py-1.5 border border-[#E2E8F0] rounded" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-[#E2E8F0] text-[#475569] font-medium">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-[#0D7377] hover:bg-[#09585B] text-white font-semibold">
              {editing ? 'Save Changes' : 'Register Patient'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={Boolean(deleteTarget)} title="Confirm Record Deletion" onClose={() => setDeleteTarget(null)} maxWidth="max-w-md">
        <p className="text-[13px] text-[#475569]">
          Delete patient <strong className="text-[#0F2942]">{deleteTarget?.fullName} ({deleteTarget?.patientCode})</strong> and linked laboratory/prediction history? This action is recorded in audit logs.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={() => setDeleteTarget(null)} className="px-3 py-1.5 rounded border border-[#E2E8F0] text-[12.5px]">Cancel</button>
          <button
            onClick={() => {
              if (deleteTarget) deleteAdultPatient(deleteTarget.id);
              setDeleteTarget(null);
            }}
            className="px-3 py-1.5 rounded bg-[#B91C1C] text-white text-[12.5px] font-semibold"
          >
            Delete Record
          </button>
        </div>
      </Modal>
    </div>
  );
};
