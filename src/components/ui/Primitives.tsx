import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { PatientStatus, RiskCategory } from '../../types/clinical';

export const Panel: React.FC<{
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, action, children, className = '' }) => (
  <section className={`bg-white border border-[#E2E8F0] rounded-lg ${className}`}>
    {(title || action) && (
      <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E2E8F0]">
        <div className="min-w-0">
          {title && <h2 className="text-[13.5px] font-semibold text-[#0F2942] truncate">{title}</h2>}
          {subtitle && <p className="text-[11.5px] text-[#475569] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
    )}
    <div className="p-4">{children}</div>
  </section>
);

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'teal' | 'ok' | 'warn' | 'crit';
}> = ({ label, value, hint, tone = 'default' }) => {
  const accent = {
    default: 'border-l-[#0F2942]',
    teal: 'border-l-[#0D7377]',
    ok: 'border-l-[#15803D]',
    warn: 'border-l-[#B45309]',
    crit: 'border-l-[#B91C1C]',
  }[tone];
  return (
    <div className={`bg-white border border-[#E2E8F0] border-l-[3px] ${accent} rounded-md px-3.5 py-2.5`}>
      <p className="text-[11px] font-medium uppercase tracking-wide text-[#475569]">{label}</p>
      <p className="text-[22px] font-semibold text-[#0F2942] tabular-nums leading-tight mt-0.5">{value}</p>
      {hint && <p className="text-[11px] text-[#64748B] mt-0.5 truncate">{hint}</p>}
    </div>
  );
};

export const RiskBadge: React.FC<{ risk?: RiskCategory }> = ({ risk }) => {
  if (!risk) return <span className="text-[11px] text-[#64748B]">Unassessed</span>;
  const styles: Record<RiskCategory, string> = {
    low: 'bg-emerald-50 text-[#15803D] border-emerald-200',
    moderate: 'bg-amber-50 text-[#B45309] border-amber-200',
    high: 'bg-orange-50 text-[#C2410C] border-orange-200',
    critical: 'bg-red-50 text-[#B91C1C] border-red-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border uppercase tracking-wide ${styles[risk]}`}>
      {risk}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: PatientStatus }> = ({ status }) => {
  const styles: Record<PatientStatus, string> = {
    active: 'bg-sky-50 text-[#0F2942] border-sky-200',
    monitored: 'bg-teal-50 text-[#0D7377] border-teal-200',
    discharged: 'bg-slate-100 text-[#475569] border-slate-200',
    recovered: 'bg-emerald-50 text-[#15803D] border-emerald-200',
    deceased: 'bg-red-50 text-[#B91C1C] border-red-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border capitalize ${styles[status]}`}>
      {status}
    </span>
  );
};

export const ClinicalBanner: React.FC<{
  tone: 'info' | 'warn' | 'crit' | 'ok';
  title?: string;
  children: React.ReactNode;
}> = ({ tone, title, children }) => {
  const cfg = {
    info: { cls: 'bg-[#F0F7F8] border-[#BCE0E2] text-[#0F2942]', Icon: Info },
    warn: { cls: 'bg-amber-50 border-amber-200 text-[#92400E]', Icon: AlertTriangle },
    crit: { cls: 'bg-red-50 border-red-200 text-[#991B1B]', Icon: AlertTriangle },
    ok: { cls: 'bg-emerald-50 border-emerald-200 text-[#166534]', Icon: CheckCircle2 },
  }[tone];
  const Icon = cfg.Icon;
  return (
    <div className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-md border text-[12.5px] ${cfg.cls}`}>
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <div>
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  badge?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, badge, actions }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
    <div>
      <div className="flex items-center gap-2">
        <h1 className="text-[19px] font-semibold text-[#0F2942] tracking-tight">{title}</h1>
        {badge && (
          <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold uppercase tracking-wide bg-slate-100 text-[#475569] border border-[#E2E8F0]">
            {badge}
          </span>
        )}
      </div>
      {subtitle && <p className="text-[12.5px] text-[#475569] mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, title, onClose, children, maxWidth = 'max-w-2xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className={`bg-white border border-[#E2E8F0] rounded-lg w-full ${maxWidth} max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E2E8F0]">
          <h3 className="text-[14px] font-semibold text-[#0F2942]">{title}</h3>
          <button onClick={onClose} className="p-1 text-[#475569] hover:text-[#0F2942]" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{ title: string; description: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="text-center py-10 px-4">
    <p className="text-[13.5px] font-semibold text-[#0F2942]">{title}</p>
    <p className="text-[12px] text-[#475569] mt-1 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-3">{action}</div>}
  </div>
);
