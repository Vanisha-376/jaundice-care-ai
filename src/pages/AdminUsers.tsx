import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types/clinical';
import { PageHeader, Panel } from '../components/ui/Primitives';

export const AdminUsers: React.FC = () => {
  const { users, hospitals, auditLogs, updateUserRole, toggleUserActive, addHospital } = useApp();
  const [hospForm, setHospForm] = useState({ name: '', code: '', city: '', state: '', contactPhone: '' });

  const handleAddHospital = (e: React.FormEvent) => {
    e.preventDefault();
    addHospital(hospForm);
    setHospForm({ name: '', code: '', city: '', state: '', contactPhone: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Administrator — Users, Hospitals &amp; Audit Logs" subtitle="Manage clinical staff roles, hospital sites, and record modification trails." />

      <Panel title="User &amp; Role Management">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead className="bg-[#F6F8FA] text-[#475569] text-[10.5px] uppercase border-b border-[#E2E8F0]">
              <tr><th className="px-3 py-2">Name</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2 font-medium text-[#0F2942]">{u.fullName}</td>
                  <td className="px-3 py-2 font-mono text-[11.5px]">{u.email}</td>
                  <td className="px-3 py-2">
                    <select value={u.role} onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)} className="px-2 py-1 border border-[#E2E8F0] rounded bg-white text-[11.5px]">
                      <option value="admin">admin</option>
                      <option value="doctor">doctor</option>
                      <option value="nurse">nurse</option>
                      <option value="research_analyst">research_analyst</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">{u.isActive ? <span className="text-[#15803D] font-medium">Active</span> : <span className="text-[#B91C1C]">Inactive</span>}</td>
                  <td className="px-3 py-2 text-right">
                    <button onClick={() => toggleUserActive(u.id)} className="text-[11.5px] font-semibold text-[#0D7377] hover:underline">
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title={`Hospitals (${hospitals.length})`}>
          <div className="space-y-2 text-[12px] mb-3">
            {hospitals.map((h) => (
              <div key={h.id} className="p-2 border border-[#E2E8F0] rounded flex justify-between">
                <span><strong>{h.name}</strong> ({h.code})</span>
                <span className="text-[#64748B]">{h.city}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddHospital} className="grid grid-cols-2 gap-2 text-[12px] pt-2 border-t border-[#E2E8F0]">
            <input required placeholder="Hospital name" value={hospForm.name} onChange={(e) => setHospForm({ ...hospForm, name: e.target.value })} className="px-2 py-1.5 border border-[#E2E8F0] rounded col-span-2" />
            <input required placeholder="Code (e.g. GGH-MDU)" value={hospForm.code} onChange={(e) => setHospForm({ ...hospForm, code: e.target.value })} className="px-2 py-1.5 border border-[#E2E8F0] rounded" />
            <input required placeholder="City" value={hospForm.city} onChange={(e) => setHospForm({ ...hospForm, city: e.target.value })} className="px-2 py-1.5 border border-[#E2E8F0] rounded" />
            <button type="submit" className="col-span-2 py-1.5 bg-[#0F2942] text-white rounded font-semibold">Add Hospital Site</button>
          </form>
        </Panel>

        <Panel title={`System Audit Logs (${auditLogs.length})`}>
          <div className="max-h-[260px] overflow-y-auto divide-y divide-[#E2E8F0] text-[11.5px]">
            {auditLogs.map((a) => (
              <div key={a.id} className="py-2">
                <div className="flex justify-between">
                  <span className="font-mono font-semibold text-[#0F2942]">{a.action} · {a.tableName}</span>
                  <span className="text-[#94A3B8]">{new Date(a.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-[#475569]">{a.summary} — <em>{a.userName}</em></p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};
