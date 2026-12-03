import React, { useState } from 'react';
import { Lead, LeadNote, Task } from '../types/crm';
import { useCRM } from '../context/CRMContext';
import {
  History,
  MessageSquare,
  CheckCircle2,
  GitBranch,
  Phone,
  Mail,
  Calendar,
  Sparkles,
  Send,
  Plus,
  Clock,
  ArrowRight,
  User,
  AlertCircle,
  Filter,
} from 'lucide-react';

interface LeadActivityFeedProps {
  lead: Lead;
}

export interface GenericActivityItem {
  id: string;
  type: 'note' | 'task' | 'stage_change' | 'workflow' | 'call' | 'email' | 'meeting' | 'creation';
  title: string;
  description: string;
  authorName: string;
  authorAvatar?: string;
  timestamp: string;
  badgeText?: string;
  badgeColor?: string;
}

export const LeadActivityFeed: React.FC<LeadActivityFeedProps> = ({ lead }) => {
  const { currentUser, addLeadNote, addTask, addNotification } = useCRM();

  const [activeFilter, setActiveFilter] = useState<'all' | 'notes' | 'tasks' | 'system'>('all');
  const [showLogInteraction, setShowLogInteraction] = useState(false);
  const [interactionType, setInteractionType] = useState<'call' | 'email' | 'meeting' | 'note'>('call');
  const [interactionSummary, setInteractionSummary] = useState('');

  // Local logged interactions state for rich timeline simulation
  const [customInteractions, setCustomInteractions] = useState<GenericActivityItem[]>([]);

  // Construct combined historical activity feed
  const timelineItems: GenericActivityItem[] = [
    // Initial lead creation activity
    {
      id: `created_${lead.id}`,
      type: 'creation',
      title: 'Lead Sourced & Created',
      description: `Lead added to CRM from ${lead.source} channel with initial lead score ${lead.leadScore}/100.`,
      authorName: lead.assignedToName,
      authorAvatar: lead.assignedToAvatar,
      timestamp: lead.createdAt,
      badgeText: 'System Event',
      badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    },
    // Stage assignment
    {
      id: `stage_${lead.id}`,
      type: 'stage_change',
      title: `Pipeline Stage: ${lead.stage.replace('_', ' ').toUpperCase()}`,
      description: `Deal value set to $${lead.dealValue.toLocaleString()} with win probability ${lead.probability}%.`,
      authorName: 'Sales Engine',
      timestamp: lead.lastContactedAt || lead.createdAt,
      badgeText: lead.stage.replace('_', ' '),
      badgeColor: 'bg-slate-100 dark:bg-[#1A1D24] text-slate-700 dark:text-[#E0E0E6] border-slate-200 dark:border-[#2A2D35]',
    },
    // Notes
    ...lead.notes.map((n): GenericActivityItem => ({
      id: n.id,
      type: 'note',
      title: 'Team Note Added',
      description: n.content,
      authorName: n.authorName,
      authorAvatar: n.authorAvatar,
      timestamp: n.createdAt,
      badgeText: n.mentions.length > 0 ? `@Mention Alert` : 'Note',
      badgeColor: n.mentions.length > 0 ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    })),
    // Tasks
    ...lead.tasks.map((t): GenericActivityItem => ({
      id: t.id,
      type: 'task',
      title: `Task: ${t.title}`,
      description: `Assigned to ${t.assignedToName} • Priority: ${t.priority.toUpperCase()} • Due: ${t.dueDate}`,
      authorName: t.assignedToName,
      timestamp: t.createdAt,
      badgeText: t.status === 'completed' ? 'Task Completed' : `Task ${t.status}`,
      badgeColor: t.status === 'completed' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
    })),
    // Custom logged interactions
    ...customInteractions,
  ];

  // Sort descending by timestamp
  timelineItems.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const filteredItems = timelineItems.filter(item => {
    if (activeFilter === 'notes') return item.type === 'note';
    if (activeFilter === 'tasks') return item.type === 'task';
    if (activeFilter === 'system') return item.type === 'stage_change' || item.type === 'workflow' || item.type === 'creation';
    return true;
  });

  const handleAddInteractionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interactionSummary.trim()) return;

    const newActivity: GenericActivityItem = {
      id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type: interactionType,
      title: `${interactionType === 'call' ? 'Phone Call Logged' : interactionType === 'email' ? 'Email Sent' : interactionType === 'meeting' ? 'Executive Meeting' : 'Quick Update'}`,
      description: interactionSummary,
      authorName: currentUser.name,
      authorAvatar: currentUser.avatar,
      timestamp: 'Just now',
      badgeText: interactionType.toUpperCase(),
      badgeColor: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    };

    setCustomInteractions(prev => [newActivity, ...prev]);

    // Also persist as note for lead
    addLeadNote(lead.id, `[${interactionType.toUpperCase()} LOG]: ${interactionSummary}`);

    setInteractionSummary('');
    setShowLogInteraction(false);
  };

  const getEventIcon = (type: GenericActivityItem['type']) => {
    switch (type) {
      case 'call':
        return <Phone className="w-3.5 h-3.5 text-blue-400" />;
      case 'email':
        return <Mail className="w-3.5 h-3.5 text-purple-400" />;
      case 'meeting':
        return <Calendar className="w-3.5 h-3.5 text-amber-400" />;
      case 'note':
        return <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />;
      case 'task':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'workflow':
        return <GitBranch className="w-3.5 h-3.5 text-pink-400" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-indigo-400" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Quick Log Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] p-3.5 rounded-xl">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-[#E0E0E6]">
            Lead Activity & Touchpoint Feed
          </h3>
          <span className="text-[10px] bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 px-2 py-0.5 rounded-full font-bold">
            {timelineItems.length} Events
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowLogInteraction(!showLogInteraction)}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Interaction</span>
          </button>
        </div>
      </div>

      {/* Log Interaction Expandable Form */}
      {showLogInteraction && (
        <form onSubmit={handleAddInteractionSubmit} className="p-4 bg-white dark:bg-[#14161C] border border-indigo-300 dark:border-indigo-500/40 rounded-xl space-y-3 animate-fadeIn">
          <div className="flex items-center gap-2 text-xs text-slate-900 dark:text-[#E0E0E6] font-bold">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Log New Interaction for {lead.companyName}</span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setInteractionType('call')}
              className={`p-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                interactionType === 'call'
                  ? 'bg-blue-600 text-white border-blue-500'
                  : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-600 dark:text-[#8E9299] border-slate-200 dark:border-[#2A2D35]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </button>

            <button
              type="button"
              onClick={() => setInteractionType('email')}
              className={`p-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                interactionType === 'email'
                  ? 'bg-purple-600 text-white border-purple-500'
                  : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-600 dark:text-[#8E9299] border-slate-200 dark:border-[#2A2D35]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>

            <button
              type="button"
              onClick={() => setInteractionType('meeting')}
              className={`p-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                interactionType === 'meeting'
                  ? 'bg-amber-600 text-white border-amber-500'
                  : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-600 dark:text-[#8E9299] border-slate-200 dark:border-[#2A2D35]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Meeting</span>
            </button>

            <button
              type="button"
              onClick={() => setInteractionType('note')}
              className={`p-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                interactionType === 'note'
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-600 dark:text-[#8E9299] border-slate-200 dark:border-[#2A2D35]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Note</span>
            </button>
          </div>

          <textarea
            rows={2}
            required
            placeholder={`Summary of ${interactionType} interaction...`}
            value={interactionSummary}
            onChange={e => setInteractionSummary(e.target.value)}
            className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-xs text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogInteraction(false)}
              className="px-3 py-1.5 text-xs text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-500"
            >
              Save Touchpoint
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-[#2A2D35] pb-2 text-xs">
        <span className="text-slate-500 dark:text-[#8E9299] flex items-center gap-1 font-medium mr-1">
          <Filter className="w-3 h-3" />
          Filter:
        </span>
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
            activeFilter === 'all'
              ? 'bg-indigo-50 dark:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/40'
              : 'text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
          }`}
        >
          All ({timelineItems.length})
        </button>
        <button
          onClick={() => setActiveFilter('notes')}
          className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
            activeFilter === 'notes'
              ? 'bg-indigo-50 dark:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/40'
              : 'text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
          }`}
        >
          Notes ({timelineItems.filter(i => i.type === 'note').length})
        </button>
        <button
          onClick={() => setActiveFilter('tasks')}
          className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
            activeFilter === 'tasks'
              ? 'bg-indigo-50 dark:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/40'
              : 'text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
          }`}
        >
          Tasks ({timelineItems.filter(i => i.type === 'task').length})
        </button>
        <button
          onClick={() => setActiveFilter('system')}
          className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
            activeFilter === 'system'
              ? 'bg-indigo-50 dark:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/40'
              : 'text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
          }`}
        >
          System & Stages
        </button>
      </div>

      {/* Timeline Stream */}
      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-[#2A2D35]">
        {filteredItems.map(item => (
          <div key={item.id} className="relative group">
            {/* Timeline Icon Node */}
            <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-white dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] flex items-center justify-center shadow-sm z-10">
              {getEventIcon(item.type)}
            </div>

            {/* Timeline Item Box */}
            <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl p-3 hover:border-indigo-400 dark:hover:border-indigo-500/40 transition-all text-xs">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-1.5">
                    {item.authorAvatar && (
                      <img src={item.authorAvatar} alt="" className="w-4 h-4 rounded-full" />
                    )}
                    {item.title}
                  </span>
                  {item.badgeText && (
                    <span className={`px-1.5 py-0.5 text-[9px] uppercase font-bold rounded border ${item.badgeColor || 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`}>
                      {item.badgeText}
                    </span>
                  )}
                </div>

                <span className="text-[10px] text-slate-500 dark:text-[#8E9299] font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {item.timestamp}
                </span>
              </div>

              <p className="text-slate-600 dark:text-[#8E9299] leading-relaxed mt-1">
                {item.description}
              </p>

              <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1">
                <span>By: {item.authorName}</span>
              </div>
            </div>
          </div>
        ))}

        {filteredItems.length === 0 && (
          <div className="text-xs text-slate-500 dark:text-[#8E9299] py-6 text-center">
            No activities recorded under this filter.
          </div>
        )}
      </div>
    </div>
  );
};
