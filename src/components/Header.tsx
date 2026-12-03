import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  Bell,
  Search,
  Shield,
  Server,
  User,
  Check,
  Zap,
  ChevronDown,
  Layers,
  AlertTriangle,
  Lock,
  Sun,
  Moon,
  Settings,
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
}) => {
  const {
    currentUser,
    currentRole,
    allUsers,
    switchUser,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    cloudwaysStack,
    componentsConfig,
    themeMode,
    setThemeMode,
  } = useCRM();

  const isHostingBadgeEnabled = componentsConfig.find(c => c.id === 'comp_hosting_badge')?.enabled !== false;

  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const recentNotifications = notifications.slice(0, 5);

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-[#2A2D35] bg-white/95 dark:bg-[#0D0F13]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between transition-colors">
      {/* Left Search Bar */}
      <div className="flex items-center gap-3 w-72 sm:w-96">
        <div className="relative w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-[#8E9299]" />
          <input
            type="text"
            placeholder="Search leads, deals, tasks, or @mentions..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs sm:text-sm bg-slate-100 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] rounded-lg border border-slate-200 dark:border-[#2A2D35] focus:border-indigo-500 focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Cloudways Stack Status Badge */}
        {isHostingBadgeEnabled && (
          <button
            onClick={() => setActiveTab('hosting')}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A2D35] bg-slate-50 dark:bg-[#14161C] hover:bg-slate-100 dark:hover:bg-[#1A1D24] transition-all text-xs text-slate-800 dark:text-[#E0E0E6]"
            title="Self-Hosted Stack Status"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Server className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span className="font-medium hidden lg:inline text-slate-800 dark:text-[#E0E0E6]">Self-Hosted Stack</span>
            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 rounded border border-emerald-500/30">
              Varnish {Math.round(cloudwaysStack.varnishHitRatio)}%
            </span>
          </button>
        )}

        {/* Theme Quick Switcher Toggle Button */}
        <button
          onClick={() => {
            const nextMode = themeMode === 'light' ? 'dark' : 'light';
            setThemeMode(nextMode);
            setDarkMode(nextMode === 'dark');
          }}
          className="p-2 rounded-lg text-slate-500 dark:text-[#8E9299] hover:bg-slate-100 dark:hover:bg-[#1A1D24] hover:text-slate-900 dark:hover:text-[#E0E0E6] transition-colors relative group"
          title={`Switch Theme: Current ${themeMode === 'light' ? 'Clean Light' : 'Sophisticated Dark'}`}
        >
          {themeMode === 'light' ? (
            <Sun className="w-5 h-5 text-amber-500 hover:rotate-45 transition-transform" />
          ) : (
            <Moon className="w-5 h-5 text-indigo-400 hover:-rotate-12 transition-transform" />
          )}
        </button>

        {/* Settings Navigation Shortcut */}
        <button
          onClick={() => setActiveTab('settings')}
          className={`p-2 rounded-lg transition-colors ${
            activeTab === 'settings'
              ? 'bg-indigo-600/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30'
              : 'text-slate-500 dark:text-[#8E9299] hover:bg-slate-100 dark:hover:bg-[#1A1D24] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
          }`}
          title="Theme Customization & System Settings"
        >
          <Settings className="w-5 h-5" />
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="relative p-2 rounded-lg text-slate-500 dark:text-[#8E9299] hover:bg-slate-100 dark:hover:bg-[#1A1D24] hover:text-slate-900 dark:hover:text-[#E0E0E6] transition-colors"
            title="Notifications Hub"
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute top-1 right-1 h-4 w-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl shadow-2xl z-50 overflow-hidden">
              <div className="p-3 border-b border-slate-200 dark:border-[#2A2D35] flex items-center justify-between bg-slate-50 dark:bg-[#0D0F13]">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-semibold text-slate-900 dark:text-[#E0E0E6]">
                    Notifications & Mentions
                  </span>
                  {unreadNotificationsCount > 0 && (
                    <span className="px-2 py-0.5 text-[10px] bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold rounded-full">
                      {unreadNotificationsCount} unread
                    </span>
                  )}
                </div>
                {unreadNotificationsCount > 0 && (
                  <button
                    onClick={() => markAllNotificationsRead()}
                    className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#2A2D35]">
                {recentNotifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-[#8E9299]">
                    No notifications
                  </div>
                ) : (
                  recentNotifications.map(n => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.linkType === 'lead') setActiveTab('leads');
                        if (n.linkType === 'workflow') setActiveTab('workflows');
                        if (n.linkType === 'security') setActiveTab('security');
                        setShowNotifDropdown(false);
                      }}
                      className={`p-3 text-xs cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-[#1A1D24] ${
                        !n.read ? 'bg-indigo-50/70 dark:bg-indigo-600/10' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-1.5">
                          {n.type === 'mention' && <span className="text-amber-500">@</span>}
                          {n.type === 'task' && <span className="text-emerald-500">✓</span>}
                          {n.type === 'lead_update' && <Zap className="w-3 h-3 text-blue-500 inline" />}
                          {n.type === 'security' && <Shield className="w-3 h-3 text-purple-500 inline" />}
                          {n.title}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-[#8E9299] whitespace-nowrap">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-[#8E9299] mt-1 line-clamp-2">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-slate-200 dark:border-[#2A2D35] text-center bg-slate-50 dark:bg-[#0D0F13]">
                <button
                  onClick={() => {
                    setActiveTab('notifications');
                    setShowNotifDropdown(false);
                  }}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  View All Notifications Center →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Role Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 dark:border-[#2A2D35] bg-slate-50 dark:bg-[#14161C] hover:bg-slate-100 dark:hover:bg-[#1A1D24] transition-all text-left"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-7 h-7 rounded-full object-cover ring-2 ring-indigo-500/30"
            />
            <div className="hidden sm:block">
              <div className="text-xs font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-1">
                {currentUser.name}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-[#8E9299]" />
              </div>
              <div className="text-[10px] text-slate-500 dark:text-[#8E9299] font-medium truncate max-w-[120px]">
                {currentRole.name}
              </div>
            </div>
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl shadow-2xl z-50 overflow-hidden">
              <div className="p-3 bg-slate-50 dark:bg-[#0D0F13] border-b border-slate-200 dark:border-[#2A2D35]">
                <div className="text-xs font-bold text-slate-900 dark:text-[#E0E0E6]">
                  Switch User & Role Simulator
                </div>
                <div className="text-[11px] text-slate-500 dark:text-[#8E9299] mt-0.5">
                  Test custom RBAC permissions in real-time
                </div>
              </div>

              <div className="p-2 space-y-1 max-h-72 overflow-y-auto">
                {allUsers.map(u => {
                  const isSelected = u.id === currentUser.id;
                  return (
                    <button
                      key={u.id}
                      onClick={() => {
                        switchUser(u.id);
                        setShowUserDropdown(false);
                      }}
                      className={`w-full text-left p-2 rounded-lg flex items-center gap-3 transition-colors ${
                        isSelected
                          ? 'bg-indigo-50 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200 dark:border-indigo-500/30'
                          : 'hover:bg-slate-100 dark:hover:bg-[#1A1D24] text-slate-800 dark:text-[#E0E0E6]'
                      }`}
                    >
                      <img
                        src={u.avatar}
                        alt={u.name}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium flex items-center justify-between">
                          <span className="truncate">{u.name}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-[#8E9299] truncate">
                          {u.email}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-2 bg-slate-50 dark:bg-[#0D0F13] border-t border-slate-200 dark:border-[#2A2D35]">
                <button
                  onClick={() => {
                    setActiveTab('security');
                    setShowUserDropdown(false);
                  }}
                  className="w-full text-center py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Manage System Roles & Security →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
