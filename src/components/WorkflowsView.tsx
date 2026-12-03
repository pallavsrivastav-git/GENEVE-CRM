import React, { useState, useEffect, useRef } from 'react';
import { useCRM } from '../context/CRMContext';
import { WorkflowTrigger, WorkflowActionType, Lead } from '../types/crm';
import {
  GitBranch,
  Plus,
  Play,
  CheckCircle2,
  AlertCircle,
  Zap,
  Mail,
  Slack,
  RefreshCw,
  Tag,
  Clock,
  Layers,
  X,
  ChevronRight,
  ShieldAlert,
  Flame,
  Sparkles,
  Send,
  Users,
  Calendar,
  Check,
  ListFilter,
  ArrowRight,
  Bot,
} from 'lucide-react';

export interface SequenceStep {
  id: string;
  dayOffset: number;
  subject: string;
  body: string;
}

export interface DripSequence {
  id: string;
  name: string;
  description: string;
  minScoreTrigger: number;
  maxScoreTrigger?: number;
  active: boolean;
  openRate: number;
  clickRate: number;
  enrolledCount: number;
  steps: SequenceStep[];
}

export const WorkflowsView: React.FC = () => {
  const {
    workflows,
    workflowLogs,
    addWorkflow,
    toggleWorkflow,
    triggerWorkflowForLead,
    automatedRules,
    addAutomatedRule,
    toggleAutomatedRule,
    deleteAutomatedRule,
    leadAssignmentRules,
    toggleLeadAssignmentRule,
    deleteLeadAssignmentRule,
    allUsers,
    leads,
    hasPermission,
    calculateDynamicLeadScore,
    sendRealEmail,
    addLeadNote,
  } = useCRM();

  const [activeMainTab, setActiveMainTab] = useState<'workflows' | 'sequences'>('workflows');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddRuleModal, setShowAddRuleModal] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(leads[0]?.id || '');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState(workflows[0]?.id || '');

  // Sequences State
  const [sequences, setSequences] = useState<DripSequence[]>([
    {
      id: 'seq_vip',
      name: 'VIP High-Score Fast Track',
      description: 'Triggered automatically when Dynamic Lead Score reaches 80+. High-touch personalized drip sequence.',
      minScoreTrigger: 80,
      active: true,
      openRate: 68.4,
      clickRate: 34.2,
      enrolledCount: 14,
      steps: [
        { id: 'step_1', dayOffset: 0, subject: 'Welcome to VIP Executive Access – Personal Demo Request', body: 'Hi {contactName},\n\nWe noticed {companyName} is exploring enterprise automation tools. I would love to schedule a custom walkthrough.' },
        { id: 'step_2', dayOffset: 2, subject: 'Case Study: How Enterprise B2B teams scaled conversion by 4x', body: 'Hi {contactName},\n\nHere is how top sales leaders leverage dynamic lead scoring to close deals faster.' },
        { id: 'step_3', dayOffset: 5, subject: 'Direct Executive Meeting Invite for {companyName}', body: 'Hi {contactName},\n\nDo you have 15 minutes this Thursday to connect?' }
      ]
    },
    {
      id: 'seq_warm',
      name: 'Warm Prospect Nurture Cadence',
      description: 'Triggered when Dynamic Lead Score reaches 60+. Focuses on product walkthroughs and workflow playbooks.',
      minScoreTrigger: 60,
      active: true,
      openRate: 54.1,
      clickRate: 22.8,
      enrolledCount: 32,
      steps: [
        { id: 'step_w1', dayOffset: 0, subject: 'Supercharge pipeline visibility at {companyName}', body: 'Hi {contactName},\n\nWelcome to our CRM platform! Here is a 3-minute video guide.' },
        { id: 'step_w2', dayOffset: 3, subject: 'Top 5 B2B Workflow Automation Playbooks', body: 'Hi {contactName},\n\nLearn how automated routing and scoring rules eliminate manual lead entry.' },
        { id: 'step_w3', dayOffset: 7, subject: 'Exclusive Onboarding Credits for {companyName}', body: 'Hi {contactName},\n\nReady to elevate your sales strategy? Activate your trial today.' }
      ]
    },
    {
      id: 'seq_reengage',
      name: 'Cool Lead Re-engagement Drip',
      description: 'Triggered for leads with score below 50. Lightweight touchpoints to reignite interest over 30 days.',
      minScoreTrigger: 0,
      maxScoreTrigger: 50,
      active: true,
      openRate: 29.5,
      clickRate: 8.4,
      enrolledCount: 48,
      steps: [
        { id: 'step_c1', dayOffset: 0, subject: 'Checking in regarding your sales automation goals', body: 'Hi {contactName},\n\nAre you still exploring new CRM and prospecting solutions for {companyName}?' },
        { id: 'step_c2', dayOffset: 10, subject: 'New Feature Announcement: Location Prospect Finder & AI Emailer', body: 'Hi {contactName},\n\nWe just released major updates to our prospecting suite.' }
      ]
    }
  ]);

  const [showAddSequenceModal, setShowAddSequenceModal] = useState(false);
  const [seqName, setSeqName] = useState('');
  const [seqDescription, setSeqDescription] = useState('');
  const [seqMinScore, setSeqMinScore] = useState<number>(70);
  const [seqSteps, setSeqSteps] = useState<Array<{ dayOffset: number; subject: string; body: string }>>([
    { dayOffset: 0, subject: 'Welcome & Next Steps', body: 'Hi {contactName}, thanks for connecting!' },
    { dayOffset: 3, subject: 'Product Value Overview', body: 'Hi {contactName}, checking in with key resources.' },
  ]);
  const [dripStatusBanner, setDripStatusBanner] = useState<{ type: 'success' | 'info'; message: string } | null>(null);
  const [sendingDripLeadId, setSendingDripLeadId] = useState<string | null>(null);
  const seqHydratedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/crm/state');
        if (!res.ok) return;
        const payload = await res.json();
        const saved = payload?.state?.sequences;
        if (!cancelled && Array.isArray(saved) && saved.length > 0) {
          setSequences(saved);
        }
      } catch (err) {
        console.error('Failed to load persisted sequences:', err);
      } finally {
        if (!cancelled) seqHydratedRef.current = true;
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!seqHydratedRef.current) return;
    fetch('/api/crm/state/sequences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: sequences }),
    }).catch(err => console.error('Failed to persist sequences:', err));
  }, [sequences]);

  // Form State for Workflow
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState<WorkflowTrigger>('lead_created');
  const [category, setCategory] = useState<'Lead Nurturing' | 'High Value Alert' | 'Re-engagement' | 'Onboarding'>('Lead Nurturing');

  // Form State for Automated Rule
  const [ruleName, setRuleName] = useState('');
  const [ruleDescription, setRuleDescription] = useState('');
  const [ruleTriggerType, setRuleTriggerType] = useState<'stage_change' | 'score_above' | 'deal_value_above' | 'lead_inactive'>('stage_change');
  const [ruleStageValue, setRuleStageValue] = useState<string>('closed_won');
  const [ruleNumericValue, setRuleNumericValue] = useState<number>(80);
  const [ruleActionType, setRuleActionType] = useState<'send_email' | 'assign_task' | 'notify_team'>('send_email');
  const [ruleEmailSubject, setRuleEmailSubject] = useState('');
  const [ruleEmailBody, setRuleEmailBody] = useState('');
  const [ruleTaskTitle, setRuleTaskTitle] = useState('');
  const [ruleTaskAssigneeId, setRuleTaskAssigneeId] = useState<string>(allUsers[0]?.id || '');
  const [ruleNotifyMessage, setRuleNotifyMessage] = useState('');

  const canManage = hasPermission('workflows:manage');
  const canExecute = hasPermission('workflows:execute');

  const handleCreateAutomatedRuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) return;

    const assignedUser = allUsers.find(u => u.id === ruleTaskAssigneeId) || allUsers[0];

    let triggerVal: string | number = ruleStageValue;
    if (ruleTriggerType === 'score_above' || ruleTriggerType === 'deal_value_above' || ruleTriggerType === 'lead_inactive') {
      triggerVal = Number(ruleNumericValue);
    }

    addAutomatedRule({
      name: ruleName,
      description: ruleDescription || 'Automated conditional rule.',
      triggerType: ruleTriggerType,
      triggerValue: triggerVal,
      actionType: ruleActionType,
      actionConfig: {
        emailSubject: ruleEmailSubject || 'Automated CRM Notification & Follow-up',
        emailBody: ruleEmailBody || 'Dear lead, thank you for connecting with us!',
        taskTitle: ruleTaskTitle || 'Automated Lead Follow-up Task',
        taskAssigneeId: assignedUser?.id,
        taskAssigneeName: assignedUser?.name,
        notifyMessage: ruleNotifyMessage || 'Automated Rule Event Triggered!',
      },
      active: true,
      lastRunAt: 'Just now',
    });

    setShowAddRuleModal(false);
    setRuleName('');
    setRuleDescription('');
  };

  const handleCreateSequenceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!seqName.trim()) return;

    const newSeq: DripSequence = {
      id: `seq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: seqName,
      description: seqDescription || 'Custom automated email drip campaign.',
      minScoreTrigger: seqMinScore,
      active: true,
      openRate: 0,
      clickRate: 0,
      enrolledCount: 0,
      steps: seqSteps.map((st, i) => ({
        id: `step_${i}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        dayOffset: st.dayOffset,
        subject: st.subject,
        body: st.body,
      })),
    };

    setSequences(prev => [newSeq, ...prev]);
    setShowAddSequenceModal(false);
    setSeqName('');
    setSeqDescription('');
    setSeqMinScore(70);
  };

  const toggleSequenceActive = (seqId: string) => {
    setSequences(prev => prev.map(s => s.id === seqId ? { ...s, active: !s.active } : s));
  };

  const handleCreateWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addWorkflow({
      name,
      description: description || 'Automated lead nurturing sequence.',
      trigger,
      triggerConfig: {},
      category,
      actions: [
        { id: 'a_1', type: 'send_email_nurture', label: 'Send Mailchimp Email Sequence #1', config: {} },
        { id: 'a_2', type: 'assign_task', label: 'Create Rep Follow-Up Task', config: {} },
      ],
      active: true,
    });

    setShowAddModal(false);
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Automated Workflows & Drip Sequences
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Build event-driven workflow rules, auto-assign leads, and run score-triggered email drip sequences.
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            {activeMainTab === 'workflows' ? (
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Workflow Rule</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAddSequenceModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 text-xs font-extrabold rounded-xl shadow-md flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Drip Sequence</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveMainTab('workflows')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'workflows'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          <span>Workflows & Triggers</span>
        </button>

        <button
          onClick={() => setActiveMainTab('sequences')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'sequences'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <Send className="w-4 h-4 text-amber-400" />
          <span>Email Drip Sequences</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-300 font-extrabold border border-amber-500/30">
            Dynamic Score Triggered
          </span>
        </button>
      </div>

      {activeMainTab === 'workflows' && (
        <>

      {/* Manual Trigger Launcher Bar */}
      {canExecute && (
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 text-white p-4 rounded-xl border border-indigo-900/60 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Zap className="w-5 h-5 text-amber-400 animate-pulse" />
            <div>
              <div className="text-xs font-bold">Manual Trigger Test Bench</div>
              <div className="text-[11px] text-slate-300">
                Execute an automated nurture sequence on any active lead instantly.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={selectedWorkflowId}
              onChange={e => setSelectedWorkflowId(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
            >
              {workflows.map(w => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <select
              value={selectedLeadId}
              onChange={e => setSelectedLeadId(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
            >
              {leads.map(l => (
                <option key={l.id} value={l.id}>
                  {l.companyName} (${l.dealValue.toLocaleString()})
                </option>
              ))}
            </select>

            <button
              onClick={() => triggerWorkflowForLead(selectedWorkflowId, selectedLeadId)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Run Rule Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Workflows Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workflows.map(wf => (
          <div
            key={wf.id}
            className={`p-5 rounded-2xl border transition-all bg-white dark:bg-slate-900 shadow-sm ${
              wf.active ? 'border-slate-200 dark:border-slate-800' : 'border-slate-200 dark:border-slate-800 opacity-60'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 rounded">
                  {wf.category}
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {wf.name}
                </h3>
              </div>

              {/* Active Toggle */}
              {canManage && (
                <button
                  onClick={() => toggleWorkflow(wf.id)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    wf.active ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      wf.active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
              {wf.description}
            </p>

            {/* Action Steps Chain */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                Automated Action Steps ({wf.actions.length})
              </div>
              <div className="space-y-1.5">
                {wf.actions.map((act, idx) => (
                  <div
                    key={act.id}
                    className="p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg text-xs flex items-center gap-2 border border-slate-100 dark:border-slate-700/60"
                  >
                    <span className="w-4 h-4 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-slate-800 dark:text-slate-200 font-medium">
                      {act.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Metrics Footer */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Executions: <strong className="text-slate-900 dark:text-slate-100">{wf.totalExecutions}</strong></span>
              <span>Success: <strong className="text-emerald-600">{wf.successRate}%</strong></span>
              {wf.lastExecutedAt && <span>Last: {wf.lastExecutedAt}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* AUTOMATED CONDITIONAL RULES SECTION */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Automated Trigger Rules & Actions
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Define event-driven conditional triggers (e.g., "if lead stage changes to Won, send email").
            </p>
          </div>

          {canManage && (
            <button
              onClick={() => setShowAddRuleModal(true)}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-all self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Conditional Rule</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {automatedRules.map(rule => (
            <div
              key={rule.id}
              className={`p-4 rounded-xl border flex flex-col justify-between transition-all ${
                rule.active
                  ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/70'
                  : 'bg-slate-100/40 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    IF {rule.triggerType.replace('_', ' ')}
                  </span>

                  <div className="flex items-center gap-2">
                    {canManage && (
                      <button
                        onClick={() => toggleAutomatedRule(rule.id)}
                        className={`w-8 h-4 rounded-full transition-colors relative p-0.5 ${
                          rule.active ? 'bg-amber-500' : 'bg-slate-400 dark:bg-slate-700'
                        }`}
                      >
                        <div
                          className={`w-3 h-3 rounded-full bg-white transition-transform ${
                            rule.active ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    )}
                    {canManage && (
                      <button
                        onClick={() => deleteAutomatedRule(rule.id)}
                        className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-rose-400 rounded transition-colors"
                        title="Delete Rule"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {rule.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {rule.description}
                </p>

                <div className="mt-3 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1">
                  <div className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                    <span className="text-amber-500">WHEN:</span> {rule.triggerType} ={' '}
                    <span className="text-indigo-500 font-mono">{String(rule.triggerValue)}</span>
                  </div>
                  <div className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                    <span className="text-emerald-500">THEN:</span> {rule.actionType.replace('_', ' ')}
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                <span>Executions: <strong className="text-slate-700 dark:text-slate-200">{rule.executionsCount}</strong></span>
                <span>Last run: {rule.lastRunAt || 'Never'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Automated Lead Routing & Assignment Engine Rules */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Automated Lead Routing & Team Assignment Engine
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rules automatically assign newly created or imported leads to specific representatives based on score, deal value, or source.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {leadAssignmentRules.map(rule => (
            <div
              key={rule.id}
              className={`p-4 rounded-xl border flex flex-col justify-between transition-all ${
                rule.active
                  ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/60'
                  : 'bg-slate-100/40 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded uppercase bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                    PRIORITY #{rule.priority}
                  </span>

                  <div className="flex items-center gap-2">
                    {canManage && (
                      <button
                        onClick={() => toggleLeadAssignmentRule(rule.id)}
                        className={`w-8 h-4 rounded-full transition-colors relative p-0.5 ${
                          rule.active ? 'bg-indigo-600' : 'bg-slate-400 dark:bg-slate-700'
                        }`}
                      >
                        <div
                          className={`w-3 h-3 rounded-full bg-white transition-transform ${
                            rule.active ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    )}
                    {canManage && (
                      <button
                        onClick={() => deleteLeadAssignmentRule(rule.id)}
                        className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-rose-400 rounded transition-colors"
                        title="Delete Assignment Rule"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {rule.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {rule.description}
                </p>

                <div className="mt-3 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1">
                  <div>
                    <span className="text-slate-400 font-medium">IF:</span>{' '}
                    <strong className="text-slate-800 dark:text-slate-200 font-mono">
                      {rule.conditionType.replace('_', ' ')} = {String(rule.conditionValue)}
                    </strong>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 font-medium">ROUTE TO:</span>
                    <img src={rule.assignToUserAvatar} alt={rule.assignToUserName} className="w-4 h-4 rounded-full object-cover" />
                    <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{rule.assignToUserName}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                <span>Routed Leads: <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{rule.matchedLeadsCount}</strong></span>
                <span>Active</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Execution Logs Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500" />
            <span>Workflow Execution History Audit Log</span>
          </h2>
          <span className="text-xs text-slate-400">
            {workflowLogs.length} total events recorded
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
          {workflowLogs.map(log => (
            <div key={log.id} className="py-2.5 flex items-start justify-between text-xs">
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>{log.workflowName}</span>
                  <span className="text-slate-400 font-normal">→ {log.leadName}</span>
                </div>
                <div className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                  {log.details}
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {log.status.toUpperCase()}
                </span>
                <div className="text-[10px] text-slate-400 mt-0.5">{log.triggeredAt}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      </>
      )}

      {/* SEQUENCES VIEW TAB */}
      {activeMainTab === 'sequences' && (
        <div className="space-y-6">
          {/* Sequences Hero Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Send className="w-6 h-6 text-amber-400" />
                <h3 className="text-xl font-extrabold text-white">
                  Automated Score-Triggered Email Sequences
                </h3>
                <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Dynamic Score Engine
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Drip sequences evaluate each prospect's dynamic lead score in real-time. When activity frequency or deal progress elevates a score, leads are auto-enrolled into high-converting email cadences.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 bg-slate-800/80 p-3.5 rounded-xl border border-slate-700/80 text-xs">
              <Flame className="w-5 h-5 text-rose-400" />
              <div>
                <div className="text-[10px] text-slate-400 font-bold uppercase">Dynamic Trigger Thresholds</div>
                <div className="font-extrabold text-slate-100">Hot (80+) • Warm (60+) • Cool (&lt;50)</div>
              </div>
            </div>
          </div>

          {/* Drip Sequences Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {sequences.map(seq => (
              <div
                key={seq.id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm space-y-4 transition-all ${
                  seq.active ? 'border-slate-200 dark:border-slate-800' : 'border-slate-200 dark:border-slate-800 opacity-60'
                }`}
              >
                {/* Header & Toggle */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      <Flame className="w-3 h-3 text-amber-500" />
                      <span>Trigger: Dynamic Score ≥ {seq.minScoreTrigger}</span>
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-2">
                      {seq.name}
                    </h3>
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      onClick={() => toggleSequenceActive(seq.id)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        seq.active ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          seq.active ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {seq.description}
                </p>

                {/* Performance Metrics */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl text-center border border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Open Rate</div>
                    <div className="font-extrabold text-emerald-600 font-mono">{seq.openRate}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Click Rate</div>
                    <div className="font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">{seq.clickRate}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Enrolled</div>
                    <div className="font-extrabold text-slate-900 dark:text-slate-100 font-mono">{seq.enrolledCount}</div>
                  </div>
                </div>

                {/* Steps Timeline Visualizer */}
                <div className="space-y-2 pt-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Email Steps ({seq.steps.length})</span>
                    <span>Drip Schedule</span>
                  </div>

                  <div className="space-y-2 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                    {seq.steps.map((st, sIdx) => (
                      <div key={st.id} className="relative flex items-start gap-3 pl-1">
                        <div className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 z-10 shadow-sm">
                          {sIdx + 1}
                        </div>
                        <div className="flex-1 bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/80 text-xs">
                          <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-100 text-[11px]">
                            <span className="truncate max-w-[160px]">{st.subject}</span>
                            <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                              Day {st.dayOffset}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 italic">
                            "{st.body}"
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Enrolled Leads Active Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-500" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Active Drip Sequence Lead Enrollment
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Leads evaluated dynamically against score thresholds for drip campaign delivery.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs rounded-xl border border-indigo-200 dark:border-indigo-800">
                  {leads.length} Total Pipeline Leads Monitored
                </span>
              </div>
            </div>

            {dripStatusBanner && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 border ${
                  dripStatusBanner.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-300'
                }`}
              >
                <span>{dripStatusBanner.message}</span>
                <button type="button" onClick={() => setDripStatusBanner(null)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 uppercase font-semibold text-[10px]">
                  <tr>
                    <th className="p-3">Lead & Company</th>
                    <th className="p-3">Dynamic Score</th>
                    <th className="p-3">Matched Sequence</th>
                    <th className="p-3">Active Step</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {leads.map(lead => {
                    const score = calculateDynamicLeadScore ? calculateDynamicLeadScore(lead) : lead.leadScore;
                    const matchedSeq = sequences.find(s => score >= s.minScoreTrigger && (!s.maxScoreTrigger || score <= s.maxScoreTrigger)) || sequences[0];
                    const scoreStyle = score >= 80 ? 'text-rose-600 dark:text-rose-400' : score >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600';
                    const step1 = matchedSeq?.steps[0];

                    return (
                      <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-slate-100">{lead.contactName}</div>
                          <div className="text-[11px] text-slate-400">{lead.companyName} • {lead.email}</div>
                        </td>
                        <td className="p-3">
                          <span className={`font-mono font-extrabold text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border ${scoreStyle}`}>
                            {score} pts
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {matchedSeq.name}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-1 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            Step 1 of {matchedSeq.steps.length}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Active Drip
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            disabled={sendingDripLeadId === lead.id || !step1}
                            onClick={async () => {
                              if (!step1) return;
                              setSendingDripLeadId(lead.id);
                              const renderedSubject = step1.subject
                                .replace(/\{contactName\}/g, lead.contactName)
                                .replace(/\{companyName\}/g, lead.companyName);
                              const renderedBody = step1.body
                                .replace(/\{contactName\}/g, lead.contactName)
                                .replace(/\{companyName\}/g, lead.companyName);
                              const res = await sendRealEmail({
                                to: lead.email,
                                subject: renderedSubject,
                                text: renderedBody,
                              });
                              setSendingDripLeadId(null);
                              if (res.sent) {
                                addLeadNote(lead.id, `📧 [Drip Sequence: ${matchedSeq.name}]\nSubject: ${renderedSubject}\n\n${renderedBody}`);
                                setDripStatusBanner({
                                  type: 'success',
                                  message: `Sent "${renderedSubject}" to ${lead.contactName} (${lead.email}) via free SMTP.`,
                                });
                              } else {
                                setDripStatusBanner({
                                  type: 'info',
                                  message: res.error || 'Configure free SMTP in Integrations Hub to dispatch drip emails directly.',
                                });
                              }
                            }}
                            className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                          >
                            {sendingDripLeadId === lead.id ? 'Sending SMTP...' : 'Send Step 1 (SMTP)'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CREATE DRIP SEQUENCE MODAL */}
      {showAddSequenceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Create Score-Triggered Drip Sequence
                </h3>
              </div>
              <button onClick={() => setShowAddSequenceModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleCreateSequenceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Sequence Name
                </label>
                <input
                  type="text"
                  required
                  value={seqName}
                  onChange={e => setSeqName(e.target.value)}
                  placeholder="e.g. VIP Enterprise Fast-Track"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  value={seqDescription}
                  onChange={e => setSeqDescription(e.target.value)}
                  placeholder="Describe target audience and drip campaign strategy..."
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  rows={2}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Dynamic Lead Score Trigger Threshold
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={seqMinScore}
                    onChange={e => setSeqMinScore(Number(e.target.value))}
                    className="w-24 p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold font-mono text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-xs text-slate-500">
                    Minimum lead score required for automatic enrollment.
                  </span>
                </div>
              </div>

              {/* Email Steps Builder */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200">
                  <span>Sequence Email Steps</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSeqSteps(prev => [
                        ...prev,
                        { dayOffset: (prev.length * 3), subject: 'New Follow-Up Step', body: 'Hi {contactName}, following up!' }
                      ]);
                    }}
                    className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Step</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {seqSteps.map((st, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-indigo-600">Step #{idx + 1}</span>
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400">Delay:</span>
                          <input
                            type="number"
                            min={0}
                            value={st.dayOffset}
                            onChange={e => {
                              const val = Number(e.target.value);
                              setSeqSteps(prev => prev.map((item, i) => i === idx ? { ...item, dayOffset: val } : item));
                            }}
                            className="w-16 p-1 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-mono font-bold"
                          />
                          <span className="text-slate-400">days</span>
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder="Email Subject Line"
                        value={st.subject}
                        onChange={e => {
                          const val = e.target.value;
                          setSeqSteps(prev => prev.map((item, i) => i === idx ? { ...item, subject: val } : item));
                        }}
                        className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddSequenceModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-extrabold rounded-xl shadow-md"
                >
                  Create Drip Sequence
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW WORKFLOW MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Configure Automated Lead Workflow
              </h3>
              <button onClick={() => setShowAddModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkflow} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Workflow Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP High Value Lead Nurture"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe trigger condition & nurture goals..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Event Trigger
                  </label>
                  <select
                    value={trigger}
                    onChange={e => setTrigger(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="lead_created">New Lead Created</option>
                    <option value="stage_changed">Stage Changed</option>
                    <option value="value_threshold">Value Threshold (&gt;$100k)</option>
                    <option value="lead_inactive">Lead Inactive 14 Days</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="Lead Nurturing">Lead Nurturing</option>
                    <option value="High Value Alert">High Value Alert</option>
                    <option value="Re-engagement">Re-engagement</option>
                    <option value="Onboarding">Onboarding</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-md shadow-indigo-600/30"
                >
                  Save & Enable Workflow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* NEW AUTOMATED CONDITIONAL RULE MODAL */}
      {showAddRuleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-500" />
                <span>Create Conditional Rule</span>
              </h3>
              <button onClick={() => setShowAddRuleModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleCreateAutomatedRuleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Rule Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. When lead reaches Closed Won, send welcome email"
                  value={ruleName}
                  onChange={e => setRuleName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Rule Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Briefly describe what condition triggers this rule..."
                  value={ruleDescription}
                  onChange={e => setRuleDescription(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Trigger Event Condition (IF)
                  </label>
                  <select
                    value={ruleTriggerType}
                    onChange={e => setRuleTriggerType(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                  >
                    <option value="stage_change">Stage Changed</option>
                    <option value="score_above">Propensity Score &gt; X</option>
                    <option value="deal_value_above">Deal Opportunity &gt; $X</option>
                    <option value="lead_inactive">Lead Inactive &gt; X Days</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Condition Target Value
                  </label>
                  {ruleTriggerType === 'stage_change' ? (
                    <select
                      value={ruleStageValue}
                      onChange={e => setRuleStageValue(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Contacted</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal">Proposal Sent</option>
                      <option value="negotiation">Negotiation</option>
                      <option value="closed_won">Closed Won</option>
                      <option value="closed_lost">Closed Lost</option>
                    </select>
                  ) : (
                    <input
                      type="number"
                      value={ruleNumericValue}
                      onChange={e => setRuleNumericValue(Number(e.target.value))}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Automated Action to Perform (THEN)
                </label>
                <select
                  value={ruleActionType}
                  onChange={e => setRuleActionType(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                >
                  <option value="send_email">Send Automated Email</option>
                  <option value="assign_task">Auto-Assign Follow-Up Task</option>
                  <option value="notify_team">Broadcast Team Notification</option>
                </select>
              </div>

              {ruleActionType === 'send_email' && (
                <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Email Subject
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Welcome to Cloudways Enterprise!"
                      value={ruleEmailSubject}
                      onChange={e => setRuleEmailSubject(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Email Template Body
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Hello {{contactName}}, we are excited to..."
                      value={ruleEmailBody}
                      onChange={e => setRuleEmailBody(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              {ruleActionType === 'assign_task' && (
                <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Task Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Outreach call for VIP Lead"
                      value={ruleTaskTitle}
                      onChange={e => setRuleTaskTitle(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Assign to Representative
                    </label>
                    <select
                      value={ruleTaskAssigneeId}
                      onChange={e => setRuleTaskAssigneeId(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    >
                      {allUsers.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.department})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {ruleActionType === 'notify_team' && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Notification Message
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. High Value Deal Alert! $100k Opportunity Active."
                    value={ruleNotifyMessage}
                    onChange={e => setRuleNotifyMessage(e.target.value)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddRuleModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md"
                >
                  Save Conditional Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
