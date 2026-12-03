import React, { useState, useEffect } from 'react';
import { useCRM } from '../context/CRMContext';
import { Integration, SyncedEmail } from '../types/crm';
import {
  Plug,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Key,
  Globe,
  Sliders,
  X,
  Copy,
  Check,
  ShieldAlert,
  ArrowRightLeft,
  Zap,
  Mail,
  Inbox,
  Sparkles,
  Clock,
  ArrowUpRight,
  FileText,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  Search,
  Filter,
  CheckCircle,
  UserCheck,
  Send,
} from 'lucide-react';

export const IntegrationsView: React.FC = () => {
  const {
    integrations,
    updateIntegration,
    syncIntegration,
    hasPermission,
    syncedEmails,
    autoEmailSyncEnabled,
    toggleAutoEmailSync,
    triggerManualEmailSync,
    attachEmailToLeadNote,
    lastEmailSyncMessage,
  } = useCRM();

  const [activeIntegrationModal, setActiveIntegrationModal] = useState<Integration | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');

  // Email Sync state
  const [isSyncingEmail, setIsSyncingEmail] = useState(false);
  const [selectedEmailModal, setSelectedEmailModal] = useState<SyncedEmail | null>(null);
  const [emailSearchQuery, setEmailSearchQuery] = useState('');
  const [emailFilter, setEmailFilter] = useState<'all' | 'unlogged' | 'urgent' | 'positive'>('all');
  const [syncInterval, setSyncInterval] = useState<'30s' | '2m' | '5m' | '15m'>('2m');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Free IMAP/SMTP Config Modal State
  const [showImapModal, setShowImapModal] = useState(false);
  const [imapConfigured, setImapConfigured] = useState(false);
  const [configuredEmailAddr, setConfiguredEmailAddr] = useState('');
  const [configuredProviderLabel, setConfiguredProviderLabel] = useState('Not Configured');
  const [mailboxProvider, setMailboxProvider] = useState<'Gmail (App Password)' | 'Outlook / M365' | 'Custom IMAP / SMTP'>('Gmail (App Password)');
  const [mailboxEmail, setMailboxEmail] = useState('');
  const [mailboxPassword, setMailboxPassword] = useState('');
  const [imapHost, setImapHost] = useState('imap.gmail.com');
  const [imapPort, setImapPort] = useState(993);
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState(587);
  const [savingImap, setSavingImap] = useState(false);
  const [imapError, setImapError] = useState<string | null>(null);

  const loadEmailConfig = async () => {
    try {
      const res = await fetch('/api/email/config');
      if (!res.ok) return;
      const data = await res.json();
      setImapConfigured(Boolean(data.configured));
      setConfiguredEmailAddr(data.email || '');
      setConfiguredProviderLabel(data.provider || 'IMAP / SMTP');
      if (data.email) setMailboxEmail(data.email);
      if (data.imapHost) setImapHost(data.imapHost);
      if (data.imapPort) setImapPort(Number(data.imapPort));
      if (data.smtpHost) setSmtpHost(data.smtpHost);
      if (data.smtpPort) setSmtpPort(Number(data.smtpPort));
    } catch (err) {
      console.error('Failed to load email config:', err);
    }
  };

  useEffect(() => {
    loadEmailConfig();
  }, []);

  const applyMailboxPreset = (preset: 'Gmail (App Password)' | 'Outlook / M365' | 'Custom IMAP / SMTP') => {
    setMailboxProvider(preset);
    if (preset === 'Gmail (App Password)') {
      setImapHost('imap.gmail.com');
      setImapPort(993);
      setSmtpHost('smtp.gmail.com');
      setSmtpPort(587);
    } else if (preset === 'Outlook / M365') {
      setImapHost('outlook.office365.com');
      setImapPort(993);
      setSmtpHost('smtp.office365.com');
      setSmtpPort(587);
    }
  };

  const handleSaveImapConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingImap(true);
    setImapError(null);
    try {
      const res = await fetch('/api/email/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: mailboxProvider,
          email: mailboxEmail,
          password: mailboxPassword || undefined,
          imapHost,
          imapPort,
          imapSecure: imapPort === 993,
          smtpHost,
          smtpPort,
          smtpSecure: smtpPort === 465,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImapError(data?.error || 'Failed to save mailbox configuration');
        return;
      }
      setImapConfigured(Boolean(data?.config?.configured));
      setConfiguredEmailAddr(data?.config?.email || mailboxEmail);
      setConfiguredProviderLabel(data?.config?.provider || mailboxProvider);
      setMailboxPassword('');
      setShowImapModal(false);
      setSyncNotice(`Free IMAP/SMTP mailbox connected for ${mailboxEmail}. Click "Sync Email Now" to pull inbox threads.`);
      setTimeout(() => setSyncNotice(null), 5000);
    } catch (err: any) {
      setImapError(err?.message || 'Unable to save IMAP/SMTP settings');
    } finally {
      setSavingImap(false);
    }
  };

  const canConfigure = hasPermission('integrations:configure');
  const canSync = hasPermission('integrations:sync');

  const handleOpenConfig = (integ: Integration) => {
    setActiveIntegrationModal(integ);
    setApiKeyInput(integ.apiKey || '');
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIntegrationModal) return;

    updateIntegration(activeIntegrationModal.id, {
      apiKey: apiKeyInput,
      status: apiKeyInput.trim() ? 'connected' : 'disconnected',
    });

    setActiveIntegrationModal(null);
  };

  const copyWebhookUrl = (url?: string) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleManualEmailPull = async () => {
    setIsSyncingEmail(true);
    setSyncNotice('Connecting to IMAP mail server...');
    const count = await triggerManualEmailSync();
    setIsSyncingEmail(false);
    if (!imapConfigured) {
      setSyncNotice('No live IMAP credentials configured yet. Click "Configure Free IMAP / SMTP" to connect your mailbox at $0 cost.');
    } else if (count > 0) {
      setSyncNotice(`Successfully pulled ${count} new correspondence thread(s) via IMAP!`);
    } else {
      setSyncNotice(lastEmailSyncMessage || 'Inbox checked via IMAP — no new unseen threads.');
    }
    setTimeout(() => setSyncNotice(null), 5000);
  };

  // Filter synced emails
  const filteredEmails = syncedEmails.filter(email => {
    const matchesSearch =
      email.subject.toLowerCase().includes(emailSearchQuery.toLowerCase()) ||
      email.senderName.toLowerCase().includes(emailSearchQuery.toLowerCase()) ||
      email.senderEmail.toLowerCase().includes(emailSearchQuery.toLowerCase()) ||
      (email.leadName && email.leadName.toLowerCase().includes(emailSearchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (emailFilter === 'unlogged') return email.status !== 'auto_logged';
    if (emailFilter === 'urgent') return email.sentiment === 'urgent';
    if (emailFilter === 'positive') return email.sentiment === 'positive';

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Main Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Plug className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Third-Party CRM & Automated Email Sync Integrations Hub
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Seamlessly synchronize lead correspondence, deal pipelines, and nurture campaign events with external platforms.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold rounded-lg border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {integrations.filter(i => i.status === 'connected').length} Connected Integrations
          </span>
        </div>
      </div>

      {/* AUTOMATED EMAIL CORRESPONDENCE SYNC SERVICE PANEL */}
      <div className="bg-gradient-to-br from-indigo-900/90 via-slate-900 to-slate-950 border border-indigo-800/60 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Panel Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-indigo-800/50">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-600/30 border border-indigo-400/30 rounded-xl">
                <Mail className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white">
                    Automated Email Correspondence Sync Service
                  </h2>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    Live Inbox Worker
                  </span>
                </div>
                <p className="text-xs text-indigo-200/80 mt-0.5">
                  Continuously polls connected mailboxes (Gmail Workspace, Microsoft 365, IMAP) to pull incoming & outgoing prospect emails directly into CRM Lead Notes.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Auto-Sync Toggle */}
            <button
              onClick={toggleAutoEmailSync}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 ${
                autoEmailSyncEnabled
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50 hover:bg-emerald-500/30'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {autoEmailSyncEnabled ? (
                <>
                  <ToggleRight className="w-4 h-4 text-emerald-400" />
                  <span>Auto-Sync Background Daemon Active</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-slate-400" />
                  <span>Auto-Sync Paused</span>
                </>
              )}
            </button>

            {/* Frequency Selector */}
            <div className="flex items-center gap-1.5 bg-indigo-950/80 border border-indigo-800/70 p-1 rounded-xl text-xs">
              <Clock className="w-3.5 h-3.5 text-indigo-300 ml-1.5" />
              <span className="text-[11px] text-indigo-200/80">Interval:</span>
              {(['30s', '2m', '5m', '15m'] as const).map(interval => (
                <button
                  key={interval}
                  onClick={() => setSyncInterval(interval)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                    syncInterval === interval
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-indigo-300/80 hover:text-white'
                  }`}
                >
                  {interval}
                </button>
              ))}
            </div>

            {/* Configure Free IMAP/SMTP Button */}
            <button
              onClick={() => setShowImapModal(true)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-200 border border-indigo-700/70 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Configure Free IMAP / SMTP</span>
            </button>

            {/* Manual Sync Trigger */}
            <button
              onClick={handleManualEmailPull}
              disabled={isSyncingEmail}
              className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingEmail ? 'animate-spin' : ''}`} />
              <span>{isSyncingEmail ? 'Pulling Mail Threads...' : 'Sync Email Now'}</span>
            </button>
          </div>
        </div>

        {/* Sync Status Banner */}
        {(syncNotice || lastEmailSyncMessage) && (
          <div className="mt-3 p-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{syncNotice || lastEmailSyncMessage}</span>
          </div>
        )}

        {/* Connected Accounts Bar */}
        <div className="mt-4 pt-1 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-indigo-200/70 font-semibold text-[11px]">Active Zero-Cost Mailbox:</span>
            {imapConfigured ? (
              <span className="px-2.5 py-0.5 bg-emerald-950/80 border border-emerald-700/60 rounded-lg text-emerald-200 font-mono text-[11px] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {configuredEmailAddr} ({configuredProviderLabel})
              </span>
            ) : (
              <span className="px-2.5 py-0.5 bg-amber-950/60 border border-amber-700/60 rounded-lg text-amber-200 font-mono text-[11px] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                IMAP/SMTP Not Connected — Click "Configure Free IMAP / SMTP"
              </span>
            )}
          </div>

          <div className="text-[11px] text-indigo-300/80">
            Total Synced Correspondence Threads:{' '}
            <span className="font-mono font-bold text-white">{syncedEmails.length}</span>
          </div>
        </div>

        {/* Synced Correspondence Stream & Controls */}
        <div className="mt-5 bg-slate-900/90 border border-indigo-900/60 rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">Live Synced Correspondence Feed</h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search emails or leads..."
                  value={emailSearchQuery}
                  onChange={e => setEmailSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 w-48"
                />
              </div>

              {/* Filter */}
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-0.5 rounded-lg text-[11px]">
                {(['all', 'unlogged', 'urgent', 'positive'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setEmailFilter(f)}
                    className={`px-2 py-0.5 rounded capitalize font-medium transition-colors ${
                      emailFilter === f
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Email List */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {filteredEmails.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs">
                No email correspondence matching filters. Click "Sync Email Now" to pull fresh threads.
              </div>
            ) : (
              filteredEmails.map(email => {
                const isLogged = email.status === 'auto_logged';
                return (
                  <div
                    key={email.id}
                    className="p-3 bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-indigo-700/60 rounded-xl transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-indigo-300 truncate">
                          {email.senderName} ({email.senderEmail})
                        </span>

                        {email.leadName ? (
                          <span className="px-2 py-0.2 bg-indigo-950 text-indigo-300 border border-indigo-800 text-[10px] font-bold rounded-md flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-emerald-400" />
                            Matched: {email.leadName}
                          </span>
                        ) : (
                          <span className="px-2 py-0.2 bg-amber-950/60 text-amber-300 border border-amber-800 text-[10px] font-bold rounded-md">
                            Unassigned Prospect
                          </span>
                        )}

                        {email.sentiment === 'urgent' && (
                          <span className="px-1.5 py-0.2 bg-rose-950 text-rose-300 border border-rose-800 text-[9px] font-bold rounded">
                            Urgent Reply
                          </span>
                        )}
                        {email.sentiment === 'positive' && (
                          <span className="px-1.5 py-0.2 bg-emerald-950 text-emerald-300 border border-emerald-800 text-[9px] font-bold rounded">
                            High Intent
                          </span>
                        )}

                        <span className="text-[10px] text-slate-500 font-mono ml-auto">
                          {email.timestamp}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span className="truncate">{email.subject}</span>
                      </div>

                      <p className="text-[11px] text-slate-400 line-clamp-1 italic">
                        "{email.snippet}"
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/80">
                      <button
                        onClick={() => setSelectedEmailModal(email)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3 text-indigo-400" />
                        <span>View</span>
                      </button>

                      <button
                        onClick={() => attachEmailToLeadNote(email.id)}
                        disabled={isLogged}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                          isLogged
                            ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                        }`}
                      >
                        {isLogged ? (
                          <>
                            <CheckCircle className="w-3 h-3 text-emerald-400" />
                            <span>Logged to Lead</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3 h-3 text-white" />
                            <span>Log to CRM Note</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* STANDARD INTEGRATIONS GRID */}
      <div>
        <div className="mb-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Connected Sales & Marketing Ecosystem Integrations</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {integrations.map(integ => {
            const isConnected = integ.status === 'connected';

            return (
              <div
                key={integ.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 p-2 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-extrabold text-sm text-indigo-600">
                      {integ.name.substring(0, 2).toUpperCase()}
                    </div>

                    <span
                      className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full flex items-center gap-1 ${
                        isConnected
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-3">
                    {integ.name}
                  </h3>
                  <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                    {integ.category}
                  </span>

                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {integ.description}
                  </p>

                  {/* Last Sync Stats */}
                  {isConnected && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <div className="flex justify-between">
                        <span>Last Sync:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {integ.lastSyncedAt || 'Never'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Synced Records:</span>
                        <span className="font-mono font-bold text-emerald-600">
                          {integ.syncedRecordsCount?.toLocaleString() || 0}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  {canSync && isConnected && (
                    <button
                      onClick={() => syncIntegration(integ.id)}
                      className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Sync Now</span>
                    </button>
                  )}

                  {canConfigure ? (
                    <button
                      onClick={() => handleOpenConfig(integ)}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ml-auto"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Configure API</span>
                    </button>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">Read-only role</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* EMAIL CORRESPONDENCE DETAIL MODAL */}
      {selectedEmailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-xl w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Synced Email Correspondence Details
                  </h3>
                  <span className="text-slate-500 text-[11px]">Provider: {selectedEmailModal.accountProvider}</span>
                </div>
              </div>
              <button onClick={() => setSelectedEmailModal(null)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            {/* Headers */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1.5 border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">From:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {selectedEmailModal.senderName} ({selectedEmailModal.senderEmail})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">To:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {selectedEmailModal.recipientName} ({selectedEmailModal.recipientEmail})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Date:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{selectedEmailModal.timestamp}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Lead Match:</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {selectedEmailModal.leadName || 'Unassigned Prospect'}
                </span>
              </div>
            </div>

            {/* Subject & Body */}
            <div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-1">
                Subject: {selectedEmailModal.subject}
              </h4>
              <div className="p-4 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap max-h-52 overflow-y-auto">
                {selectedEmailModal.body}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedEmailModal(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg"
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => {
                  attachEmailToLeadNote(selectedEmailModal.id);
                  setSelectedEmailModal(null);
                }}
                disabled={selectedEmailModal.status === 'auto_logged'}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-md shadow-indigo-600/30 disabled:opacity-50 flex items-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>
                  {selectedEmailModal.status === 'auto_logged' ? 'Logged to Lead Note' : 'Log Correspondence to Lead Notes'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIGURATION & FIELD MAPPING MODAL */}
      {activeIntegrationModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {activeIntegrationModal.name} Integration Setup
                </h3>
                <span className="text-xs text-slate-500">API Credentials & Webhook Listener</span>
              </div>
              <button onClick={() => setActiveIntegrationModal(null)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-4 mt-4 text-xs">
              {/* API Key */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-indigo-500" />
                  <span>API Key / Secret Token</span>
                </label>
                <input
                  type="password"
                  placeholder="Enter API credentials (e.g. pat-na1-...)"
                  value={apiKeyInput}
                  onChange={e => setApiKeyInput(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              {/* Webhook Endpoint Generator */}
              {activeIntegrationModal.webhookUrl && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Live Webhook Listener Endpoint</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={activeIntegrationModal.webhookUrl}
                      className="w-full p-2 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => copyWebhookUrl(activeIntegrationModal.webhookUrl)}
                      className="px-3 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 font-semibold rounded-lg shrink-0 flex items-center gap-1"
                    >
                      {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Field Mapping Rules */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Field Mapping Rules ({activeIntegrationModal.fieldMappings.length})</span>
                </label>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 max-h-36 overflow-y-auto">
                  {activeIntegrationModal.fieldMappings.map((m, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">{m.localField}</span>
                      <span className="text-slate-400">↔</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{m.remoteField}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveIntegrationModal(null)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-md shadow-indigo-600/30"
                >
                  Save Integration Setup
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FREE IMAP / SMTP MAILBOX CONFIGURATION MODAL */}
      {showImapModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Free IMAP / SMTP Mailbox Setup ($0 Cost)
                </h3>
                <span className="text-slate-500">Connect Gmail (App Password), Outlook, or your own mail server</span>
              </div>
              <button onClick={() => setShowImapModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleSaveImapConfig} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Provider Preset</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Gmail (App Password)', 'Outlook / M365', 'Custom IMAP / SMTP'] as const).map(preset => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => applyMailboxPreset(preset)}
                      className={`p-2 rounded-lg border font-semibold text-[11px] ${
                        mailboxProvider === preset
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="sales@yourdomain.com"
                    value={mailboxEmail}
                    onChange={e => setMailboxEmail(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">App Password / Password</label>
                  <input
                    type="password"
                    required={!imapConfigured}
                    placeholder={imapConfigured ? '(Unchanged if blank)' : '16-char Gmail App Password'}
                    value={mailboxPassword}
                    onChange={e => setMailboxPassword(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">IMAP Host</label>
                  <input
                    type="text"
                    required
                    value={imapHost}
                    onChange={e => setImapHost(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">IMAP Port</label>
                  <input
                    type="number"
                    required
                    value={imapPort}
                    onChange={e => setImapPort(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">SMTP Host</label>
                  <input
                    type="text"
                    required
                    value={smtpHost}
                    onChange={e => setSmtpHost(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">SMTP Port</label>
                  <input
                    type="number"
                    required
                    value={smtpPort}
                    onChange={e => setSmtpPort(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              {imapError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-lg">
                  {imapError}
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                Tip: Passwords stay strictly on the server (or configure <code className="font-mono">IMAP_USER</code> / <code className="font-mono">IMAP_PASS</code> in <code className="font-mono">.env</code> on Windows 11).
              </p>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowImapModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingImap}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-md"
                >
                  {savingImap ? 'Saving...' : 'Save Mailbox Connection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
