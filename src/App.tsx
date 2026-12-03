/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CRMProvider } from './context/CRMContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { LeadsView } from './components/LeadsView';
import { CompanyFinderView } from './components/CompanyFinderView';
import { CalendarView } from './components/CalendarView';
import { NotificationsView } from './components/NotificationsView';
import { WorkflowsView } from './components/WorkflowsView';
import { AnalyticsView } from './components/AnalyticsView';
import { IntegrationsView } from './components/IntegrationsView';
import { RbacSecurityView } from './components/RbacSecurityView';
import { CloudwaysStackView } from './components/CloudwaysStackView';
import { SettingsView } from './components/SettingsView';

import { useCRM } from './context/CRMContext';
import { Megaphone, X, Plus, Sparkles, Zap } from 'lucide-react';
import { QuickActionModal } from './components/QuickActionModal';

function MainWorkspace() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const { systemContent, themeMode, setThemeMode } = useCRM();
  const [dismissBanner, setDismissBanner] = useState(false);

  // Quick Action Modal State
  const [showQuickActionModal, setShowQuickActionModal] = useState(false);
  const [quickActionDefaultTab, setQuickActionDefaultTab] = useState<'lead' | 'note' | 'task'>('lead');

  return (
    <div
      className={`min-h-screen flex font-sans antialiased selection:bg-indigo-600 selection:text-white transition-colors duration-200 relative ${
        themeMode === 'dark'
          ? 'dark bg-[#0A0B0D] text-[#E0E0E6]'
          : 'light bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Left Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          darkMode={themeMode === 'dark'}
          setDarkMode={(val) => setThemeMode(val ? 'dark' : 'light')}
        />

        {/* Global Admin System Notice Banner */}
        {systemContent.enableBanner && systemContent.systemNotice && !dismissBanner && (
          <div className="bg-indigo-50 dark:bg-indigo-950/80 border-b border-indigo-200 dark:border-indigo-800/60 px-4 py-2 flex items-center justify-between text-xs text-indigo-900 dark:text-indigo-200 animate-fadeIn">
            <div className="flex items-center gap-2 max-w-4xl truncate">
              <Megaphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">System Notice:</span>
              <span className="truncate">{systemContent.systemNotice}</span>
            </div>
            <button
              onClick={() => setDismissBanner(true)}
              className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-200 p-0.5 rounded transition-colors"
              title="Dismiss Notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Workspace Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {activeTab === 'dashboard' && (
              <DashboardView
                setActiveTab={setActiveTab}
                onSelectLead={(leadId) => {
                  setSelectedLeadId(leadId);
                  setActiveTab('leads');
                }}
              />
            )}

            {activeTab === 'leads' && (
              <LeadsView selectedLeadId={selectedLeadId} />
            )}

            {activeTab === 'prospects' && (
              <CompanyFinderView />
            )}

            {activeTab === 'calendar' && (
              <CalendarView />
            )}

            {activeTab === 'notifications' && (
              <NotificationsView setActiveTab={setActiveTab} />
            )}

            {activeTab === 'workflows' && (
              <WorkflowsView />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView />
            )}

            {activeTab === 'integrations' && (
              <IntegrationsView />
            )}

            {activeTab === 'security' && (
              <RbacSecurityView />
            )}

            {activeTab === 'hosting' && (
              <CloudwaysStackView />
            )}

            {activeTab === 'settings' && (
              <SettingsView />
            )}
          </div>

          {/* Dynamic Admin Footer */}
          {systemContent.footerText && (
            <footer className="mt-8 pt-4 border-t border-slate-200 dark:border-slate-800/60 text-center text-[11px] text-slate-500 dark:text-slate-400">
              {systemContent.footerText}
            </footer>
          )}
        </main>
      </div>

      {/* Global Floating Quick Action Button */}
      <button
        onClick={() => {
          setQuickActionDefaultTab('lead');
          setShowQuickActionModal(true);
        }}
        className="fixed bottom-6 right-6 z-40 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl shadow-xl shadow-indigo-600/40 border border-indigo-400/30 flex items-center gap-2 font-bold text-xs tracking-wide transition-all duration-200 hover:scale-105 group"
        title="Quick Action: Create Lead, Note, or Task from anywhere"
      >
        <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center group-hover:rotate-90 transition-transform duration-300">
          <Plus className="w-4 h-4 text-white" />
        </div>
        <span>Quick Action</span>
      </button>

      {/* Quick Action Modal Component */}
      <QuickActionModal
        isOpen={showQuickActionModal}
        onClose={() => setShowQuickActionModal(false)}
        defaultTab={quickActionDefaultTab}
      />
    </div>
  );
}

export default function App() {
  return (
    <CRMProvider>
      <MainWorkspace />
    </CRMProvider>
  );
}
