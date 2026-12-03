import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { NotificationType } from '../types/crm';
import {
  Bell,
  CheckCheck,
  Trash2,
  AtSign,
  CheckCircle2,
  Zap,
  Shield,
  Filter,
  PlusCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface NotificationsViewProps {
  setActiveTab: (tab: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ setActiveTab }) => {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    addNotification,
    browserPushEnabled,
    setBrowserPushEnabled,
    requestBrowserPushPermission,
    sendBrowserPushNotification,
    currentUser,
  } = useCRM();

  const [activeFilter, setActiveFilter] = useState<string>('all');

  const filtered = notifications.filter(n => {
    if (activeFilter === 'all') return true;
    return n.type === activeFilter;
  });

  const handleSimulateNotification = (type: NotificationType) => {
    if (type === 'mention') {
      addNotification({
        type: 'mention',
        title: `Team Mention by Marcus Thorne`,
        message: `Marcus Thorne tagged you in deal note: "@${currentUser.name} check enterprise pricing quote."`,
        linkType: 'lead',
        actorName: 'Marcus Thorne',
        actorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      });
    } else if (type === 'task') {
      addNotification({
        type: 'task',
        title: `Task Due Reminder`,
        message: `Urgent task "Finalize Procurement Contract" is due in 2 hours.`,
        linkType: 'task',
        actorName: 'System Scheduler',
      });
    } else if (type === 'lead_update') {
      addNotification({
        type: 'lead_update',
        title: `Lead Advanced: BioHealth Innovations`,
        message: `Sophia Chen moved BioHealth to "Proposal Sent" stage ($68,000 value).`,
        linkType: 'lead',
        actorName: 'Sophia Chen',
        actorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      });
    } else if (type === 'automation') {
      addNotification({
        type: 'automation',
        title: `Workflow Execution Success`,
        message: `Automated Lead Nurture #1 delivered email sequence via Mailchimp API.`,
        linkType: 'workflow',
      });
    } else if (type === 'security') {
      addNotification({
        type: 'security',
        title: `Security Policy Updated`,
        message: `2FA Enforcer Policy updated by Super Admin Eleanor Vance.`,
        linkType: 'security',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Notification & Team Mentions Hub
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time alerts for lead stage updates, assigned tasks, team @mentions, and automated workflow triggers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadNotificationsCount > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          )}
          <button
            onClick={clearNotifications}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-200 transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      {/* BROWSER PUSH NOTIFICATION SYSTEM CONTROL */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 text-white p-5 rounded-2xl border border-indigo-900/60 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Bell className="w-5 h-5 text-indigo-400 animate-bounce" />
            <span>Browser-Based Native Push Notification System</span>
            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase ${
              browserPushEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
            }`}>
              {browserPushEnabled ? 'Active' : 'Disabled'}
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Receive immediate system alerts on your desktop when tasks are due or when team members @mention you in lead notes.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={async () => {
              const granted = await requestBrowserPushPermission();
              if (granted) {
                sendBrowserPushNotification('Push Notifications Enabled', {
                  body: 'You will now receive desktop alerts for task deadlines and team @mentions!',
                });
              }
            }}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4 text-amber-300" />
            <span>Enable Push Permission</span>
          </button>

          <button
            onClick={() => {
              sendBrowserPushNotification('Urgent Task Due Reminder', {
                body: 'Task "Finalize Procurement Contract" is due in 2 hours for Eleanor Vance.',
                tag: 'task_reminder',
              });
            }}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition-all"
          >
            Test Push Alert
          </button>
        </div>
      </div>

      {/* Simulator Quick Action Buttons */}
      <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 p-4 rounded-xl space-y-2">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <PlusCircle className="w-4 h-4 text-indigo-500" />
          <span>Simulate Incoming Real-Time Alerts</span>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            onClick={() => handleSimulateNotification('mention')}
            className="px-2.5 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold rounded-lg border border-amber-500/20 hover:bg-amber-500/20"
          >
            + Team @Mention
          </button>
          <button
            onClick={() => handleSimulateNotification('task')}
            className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold rounded-lg border border-emerald-500/20 hover:bg-emerald-500/20"
          >
            + Task Alert
          </button>
          <button
            onClick={() => handleSimulateNotification('lead_update')}
            className="px-2.5 py-1 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold rounded-lg border border-blue-500/20 hover:bg-blue-500/20"
          >
            + Lead Stage Update
          </button>
          <button
            onClick={() => handleSimulateNotification('automation')}
            className="px-2.5 py-1 bg-purple-500/10 text-purple-600 dark:text-purple-400 font-semibold rounded-lg border border-purple-500/20 hover:bg-purple-500/20"
          >
            + Nurture Workflow Trigger
          </button>
          <button
            onClick={() => handleSimulateNotification('security')}
            className="px-2.5 py-1 bg-slate-500/10 text-slate-600 dark:text-slate-400 font-semibold rounded-lg border border-slate-500/20 hover:bg-slate-500/20"
          >
            + Security Alert
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { key: 'all', label: 'All Alerts', icon: Bell },
          { key: 'mention', label: 'Team Mentions', icon: AtSign },
          { key: 'task', label: 'Tasks', icon: CheckCircle2 },
          { key: 'lead_update', label: 'Lead Updates', icon: Zap },
          { key: 'automation', label: 'Automations', icon: Filter },
          { key: 'security', label: 'Security', icon: Shield },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center text-slate-400 text-xs">
            No notifications found in this category.
          </div>
        ) : (
          filtered.map(n => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                if (n.linkType === 'lead') setActiveTab('leads');
                if (n.linkType === 'workflow') setActiveTab('workflows');
                if (n.linkType === 'security') setActiveTab('security');
              }}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                !n.read
                  ? 'bg-indigo-50/40 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/80 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0 mt-0.5">
                    {n.type === 'mention' && <AtSign className="w-4 h-4 text-amber-500" />}
                    {n.type === 'task' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    {n.type === 'lead_update' && <Zap className="w-4 h-4 text-blue-500" />}
                    {n.type === 'automation' && <Filter className="w-4 h-4 text-purple-500" />}
                    {n.type === 'security' && <Shield className="w-4 h-4 text-slate-500" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {n.title}
                      </h3>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-2">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {n.timestamp}
                      </span>
                      {n.actorName && (
                        <span>By {n.actorName}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1 hover:underline">
                    <span>View Target</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
