import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader, Panel } from '../components/ui/Primitives';

export const Notifications: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();
  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications Center"
        subtitle="Event-driven alerts generated from registrations, labs, OCR imports, predictions, and follow-ups."
        actions={
          <button
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E2E8F0] rounded bg-white text-[12px] font-semibold hover:bg-[#F6F8FA]"
          >
            <CheckCheck className="w-4 h-4 text-[#0D7377]" /> Mark All Read
          </button>
        }
      />
      <Panel>
        <div className="divide-y divide-[#E2E8F0]">
          {notifications.map((n) => (
            <div key={n.id} className={`py-3 flex flex-wrap justify-between gap-2 text-[12.5px] ${!n.isRead ? 'bg-[#F0F7F8]/60 -mx-4 px-4' : ''}`}>
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#0D7377]" />}
                  <p className="font-semibold text-[#0F2942]">{n.title}</p>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-100 text-[#475569]">{n.category}</span>
                </div>
                <p className="text-[#475569] mt-0.5">{n.message}</p>
                <p className="text-[11px] font-mono text-[#94A3B8] mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link to={n.linkPath} onClick={() => markNotificationRead(n.id)} className="text-[12px] font-semibold text-[#0D7377] hover:underline">
                  Open →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
};
