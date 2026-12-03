import React from 'react';
import { useCRM } from '../context/CRMContext';
import {
  LayoutDashboard,
  Users,
  Calendar as CalendarIcon,
  Bell,
  GitBranch,
  BarChart3,
  Plug,
  ShieldCheck,
  Server,
  Sparkles,
  Lock,
  Settings,
  Building2,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { unreadNotificationsCount, hasPermission, currentRole, systemContent, themeMode } = useCRM();

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard Overview',
      icon: LayoutDashboard,
      badge: null,
      permission: 'leads:read',
    },
    {
      id: 'leads',
      label: 'Leads & Pipeline',
      icon: Users,
      badge: null,
      permission: 'leads:read',
    },
    {
      id: 'prospects',
      label: 'Prospect Finder',
      icon: Building2,
      badge: 'Intel',
      permission: null, // accessible to all sales reps & managers
    },
    {
      id: 'calendar',
      label: 'Calendar & Tasks',
      icon: CalendarIcon,
      badge: null,
      permission: 'leads:read',
    },
    {
      id: 'notifications',
      label: 'Notification Hub',
      icon: Bell,
      badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : null,
      permission: null,
    },
    {
      id: 'workflows',
      label: 'Automated Nurturing',
      icon: GitBranch,
      badge: null,
      permission: 'workflows:execute',
    },
    {
      id: 'analytics',
      label: 'Sales Analytics',
      icon: BarChart3,
      badge: null,
      permission: 'reports:view_financials',
    },
    {
      id: 'integrations',
      label: 'Integrations Hub',
      icon: Plug,
      badge: null,
      permission: 'integrations:sync',
    },
    {
      id: 'security',
      label: 'RBAC & Security',
      icon: ShieldCheck,
      badge: null,
      permission: null, // accessible to view security status
    },
    {
      id: 'hosting',
      label: 'Self-Hosted Stack',
      icon: Server,
      badge: '$0 Free',
      permission: null,
    },
    {
      id: 'settings',
      label: 'Settings & Theme',
      icon: Settings,
      badge: themeMode === 'light' ? 'Light' : 'Dark',
      permission: null,
    },
  ];

  return (
    <aside className="w-64 border-r border-slate-200 dark:border-[#2A2D35] bg-white dark:bg-[#14161C] text-slate-900 dark:text-[#E0E0E6] flex flex-col justify-between shrink-0 transition-colors">
      {/* Top Branding Header */}
      <div>
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-[#2A2D35]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-900 dark:text-[#E0E0E6] tracking-wide truncate max-w-[130px]" title={systemContent.appName}>
                {systemContent.appName}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-[#8E9299] font-medium truncate max-w-[130px]" title={systemContent.appSubtitle}>
                {systemContent.appSubtitle}
              </div>
            </div>
          </div>
        </div>

        {/* Current Active User Role Badge */}
        <div className="px-4 py-3 mx-3 my-3 rounded-xl bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-[#8E9299] tracking-wider">
              Active Security Role
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-[#E0E0E6] truncate">
              {currentRole.name}
            </div>
          </div>
        </div>

        {/* Main Navigation Links */}
        <nav className="px-3 space-y-1 mt-2">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isAllowed = !item.permission || hasPermission(item.permission);

            return (
              <button
                key={item.id}
                onClick={() => isAllowed && setActiveTab(item.id)}
                disabled={!isAllowed}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs transition-all ${
                  isActive
                    ? 'bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border-l-2 border-indigo-600 font-semibold'
                    : isAllowed
                    ? 'text-slate-600 dark:text-[#8E9299] hover:bg-slate-100 dark:hover:bg-[#1A1D24] hover:text-slate-900 dark:hover:text-[#E0E0E6] font-medium'
                    : 'text-slate-400 dark:text-[#5C5F66] cursor-not-allowed opacity-60 font-medium'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-[#8E9299]'}`} />
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {!isAllowed && <Lock className="w-3 h-3 text-slate-400 dark:text-[#5C5F66]" />}
                  {item.badge !== null && (
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                        typeof item.badge === 'number'
                          ? 'bg-rose-500 text-white'
                          : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Self-Hosted Zero-Cost Stack Infrastructure Footer */}
      <div className="p-4 m-3 rounded-xl bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-[#2A2D35]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-[#8E9299] uppercase tracking-wider">
            Hosting Stack
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-mono font-semibold">
            $0 Self-Hosted
          </span>
        </div>
        <div className="text-xs font-semibold text-slate-900 dark:text-[#E0E0E6] mt-1">
          Node 22 + SQLite WAL
        </div>
        <div className="text-[11px] text-slate-500 dark:text-[#8E9299] mt-0.5 flex items-center justify-between">
          <span>Win11 / Linux Ready</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-mono">Zero SaaS Fee</span>
        </div>
      </div>
    </aside>
  );
};
