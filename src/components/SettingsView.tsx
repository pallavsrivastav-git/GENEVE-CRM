import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  Palette,
  Sun,
  Moon,
  Check,
  Sparkles,
  Sliders,
  CheckCircle2,
  Copy,
  Layers,
  ShieldCheck,
  Bell,
  Zap,
  Globe,
  RotateCcw,
  Eye,
  Settings,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { themeMode, setThemeMode, accentColor, setAccentColor, systemContent, addAuditLog } = useCRM();

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedVar, setCopiedVar] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleSelectTheme = (mode: 'dark' | 'light') => {
    setThemeMode(mode);
    addAuditLog('CHANGE_THEME', 'Settings', 'success', `Switched theme mode to ${mode === 'dark' ? 'Sophisticated Dark' : 'Clean Light'}.`);
    showToast(`Switched workspace theme to ${mode === 'dark' ? 'Sophisticated Dark' : 'Clean Light'}!`);
  };

  const cssVariables = themeMode === 'dark' ? [
    { name: '--bg-canvas', value: '#0A0B0D', label: 'Canvas Background' },
    { name: '--bg-panel', value: '#14161C', label: 'Panel Surface' },
    { name: '--bg-header', value: '#0D0F13', label: 'Top Header' },
    { name: '--bg-input', value: '#1A1D24', label: 'Form Input Background' },
    { name: '--border-main', value: '#2A2D35', label: 'Main Border Color' },
    { name: '--text-main', value: '#E0E0E6', label: 'Primary Text Color' },
    { name: '--text-muted', value: '#8E9299', label: 'Secondary Muted Text' },
    { name: '--shadow-card', value: 'rgba(0, 0, 0, 0.5)', label: 'Card Drop Shadow' },
  ] : [
    { name: '--bg-canvas', value: '#F8FAFC', label: 'Canvas Background' },
    { name: '--bg-panel', value: '#FFFFFF', label: 'Panel Surface' },
    { name: '--bg-header', value: '#FFFFFF', label: 'Top Header' },
    { name: '--bg-input', value: '#F1F5F9', label: 'Form Input Background' },
    { name: '--border-main', value: '#E2E8F0', label: 'Main Border Color' },
    { name: '--text-main', value: '#0F172A', label: 'Primary Text Color' },
    { name: '--text-muted', value: '#475569', label: 'Secondary Muted Text' },
    { name: '--shadow-card', value: 'rgba(148, 163, 184, 0.15)', label: 'Card Drop Shadow' },
  ];

  const accentPalettes = [
    { id: 'indigo', name: 'Indigo Accent', hex: '#6366F1', class: 'bg-indigo-600' },
    { id: 'emerald', name: 'Emerald Green', hex: '#10B981', class: 'bg-emerald-600' },
    { id: 'violet', name: 'Royal Violet', hex: '#8B5CF6', class: 'bg-violet-600' },
    { id: 'blue', name: 'Electric Blue', hex: '#3B82F6', class: 'bg-blue-600' },
    { id: 'rose', name: 'Rose Red', hex: '#F43F5E', class: 'bg-rose-600' },
  ];

  const handleCopyVar = (name: string, value: string) => {
    navigator.clipboard.writeText(`${name}: ${value};`);
    setCopiedVar(name);
    setTimeout(() => setCopiedVar(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-indigo-600 text-white px-5 py-3 rounded-2xl shadow-2xl border border-indigo-400/40 flex items-center gap-2 text-xs font-bold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] p-5 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 rounded-xl">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-[#E0E0E6]">System Settings & Theme Customization</h1>
            <p className="text-xs text-slate-500 dark:text-[#8E9299]">
              Switch visual themes, view active CSS variable tokens, and customize workspace preferences.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-[#8E9299]">Active Theme:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
            themeMode === 'light'
              ? 'bg-amber-500/15 text-amber-700 border-amber-500/30'
              : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
          }`}>
            {themeMode === 'light' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{themeMode === 'light' ? 'Clean Light' : 'Sophisticated Dark'}</span>
          </span>
        </div>
      </div>

      {/* Section 1: Theme Mode Customization Cards */}
      <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#2A2D35] pb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Appearance & Color Atmosphere</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-0.5">
              Select your preferred visual atmosphere. All surface colors and typography update instantly via CSS variables.
            </p>
          </div>

          {/* Quick Toggle Switch */}
          <div className="flex items-center bg-slate-100 dark:bg-[#1A1D24] p-1 rounded-xl border border-slate-200 dark:border-[#2A2D35] self-start sm:self-auto">
            <button
              onClick={() => handleSelectTheme('dark')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                themeMode === 'dark'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Sophisticated Dark</span>
            </button>
            <button
              onClick={() => handleSelectTheme('light')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                themeMode === 'light'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Clean Light</span>
            </button>
          </div>
        </div>

        {/* Theme Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: Sophisticated Dark */}
          <div
            onClick={() => handleSelectTheme('dark')}
            className={`p-5 rounded-2xl border cursor-pointer transition-all duration-200 relative overflow-hidden group ${
              themeMode === 'dark'
                ? 'bg-[#1A1D24] border-indigo-500 shadow-xl shadow-indigo-500/10 ring-2 ring-indigo-500/30'
                : 'bg-slate-50 dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35] hover:border-indigo-500/50'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-indigo-400">
                  <Moon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-sm font-bold flex items-center gap-2 ${themeMode === 'dark' ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                    Sophisticated Dark
                    {themeMode === 'dark' && (
                      <span className="px-2 py-0.5 text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold rounded-full">
                        Active
                      </span>
                    )}
                  </h3>
                  <p className={`text-[11px] ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    Deep luxury charcoal canvas with vibrant accents
                  </p>
                </div>
              </div>

              {themeMode === 'dark' && (
                <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" />
                </div>
              )}
            </div>

            {/* Dark UI Preview Box */}
            <div className="p-3 bg-[#0A0B0D] border border-[#2A2D35] rounded-xl text-xs space-y-2 mt-4">
              <div className="flex items-center justify-between text-[#8E9299] text-[10px]">
                <span className="font-mono">#0A0B0D Canvas</span>
                <span className="font-mono">#14161C Panel</span>
              </div>
              <div className="p-2 bg-[#14161C] border border-[#2A2D35] rounded-lg flex items-center justify-between">
                <span className="text-[#E0E0E6] text-[11px] font-semibold">Enterprise Opportunity</span>
                <span className="px-2 py-0.5 bg-indigo-600 text-white text-[9px] font-bold rounded">Active</span>
              </div>
            </div>
          </div>

          {/* Card 2: Clean Light */}
          <div
            onClick={() => handleSelectTheme('light')}
            className={`p-5 rounded-2xl border cursor-pointer transition-all duration-200 relative overflow-hidden group ${
              themeMode === 'light'
                ? 'bg-slate-50 border-indigo-500 shadow-xl shadow-indigo-500/10 ring-2 ring-indigo-500/30'
                : 'bg-slate-50 dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35] hover:border-indigo-500/50'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-600">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                    Clean Light
                    {themeMode === 'light' && (
                      <span className="px-2 py-0.5 text-[10px] bg-amber-500/20 text-amber-700 border border-amber-500/30 font-bold rounded-full">
                        Active
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Crisp slate background with immaculate white surfaces
                  </p>
                </div>
              </div>

              {themeMode === 'light' && (
                <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" />
                </div>
              )}
            </div>

            {/* Light UI Preview Box */}
            <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs space-y-2 mt-4">
              <div className="flex items-center justify-between text-slate-500 text-[10px]">
                <span className="font-mono">#F8FAFC Canvas</span>
                <span className="font-mono">#FFFFFF Panel</span>
              </div>
              <div className="p-2 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg flex items-center justify-between shadow-sm">
                <span className="text-slate-900 text-[11px] font-semibold">Enterprise Opportunity</span>
                <span className="px-2 py-0.5 bg-indigo-600 text-white text-[9px] font-bold rounded">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: CSS Variables Inspector */}
      <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-[#2A2D35] pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Active CSS Variables & Token Inspector</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-0.5">
              Live variable values currently controlling document root style parameters.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-[#8E9299]">
            Target: <code className="text-indigo-600 dark:text-indigo-400 font-bold">:root[data-theme="{themeMode}"]</code>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {cssVariables.map(v => (
            <div
              key={v.name}
              className="p-3 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-xs space-y-1.5 flex flex-col justify-between"
            >
              <div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-[#8E9299]">{v.label}</div>
                <div className="font-mono font-bold text-slate-900 dark:text-[#E0E0E6] text-xs flex items-center justify-between mt-1">
                  <span>{v.name}</span>
                  <button
                    onClick={() => handleCopyVar(v.name, v.value)}
                    className="p-1 hover:bg-slate-200 dark:hover:bg-[#2A2D35] rounded text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]"
                    title="Copy CSS Rule"
                  >
                    {copiedVar === v.name ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-[#2A2D35]">
                <div
                  className="w-5 h-5 rounded border border-slate-300 dark:border-[#2A2D35] shadow-inner shrink-0"
                  style={{ backgroundColor: v.value.includes('rgba') ? 'transparent' : v.value }}
                />
                <span className="font-mono text-[11px] text-slate-500 dark:text-[#8E9299] truncate">{v.value}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Accent Primary Palette Selector */}
      <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 space-y-4 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Brand Primary Accent Palette</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-0.5">
            Select the key focus color for interactive action buttons, highlights, and badge accents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {accentPalettes.map(p => (
            <button
              key={p.id}
              onClick={() => {
                setAccentColor(p.id);
                addAuditLog('CHANGE_ACCENT_COLOR', 'Settings', 'success', `Updated primary accent palette to ${p.name}.`);
                showToast(`Accent primary color set to ${p.name}!`);
              }}
              className={`px-4 py-2.5 rounded-xl border flex items-center gap-2.5 text-xs font-bold transition-all ${
                accentColor === p.id
                  ? 'bg-slate-100 dark:bg-[#1A1D24] border-indigo-500 text-slate-900 dark:text-white shadow-md ring-2 ring-indigo-500/30'
                  : 'bg-white dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35] text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
              }`}
            >
              <div className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: p.hex }} />
              <span>{p.name}</span>
              {accentColor === p.id && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 ml-1" />}
            </button>
          ))}
        </div>
      </div>

      {/* Section 4: General Preferences */}
      <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 space-y-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>System Preferences & Workspace Defaults</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-[#E0E0E6]">Desktop Toast Alerts</span>
              <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] rounded">Enabled</span>
            </div>
            <p className="text-slate-600 dark:text-[#8E9299] text-[11px]">
              Display instant confirmation toasts when quick actions, notes, or tasks are assigned.
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-[#E0E0E6]">Lead AI Scoring Engine</span>
              <span className="px-2 py-0.5 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] rounded">Real-time</span>
            </div>
            <p className="text-slate-600 dark:text-[#8E9299] text-[11px]">
              Automatically recalculate lead propensity scores upon deal stage or task updates.
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-[#E0E0E6]">Self-Hosted Edge Cache</span>
              <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] rounded">Accelerated</span>
            </div>
            <p className="text-slate-600 dark:text-[#8E9299] text-[11px]">
              SQLite WAL mode & edge caching hit ratio maintained at optimal levels for rapid dashboard rendering.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
