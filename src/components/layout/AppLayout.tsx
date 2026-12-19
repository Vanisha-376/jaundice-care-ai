import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  Baby,
  BarChart3,
  Bell,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  FileScan,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  GitCompare,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { LangCode, UserRole } from '../../types/clinical';

interface NavItem {
  to: string;
  labelKey: string;
  icon: React.FC<{ className?: string }>;
  roles?: UserRole[];
}

interface NavGroup {
  groupKey: string;
  items: NavItem[];
}

const CLINICAL: UserRole[] = ['admin', 'doctor', 'nurse'];

const NAV_GROUPS: NavGroup[] = [
  {
    groupKey: 'grpOverview',
    items: [{ to: '/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard }],
  },
  {
    groupKey: 'grpAdult',
    items: [
      { to: '/adult/patients', labelKey: 'navAdultPatients', icon: Users, roles: CLINICAL },
      { to: '/adult/assessment', labelKey: 'navAdultAssessment', icon: FlaskConical, roles: CLINICAL },
      { to: '/adult/prediction', labelKey: 'navAdultPrediction', icon: Sparkles, roles: ['admin', 'doctor'] },
      { to: '/adult/progress', labelKey: 'navAdultProgress', icon: TrendingUp, roles: CLINICAL },
      { to: '/adult/mortality', labelKey: 'navAdultMortality', icon: BarChart3 },
    ],
  },
  {
    groupKey: 'grpNeonatal',
    items: [
      { to: '/neonatal/patients', labelKey: 'navNeoPatients', icon: Baby, roles: CLINICAL },
      { to: '/neonatal/assessment', labelKey: 'navNeoAssessment', icon: HeartPulse, roles: CLINICAL },
      { to: '/neonatal/prediction', labelKey: 'navNeoPrediction', icon: Sparkles, roles: ['admin', 'doctor'] },
      { to: '/neonatal/mortality', labelKey: 'navNeoMortality', icon: BarChart3 },
    ],
  },
  {
    groupKey: 'grpIntelligence',
    items: [
      { to: '/intelligence/explainability', labelKey: 'navExplainability', icon: Activity },
      { to: '/intelligence/scanner', labelKey: 'navScanner', icon: FileScan, roles: CLINICAL },
      { to: '/intelligence/missing-tests', labelKey: 'navMissingTests', icon: ShieldAlert, roles: CLINICAL },
      { to: '/intelligence/comparison', labelKey: 'navComparison', icon: GitCompare, roles: CLINICAL },
      { to: '/intelligence/timeline', labelKey: 'navTimeline', icon: Clock, roles: CLINICAL },
      { to: '/intelligence/priority-board', labelKey: 'navPriorityBoard', icon: AlertOctagon, roles: CLINICAL },
    ],
  },
  {
    groupKey: 'grpCare',
    items: [
      { to: '/care/passport', labelKey: 'navPassport', icon: FileText, roles: CLINICAL },
      { to: '/care/treatments', labelKey: 'navTreatments', icon: ClipboardList, roles: CLINICAL },
      { to: '/care/follow-ups', labelKey: 'navFollowUps', icon: CalendarClock, roles: CLINICAL },
    ],
  },
  {
    groupKey: 'grpResearch',
    items: [
      { to: '/research/mortality', labelKey: 'navMortalityIntel', icon: BarChart3 },
      { to: '/research/analytics', labelKey: 'navResearchAnalytics', icon: FileSpreadsheet },
    ],
  },
  {
    groupKey: 'grpSystem',
    items: [
      { to: '/reports', labelKey: 'navReports', icon: FileText, roles: CLINICAL },
      { to: '/notifications', labelKey: 'navNotifications', icon: Bell },
      { to: '/admin/users', labelKey: 'navAdminUsers', icon: UserCheck, roles: ['admin'] },
      { to: '/settings', labelKey: 'navSettings', icon: Settings },
    ],
  },
];

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout, notifications, globalSearch, setGlobalSearch, alerts } = useApp();
  const { lang, setLang, t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const openUrgent = alerts.filter((a) => a.status === 'open' && a.priority === 'urgent').length;
  const role = currentUser?.role ?? 'doctor';

  const renderSidebar = () => (
    <div className="flex flex-col h-full bg-[#0F2942] text-slate-200 w-[248px] shrink-0">
      <div className="h-12 px-4 flex items-center justify-between border-b border-white/10">
        <Link to="/dashboard" className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded bg-[#0D7377] flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-white tracking-tight truncate">{t('appName')}</p>
          </div>
        </Link>
        <button className="lg:hidden text-slate-300" onClick={() => setMobileOpen(false)}>
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2">
        {NAV_GROUPS.map((group) => {
          const visible = group.items.filter((i) => !i.roles || i.roles.includes(role));
          if (visible.length === 0) return null;
          const isCollapsed = collapsed[group.groupKey];
          return (
            <div key={group.groupKey}>
              <button
                type="button"
                onClick={() => setCollapsed((p) => ({ ...p, [group.groupKey]: !p[group.groupKey] }))}
                className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 hover:text-white"
              >
                <span className="truncate">{t(group.groupKey)}</span>
                {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
              {!isCollapsed && (
                <div className="mt-0.5 space-y-0.5">
                  {visible.map((item) => {
                    const active = location.pathname === item.to;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-[12.5px] transition-colors ${
                          active
                            ? 'bg-[#0D7377] text-white font-medium'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{t(item.labelKey)}</span>
                        </span>
                        {item.to === '/intelligence/priority-board' && openUrgent > 0 && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#B91C1C] text-white tabular-nums">
                            {openUrgent}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 text-[11px] text-slate-300">
        <p className="font-medium text-white truncate">{currentUser?.fullName}</p>
        <p className="capitalize text-slate-400">{role.replace('_', ' ')}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FA]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block no-print sticky top-0 h-screen">{renderSidebar()}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          {renderSidebar()}
          <div className="flex-1 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-12 bg-white border-b border-[#E2E8F0] px-3 lg:px-5 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-md">
            <button
              className="lg:hidden p-1 text-[#0F2942]"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && globalSearch.trim() && role !== 'research_analyst') {
                    navigate('/adult/patients');
                  }
                }}
                placeholder={t('searchPlaceholder')}
                className="w-full pl-8 pr-3 py-1 bg-[#F6F8FA] border border-[#E2E8F0] rounded text-[12px] focus:outline-none focus:border-[#0D7377]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-semibold bg-amber-50 text-[#B45309] border border-amber-200">
              {t('demoBadge')}
            </span>

            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as LangCode)}
              className="px-2 py-1 border border-[#E2E8F0] rounded text-[11.5px] bg-white text-[#0F2942] focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="ta">தமிழ்</option>
              <option value="hi">हिन्दी</option>
            </select>

            <Link
              to="/notifications"
              className="relative p-1.5 rounded hover:bg-[#F6F8FA] text-[#475569]"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#B91C1C] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>

            <button
              onClick={logout}
              className="flex items-center gap-1 px-2.5 py-1 border border-[#E2E8F0] rounded text-[11.5px] font-medium text-[#0F2942] hover:bg-[#F6F8FA]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>

        <footer className="no-print border-t border-[#E2E8F0] bg-white px-4 py-2 text-[11px] text-[#64748B] flex flex-wrap items-center justify-between gap-2">
          <span>{t('disclaimer')}</span>
          <span className="font-mono text-[10.5px]">JAUNDICE CARE AI v1.0</span>
        </footer>
      </div>
    </div>
  );
};
