import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  Plus,
  X,
  Building2,
  FileText,
  CheckCircle2,
  Send,
  UserCheck,
  DollarSign,
  AlertCircle,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { LeadStage } from '../types/crm';

interface QuickActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'lead' | 'note' | 'task';
}

export const QuickActionModal: React.FC<QuickActionModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'lead',
}) => {
  const { leads, allUsers, addLead, addLeadNote, addTask, addNotification } = useCRM();

  const [activeTab, setActiveTab] = useState<'lead' | 'note' | 'task'>(defaultTab);

  // Lead Form State
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dealValue, setDealValue] = useState<number>(45000);
  const [leadScore, setLeadScore] = useState<number>(75);
  const [stage, setStage] = useState<LeadStage>('new');
  const [assignedToId, setAssignedToId] = useState(allUsers[0]?.id || '');
  const [overrideDuplicate, setOverrideDuplicate] = useState(false);

  // Duplicate email detection
  const duplicateLead = email.trim()
    ? leads.find(l => l.email.toLowerCase() === email.trim().toLowerCase())
    : null;

  // Note Form State
  const [targetLeadIdForNote, setTargetLeadIdForNote] = useState(leads[0]?.id || '');
  const [noteContent, setNoteContent] = useState('');

  // Task Form State
  const [targetLeadIdForTask, setTargetLeadIdForTask] = useState(leads[0]?.id || '');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [taskAssigneeId, setTaskAssigneeId] = useState(allUsers[0]?.id || '');
  const [dueDate, setDueDate] = useState('2026-08-05');

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
      onClose();
    }, 1200);
  };

  const handleCreateLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim()) return;

    if (duplicateLead && !overrideDuplicate) {
      addNotification({
        type: 'security',
        title: 'Duplicate Lead Blocked',
        message: `Creation halted for "${companyName}": Email "${email}" is already registered to ${duplicateLead.companyName}.`,
      });
      return;
    }

    const assignedUser = allUsers.find(u => u.id === assignedToId) || allUsers[0];

    addLead({
      companyName,
      contactName,
      email: email || `${contactName.toLowerCase().replace(/\s+/g, '.')}@${companyName.toLowerCase().replace(/\s+/g, '')}.com`,
      phone: phone || '+1 (555) 234-5678',
      stage,
      dealValue: Number(dealValue) || 10000,
      probability: stage === 'closed_won' ? 100 : stage === 'proposal' ? 75 : 40,
      leadScore: Number(leadScore) || 70,
      assignedToId: assignedUser.id,
      assignedToName: assignedUser.name,
      assignedToAvatar: assignedUser.avatar,
      source: 'Inbound Demo',
      tags: ['Enterprise', 'Quick Action'],
      lastContactedAt: 'Just now',
    });

    addNotification({
      type: 'lead_update',
      title: 'New Lead Created',
      message: `Lead "${companyName}" created via Quick Action by sales operator.`,
      actorName: assignedUser.name,
      actorAvatar: assignedUser.avatar,
    });

    showToast(`Lead "${companyName}" added successfully!`);
  };

  const handleAddNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim() || !targetLeadIdForNote) return;

    addLeadNote(targetLeadIdForNote, noteContent);
    const targetLead = leads.find(l => l.id === targetLeadIdForNote);

    showToast(`Note added to "${targetLead?.companyName || 'Lead'}"!`);
  };

  const handleCreateTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    const assignedUser = allUsers.find(u => u.id === taskAssigneeId) || allUsers[0];
    const targetLead = leads.find(l => l.id === targetLeadIdForTask);

    addTask({
      title: taskTitle,
      assignedToId: assignedUser.id,
      assignedToName: assignedUser.name,
      leadId: targetLead?.id,
      leadName: targetLead?.companyName,
      dueDate,
      priority: taskPriority,
      status: 'pending',
    });

    addNotification({
      type: 'task',
      title: 'New Task Assigned',
      message: `Task "${taskTitle}" assigned to ${assignedUser.name}.`,
      actorName: assignedUser.name,
      actorAvatar: assignedUser.avatar,
    });

    showToast(`Task assigned to ${assignedUser.name}!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden relative">
        {/* Toast Overlay */}
        {toastMessage && (
          <div className="absolute inset-0 bg-indigo-950/90 z-20 flex items-center justify-center p-6 text-center animate-fadeIn">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">{toastMessage}</h3>
            </div>
          </div>
        )}

        {/* Modal Header */}
        <div className="p-5 border-b border-slate-200 dark:border-[#2A2D35] flex items-center justify-between bg-slate-50 dark:bg-[#1A1D24]/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 dark:border-indigo-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6]">Quick Action Launcher</h2>
              <p className="text-[11px] text-slate-500 dark:text-[#8E9299]">Create a Lead, Note, or Task instantly from anywhere</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-200 dark:hover:bg-[#2A2D35] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="p-4 bg-white dark:bg-[#14161C] border-b border-slate-200 dark:border-[#2A2D35] flex items-center gap-2">
          <button
            onClick={() => setActiveTab('lead')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'lead'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-100 dark:bg-[#1A1D24] text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>New Lead</span>
          </button>

          <button
            onClick={() => setActiveTab('note')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'note'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-100 dark:bg-[#1A1D24] text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Add Note</span>
          </button>

          <button
            onClick={() => setActiveTab('task')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'task'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-100 dark:bg-[#1A1D24] text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>New Task</span>
          </button>
        </div>

        {/* Modal Form Content */}
        <div className="p-5">
          {/* TAB 1: CREATE LEAD */}
          {activeTab === 'lead' && (
            <form onSubmit={handleCreateLeadSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Cloud Systems"
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Contact Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={contactName}
                    onChange={e => setContactName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="sarah@acme.com"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      setOverrideDuplicate(false);
                    }}
                    className={`w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:outline-none ${
                      duplicateLead ? 'border-amber-500/80 bg-amber-500/5' : 'border-slate-200 dark:border-[#2A2D35] focus:border-indigo-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 019-2834"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Duplicate Email Alert Banner */}
              {duplicateLead && (
                <div className="p-3 bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 rounded-xl text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                      <span>⚠️ Duplicate Email Detected</span>
                      <span className="text-[10px] bg-amber-500/20 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded font-mono uppercase">
                        Stage: {duplicateLead.stage.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-amber-800/90 dark:text-amber-200/90 leading-normal">
                      An existing lead <strong className="text-slate-950 dark:text-white">{duplicateLead.companyName}</strong> (Contact: {duplicateLead.contactName}, Assigned AE: {duplicateLead.assignedToName}) is already registered with <strong className="text-slate-950 dark:text-white">{duplicateLead.email}</strong>.
                    </p>
                    {overrideDuplicate ? (
                      <div className="mt-2 text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Duplicate override enabled. Click 'Create Lead' to force creation.</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOverrideDuplicate(true)}
                        className="mt-2 px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 text-[10px] font-bold rounded-lg transition-colors border border-amber-500/30 flex items-center gap-1"
                      >
                        <span>Allow Duplicate Lead Entry</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Deal Value ($)</label>
                  <input
                    type="number"
                    value={dealValue}
                    onChange={e => setDealValue(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">AI Score (1-100)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={leadScore}
                    onChange={e => setLeadScore(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Stage</label>
                  <select
                    value={stage}
                    onChange={e => setStage(e.target.value as LeadStage)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="new">New Lead</option>
                    <option value="contacted">Contacted</option>
                    <option value="qualified">Qualified</option>
                    <option value="proposal">Proposal</option>
                    <option value="negotiation">Negotiation</option>
                    <option value="closed_won">Closed Won</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Assigned Account Executive</label>
                <select
                  value={assignedToId}
                  onChange={e => setAssignedToId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                >
                  {allUsers.map(user => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#2A2D35] text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Lead</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: ADD NOTE */}
          {activeTab === 'note' && (
            <form onSubmit={handleAddNoteSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Target Lead / Company *</label>
                <select
                  value={targetLeadIdForNote}
                  onChange={e => setTargetLeadIdForNote(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                >
                  {leads.map(lead => (
                    <option key={lead.id} value={lead.id}>
                      {lead.companyName} ({lead.contactName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Note Content & Team Mentions *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type note details... Mention team members e.g. @Eleanor Vance to send immediate notifications."
                  value={noteContent}
                  onChange={e => setNoteContent(e.target.value)}
                  className="w-full p-3 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none leading-relaxed"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#2A2D35] text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span>Post Quick Note</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: CREATE TASK */}
          {activeTab === 'task' && (
            <form onSubmit={handleCreateTaskSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Task Description / Action Item *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Schedule product demo call & send technical security whitepaper"
                  value={taskTitle}
                  onChange={e => setTaskTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Associated Lead</label>
                  <select
                    value={targetLeadIdForTask}
                    onChange={e => setTargetLeadIdForTask(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">-- Optional (General Task) --</option>
                    {leads.map(lead => (
                      <option key={lead.id} value={lead.id}>
                        {lead.companyName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={e => setTaskPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Assigned Team Member</label>
                  <select
                    value={taskAssigneeId}
                    onChange={e => setTaskAssigneeId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  >
                    {allUsers.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-[#8E9299] font-medium mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#2A2D35] text-slate-600 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Assign Task</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
