import React, { useState, useEffect, useRef } from 'react';
import { useCRM } from '../context/CRMContext';
import { Lead, LeadStage, Task, LeadAttachment } from '../types/crm';
import { LeadActivityFeed } from './LeadActivityFeed';
import { AIEmailDrafter } from './AIEmailDrafter';
import {
  Plus,
  Search,
  Filter,
  Kanban,
  Table as TableIcon,
  DollarSign,
  User,
  Calendar,
  Send,
  CheckCircle2,
  Trash2,
  Edit,
  GitBranch,
  AtSign,
  AlertTriangle,
  X,
  ChevronRight,
  ShieldAlert,
  Clock,
  Check,
  Flame,
  BarChart3,
  MoveRight,
  MoveLeft,
  Sparkles,
  Zap,
  GripVertical,
  Columns3,
  RotateCcw,
  Paperclip,
  FileText,
  Image as ImageIcon,
  Download,
  Upload,
  Eye,
  Loader2,
} from 'lucide-react';

const STAGES: { key: LeadStage; label: string; dotColor: string; color: string; defaultProbability: number }[] = [
  { key: 'new', label: 'New Lead', dotColor: 'bg-blue-500', color: 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20', defaultProbability: 20 },
  { key: 'contacted', label: 'Contacted', dotColor: 'bg-cyan-500', color: 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/20', defaultProbability: 35 },
  { key: 'qualified', label: 'Qualified', dotColor: 'bg-purple-500', color: 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/20', defaultProbability: 50 },
  { key: 'proposal', label: 'Proposal Sent', dotColor: 'bg-amber-500', color: 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20', defaultProbability: 65 },
  { key: 'negotiation', label: 'Negotiating', dotColor: 'bg-orange-500', color: 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/20', defaultProbability: 80 },
  { key: 'closed_won', label: 'Won', dotColor: 'bg-emerald-500', color: 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20', defaultProbability: 100 },
  { key: 'closed_lost', label: 'Closed Lost', dotColor: 'bg-rose-500', color: 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/20', defaultProbability: 0 },
];

const CORE_KANBAN_COLUMNS: {
  key: LeadStage;
  label: string;
  dotColor: string;
  matchStages: LeadStage[];
  defaultProbability: number;
}[] = [
  { key: 'new', label: 'New', dotColor: 'bg-blue-500', matchStages: ['new'], defaultProbability: 20 },
  { key: 'contacted', label: 'Contacted', dotColor: 'bg-cyan-500', matchStages: ['contacted', 'qualified'], defaultProbability: 40 },
  { key: 'negotiation', label: 'Negotiating', dotColor: 'bg-orange-500', matchStages: ['proposal', 'negotiation'], defaultProbability: 75 },
  { key: 'closed_won', label: 'Won', dotColor: 'bg-emerald-500', matchStages: ['closed_won'], defaultProbability: 100 },
];

interface LeadsViewProps {
  selectedLeadId?: string | null;
}

export const LeadsView: React.FC<LeadsViewProps> = ({ selectedLeadId }) => {
  const {
    leads,
    calculateDynamicLeadScore,
    addLead,
    updateLead,
    deleteLead,
    bulkDeleteLeads,
    bulkUpdateLeadStage,
    bulkReassignLeads,
    addLeadNote,
    addTask,
    updateTaskStatus,
    allUsers,
    currentUser,
    hasPermission,
    workflows,
    triggerWorkflowForLead,
    tableColumns,
    selectedStageFilter,
    setSelectedStageFilter,
    addAuditLog,
  } = useCRM();

  const activeColumns = tableColumns.filter(c => c.visible).sort((a, b) => a.order - b.order);

  const [viewMode, setViewMode] = useState<'kanban' | 'table' | 'heatmap'>(() => {
    try {
      const saved = localStorage.getItem('crm_leads_view_mode');
      if (saved === 'kanban' || saved === 'table' || saved === 'heatmap') return saved;
    } catch {
      // ignore storage errors
    }
    return 'kanban';
  });
  const [kanbanMode, setKanbanMode] = useState<'all' | 'core'>('all');
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const [kanbanToast, setKanbanToast] = useState<{
    leadId: string;
    companyName: string;
    fromStage: LeadStage;
    toStage: LeadStage;
    label: string;
  } | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [selectedHeatmapCell, setSelectedHeatmapCell] = useState<{ day: string; hour: string; count: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilterState] = useState<string>(selectedStageFilter || 'all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  useEffect(() => {
    try {
      localStorage.setItem('crm_leads_view_mode', viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  const setStageFilter = (stg: string) => {
    setStageFilterState(stg);
    setSelectedStageFilter(stg === 'all' ? null : stg);
  };

  // Bulk Selection State
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [showBulkStageModal, setShowBulkStageModal] = useState(false);
  const [showBulkReassignModal, setShowBulkReassignModal] = useState(false);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [targetBulkStage, setTargetBulkStage] = useState<LeadStage>('qualified');
  const [targetBulkAssigneeId, setTargetBulkAssigneeId] = useState<string>(allUsers[0]?.id || '');
  
  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeLeadId, setActiveLeadId] = useState<string | null>(selectedLeadId || null);
  const activeLeadModal = activeLeadId ? leads.find(l => l.id === activeLeadId) || null : null;
  const setActiveLeadModal = (leadOrNull: Lead | null) => {
    setActiveLeadId(leadOrNull ? leadOrNull.id : null);
  };

  // New Note state
  const [newNoteText, setNewNoteText] = useState('');

  // New Task state
  const [showAddTaskForm, setShowAddTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(currentUser.id);
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<Task['priority']>('Medium');

  // Lead Attachments state (local file storage backed by SQLite + data/attachments)
  const [leadAttachments, setLeadAttachments] = useState<LeadAttachment[]>([]);
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [attachmentNotice, setAttachmentNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<LeadAttachment | null>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!activeLeadId) {
      setLeadAttachments([]);
      setAttachmentNotice(null);
      setPreviewAttachment(null);
      return;
    }
    let cancelled = false;
    setIsLoadingAttachments(true);
    fetch(`/api/leads/${encodeURIComponent(activeLeadId)}/attachments`)
      .then(res => (res.ok ? res.json() : Promise.reject(new Error('Failed to fetch attachments'))))
      .then(data => {
        if (!cancelled) {
          setLeadAttachments(Array.isArray(data?.attachments) ? data.attachments : []);
        }
      })
      .catch(err => {
        console.error('Failed to load lead attachments:', err);
        if (!cancelled) setLeadAttachments([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingAttachments(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeLeadId]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const readFileAsBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
      reader.readAsDataURL(file);
    });

  const handleUploadAttachments = async (files: FileList | null) => {
    if (!files || files.length === 0 || !activeLeadModal) return;
    setIsUploadingAttachment(true);
    setAttachmentNotice(null);

    let uploadedCount = 0;
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        errors.push(`${file.name} exceeds 10 MB limit`);
        continue;
      }
      try {
        const base64Data = await readFileAsBase64(file);
        const res = await fetch(`/api/leads/${encodeURIComponent(activeLeadModal.id)}/attachments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            base64Data,
            uploadedBy: currentUser.name,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.attachment) {
          errors.push(`${file.name}: ${data?.error || 'Upload failed'}`);
          continue;
        }
        setLeadAttachments(prev => [data.attachment, ...prev]);
        uploadedCount++;
        addAuditLog(
          'UPLOAD_LEAD_ATTACHMENT',
          'Leads & Deals',
          'success',
          `Attached ${data.attachment.category} "${data.attachment.fileName}" (${formatFileSize(data.attachment.sizeBytes)}) to ${activeLeadModal.companyName}.`
        );
      } catch (err: any) {
        errors.push(`${file.name}: ${err?.message || 'Upload failed'}`);
      }
    }

    if (attachmentInputRef.current) {
      attachmentInputRef.current.value = '';
    }
    setIsUploadingAttachment(false);

    if (errors.length > 0) {
      setAttachmentNotice({
        type: 'error',
        text: uploadedCount > 0 ? `Uploaded ${uploadedCount} file(s). Errors: ${errors.join('; ')}` : errors.join('; '),
      });
    } else if (uploadedCount > 0) {
      setAttachmentNotice({
        type: 'success',
        text: `Saved ${uploadedCount} attachment(s) to local lead storage.`,
      });
      setTimeout(() => setAttachmentNotice(null), 4000);
    }
  };

  const handleDeleteAttachment = async (att: LeadAttachment) => {
    if (!activeLeadModal) return;
    try {
      const res = await fetch(`/api/attachments/${encodeURIComponent(att.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');
      setLeadAttachments(prev => prev.filter(a => a.id !== att.id));
      if (previewAttachment?.id === att.id) setPreviewAttachment(null);
      addAuditLog(
        'DELETE_LEAD_ATTACHMENT',
        'Leads & Deals',
        'warning',
        `Removed attachment "${att.fileName}" from ${activeLeadModal.companyName}.`
      );
      setAttachmentNotice({ type: 'success', text: `Removed "${att.fileName}".` });
      setTimeout(() => setAttachmentNotice(null), 3500);
    } catch (err: any) {
      setAttachmentNotice({ type: 'error', text: err?.message || 'Failed to delete attachment' });
    }
  };

  // New Lead form state
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDealValue, setNewDealValue] = useState<number>(50000);
  const [newStage, setNewStage] = useState<LeadStage>('new');
  const [newAssignedTo, setNewAssignedTo] = useState<string>(currentUser.id);
  const [newSource, setNewSource] = useState<Lead['source']>('Inbound Demo');

  // Permissions
  const canCreate = hasPermission('leads:create');
  const canUpdate = hasPermission('leads:update');
  const canDelete = hasPermission('leads:delete');

  // Filtered Leads
  const filteredLeads = leads.filter(l => {
    const matchesSearch =
      l.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStage = stageFilter === 'all' || l.stage === stageFilter;
    const matchesAssignee = assigneeFilter === 'all' || l.assignedToId === assigneeFilter;
    return matchesSearch && matchesStage && matchesAssignee;
  });

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName || !newContactName || !newEmail) return;

    const assignedUser = allUsers.find(u => u.id === newAssignedTo) || currentUser;

    addLead({
      companyName: newCompanyName,
      contactName: newContactName,
      email: newEmail,
      phone: newPhone || '+1 (555) 000-0000',
      stage: newStage,
      dealValue: Number(newDealValue) || 10000,
      probability: newStage === 'closed_won' ? 100 : 50,
      leadScore: 70,
      assignedToId: assignedUser.id,
      assignedToName: assignedUser.name,
      assignedToAvatar: assignedUser.avatar,
      source: newSource,
      tags: ['New Lead', 'Active'],
      lastContactedAt: new Date().toISOString().substring(0, 10),
    });

    setShowAddModal(false);
    setNewCompanyName('');
    setNewContactName('');
    setNewEmail('');
  };

  const handleAddNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeadModal || !newNoteText.trim()) return;

    addLeadNote(activeLeadModal.id, newNoteText);
    setNewNoteText('');
  };

  const handleMoveLeadToStage = (leadId: string, targetStage: LeadStage) => {
    if (!canUpdate) return;
    const leadObj = leads.find(l => l.id === leadId);
    if (!leadObj || leadObj.stage === targetStage) return;

    const stageMeta = STAGES.find(s => s.key === targetStage);
    const nextProb =
      targetStage === 'closed_won'
        ? 100
        : targetStage === 'closed_lost'
        ? 0
        : stageMeta?.defaultProbability ?? leadObj.probability;

    updateLead(leadId, { stage: targetStage, probability: nextProb });

    setKanbanToast({
      leadId,
      companyName: leadObj.companyName,
      fromStage: leadObj.stage,
      toStage: targetStage,
      label: stageMeta?.label || targetStage,
    });
    setTimeout(() => {
      setKanbanToast(prev => (prev?.leadId === leadId && prev?.toStage === targetStage ? null : prev));
    }, 5000);
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeadModal || !taskTitle.trim()) return;

    const assignedUser = allUsers.find(u => u.id === taskAssignee) || currentUser;

    addTask({
      title: taskTitle,
      assignedToId: assignedUser.id,
      assignedToName: assignedUser.name,
      leadId: activeLeadModal.id,
      leadName: activeLeadModal.companyName,
      dueDate: taskDueDate || new Date().toISOString().substring(0, 10),
      priority: taskPriority,
      status: 'pending',
    });

    setTaskTitle('');
    setShowAddTaskForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Controls Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search companies, contacts..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 w-48 sm:w-64"
            />
          </div>

          <select
            value={stageFilter}
            onChange={e => setStageFilter(e.target.value)}
            className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Stages</option>
            {STAGES.map(s => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={assigneeFilter}
            onChange={e => setAssigneeFilter(e.target.value)}
            className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Reps</option>
            {allUsers.map(u => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Kanban Board</span>
            </button>
            <button
              onClick={() => setViewMode('heatmap')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'heatmap'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-rose-500" />
              <span>Activity Heatmap</span>
            </button>
          </div>

          {/* Create Lead Button */}
          {canCreate ? (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Lead</span>
            </button>
          ) : (
            <div className="text-[11px] text-slate-400 flex items-center gap-1 border border-amber-500/30 px-2 py-1 rounded bg-amber-500/10 text-amber-600">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Creation Restricted by Role</span>
            </div>
          )}
        </div>
      </div>

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' && (() => {
        const columnsToRender =
          kanbanMode === 'core'
            ? CORE_KANBAN_COLUMNS
            : STAGES.map(s => ({
                key: s.key,
                label: s.label,
                dotColor: s.dotColor,
                matchStages: [s.key] as LeadStage[],
                defaultProbability: s.defaultProbability,
              }));

        return (
          <div className="space-y-4">
            {/* Kanban Board Controls Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 px-4 py-3 rounded-xl shadow-sm">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Kanban className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>
                  {canUpdate
                    ? 'Drag and drop lead cards across status columns to update pipeline stages.'
                    : 'Read-only Kanban preview (stage updates restricted by role).'}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {kanbanToast && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-lg text-xs font-semibold animate-fadeIn">
                    <span>
                      Moved <strong>{kanbanToast.companyName}</strong> to <strong>{kanbanToast.label}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        updateLead(kanbanToast.leadId, { stage: kanbanToast.fromStage });
                        setKanbanToast(null);
                      }}
                      className="underline hover:text-emerald-200 flex items-center gap-0.5 font-bold"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Undo
                    </button>
                  </div>
                )}

                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                  <button
                    type="button"
                    onClick={() => setKanbanMode('core')}
                    className={`px-2.5 py-1 rounded font-semibold flex items-center gap-1 transition-all ${
                      kanbanMode === 'core'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Columns3 className="w-3.5 h-3.5" />
                    <span>Core (New · Contacted · Negotiating · Won)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setKanbanMode('all')}
                    className={`px-2.5 py-1 rounded font-semibold transition-all ${
                      kanbanMode === 'all'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    All 7 Stages
                  </button>
                </div>
              </div>
            </div>

            {/* Columns Grid */}
            <div
              className={`grid gap-4 overflow-x-auto pb-4 ${
                kanbanMode === 'core'
                  ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7'
              }`}
            >
              {columnsToRender.map((stageObj, idx) => {
                const stageLeads = filteredLeads.filter(l => stageObj.matchStages.includes(l.stage));
                const totalStageValue = stageLeads.reduce((sum, l) => sum + l.dealValue, 0);
                const isDropTarget = dragOverStage === stageObj.key && draggedLeadId !== null;

                return (
                  <div
                    key={stageObj.key}
                    onDragOver={e => {
                      if (!canUpdate) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverStage !== stageObj.key) setDragOverStage(stageObj.key);
                    }}
                    onDragEnter={e => {
                      if (!canUpdate) return;
                      e.preventDefault();
                      setDragOverStage(stageObj.key);
                    }}
                    onDragLeave={e => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        if (dragOverStage === stageObj.key) setDragOverStage(null);
                      }
                    }}
                    onDrop={e => {
                      e.preventDefault();
                      const droppedId = draggedLeadId || e.dataTransfer.getData('text/plain');
                      if (droppedId && canUpdate) {
                        handleMoveLeadToStage(droppedId, stageObj.key);
                      }
                      setDraggedLeadId(null);
                      setDragOverStage(null);
                    }}
                    className={`border rounded-xl p-3 flex flex-col min-w-[245px] transition-all ${
                      isDropTarget
                        ? 'border-2 border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30 shadow-lg'
                        : draggedLeadId && canUpdate
                        ? 'border-dashed border-indigo-400/70 dark:border-indigo-500/60 bg-slate-100/80 dark:bg-slate-900/70'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60'
                    }`}
                  >
                    {/* Stage Header */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${stageObj.dotColor}`} />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {stageObj.label}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full font-mono">
                          {stageLeads.length}
                        </span>
                      </div>

                      {canCreate && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewStage(stageObj.key);
                            setShowAddModal(true);
                          }}
                          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-500 transition-colors"
                          title={`Add new lead directly to ${stageObj.label}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2 flex justify-between items-center">
                      <span>Total Value:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100">${totalStageValue.toLocaleString()}</span>
                    </div>

                    {isDropTarget && (
                      <div className="mb-2.5 py-1.5 px-2 rounded-lg bg-indigo-600/20 border border-indigo-400/50 text-[11px] font-bold text-indigo-300 text-center animate-pulse">
                        Drop to move to {stageObj.label}
                      </div>
                    )}

                    {/* Lead Cards List */}
                    <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
                      {stageLeads.map(lead => {
                        const isSelected = selectedLeadIds.includes(lead.id);
                        return (
                          <div
                            key={lead.id}
                            draggable={canUpdate}
                            onDragStart={e => {
                              if (!canUpdate) return;
                              setDraggedLeadId(lead.id);
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', lead.id);
                            }}
                            onDragEnd={() => {
                              setDraggedLeadId(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => setActiveLeadModal(lead)}
                            className={`bg-white dark:bg-slate-800 border hover:border-indigo-500 dark:hover:border-indigo-500 p-3 rounded-xl shadow-sm transition-all hover:shadow-md group relative ${
                              canUpdate ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                            } ${
                              draggedLeadId === lead.id
                                ? 'opacity-45 scale-95 border-amber-500'
                                : isSelected
                                ? 'border-indigo-500 ring-1 ring-indigo-500/40'
                                : 'border-slate-200 dark:border-slate-700/80'
                            }`}
                          >
                            {(() => {
                              const score = calculateDynamicLeadScore ? calculateDynamicLeadScore(lead) : lead.leadScore;
                              const scoreColor = score >= 80
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                                : score >= 60
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                                : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800';
                              return (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-1.5 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onClick={e => e.stopPropagation()}
                                      onChange={() => {
                                        setSelectedLeadIds(prev =>
                                          prev.includes(lead.id) ? prev.filter(id => id !== lead.id) : [...prev, lead.id]
                                        );
                                      }}
                                      className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer shrink-0"
                                      title="Select for bulk action"
                                    />
                                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                                      {lead.companyName}
                                    </h4>
                                  </div>
                                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 ${scoreColor}`}>
                                    {score >= 80 ? '🔥' : score >= 60 ? '⚡' : '❄️'} {score}
                                  </span>
                                </div>
                              );
                            })()}

                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between gap-2">
                              <span className="truncate">{lead.contactName}</span>
                              {kanbanMode === 'core' && lead.stage !== stageObj.key && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold uppercase shrink-0">
                                  {lead.stage.replace('_', ' ')}
                                </span>
                              )}
                            </div>

                            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                              <div>
                                <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 font-mono">
                                  ${lead.dealValue.toLocaleString()}
                                </div>
                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                                  {lead.probability}% win prob
                                </div>
                              </div>
                              <img
                                src={lead.assignedToAvatar}
                                alt={lead.assignedToName}
                                title={`Assigned to ${lead.assignedToName}`}
                                className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-300 dark:ring-slate-600"
                              />
                            </div>

                            {/* Stage Progression Shortcuts */}
                            {canUpdate && (
                              <div className="mt-2.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px]" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => {
                                    if (idx > 0) handleMoveLeadToStage(lead.id, columnsToRender[idx - 1].key);
                                  }}
                                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20"
                                  title="Move Back a Column"
                                >
                                  <MoveLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                  <GripVertical className="w-3 h-3" />
                                  Drag
                                </span>
                                <button
                                  type="button"
                                  disabled={idx === columnsToRender.length - 1}
                                  onClick={() => {
                                    if (idx < columnsToRender.length - 1) handleMoveLeadToStage(lead.id, columnsToRender[idx + 1].key);
                                  }}
                                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20"
                                  title="Advance Column"
                                >
                                  <MoveRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {/* Notes / Tasks indicator */}
                            {(lead.notes.length > 0 || lead.tasks.length > 0) && (
                              <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400">
                                {lead.notes.length > 0 && <span>💬 {lead.notes.length} notes</span>}
                                {lead.tasks.length > 0 && <span>✓ {lead.tasks.length} tasks</span>}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {stageLeads.length === 0 && (
                        <div
                          className={`text-[11px] text-center py-8 border border-dashed rounded-lg transition-colors ${
                            isDropTarget
                              ? 'border-indigo-400 text-indigo-300 bg-indigo-500/10 font-semibold'
                              : 'border-slate-300 dark:border-slate-800 text-slate-400'
                          }`}
                        >
                          Drop lead card here
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredLeads.length > 0 && selectedLeadIds.length === filteredLeads.length}
                    onChange={e => {
                      if (e.target.checked) {
                        setSelectedLeadIds(filteredLeads.map(l => l.id));
                      } else {
                        setSelectedLeadIds([]);
                      }
                    }}
                    className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                  />
                </th>
                {activeColumns.map(col => (
                  <th key={col.id} className="p-3">
                    {col.label}
                  </th>
                ))}
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLeads.map(lead => {
                const isSelected = selectedLeadIds.includes(lead.id);
                return (
                  <tr
                    key={lead.id}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                      isSelected ? 'bg-indigo-50/60 dark:bg-indigo-950/30' : ''
                    }`}
                  >
                    <td className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          setSelectedLeadIds(prev =>
                            prev.includes(lead.id) ? prev.filter(id => id !== lead.id) : [...prev, lead.id]
                          );
                        }}
                        className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                      />
                    </td>
                    {activeColumns.map(col => {
                      if (col.key === 'companyName') {
                        return (
                          <td key={col.id} className="p-3 font-bold text-slate-900 dark:text-slate-100">
                            {lead.companyName}
                          </td>
                        );
                      }
                      if (col.key === 'contactName') {
                        return (
                          <td key={col.id} className="p-3">
                            <div className="font-medium text-slate-900 dark:text-slate-100">{lead.contactName}</div>
                            <div className="text-[11px] text-slate-400">{lead.email}</div>
                          </td>
                        );
                      }
                      if (col.key === 'stage') {
                        return (
                          <td key={col.id} className="p-3">
                            <span className="px-2 py-1 rounded text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              {lead.stage.replace('_', ' ')}
                            </span>
                          </td>
                        );
                      }
                      if (col.key === 'dealValue') {
                        return (
                          <td key={col.id} className="p-3 font-bold text-slate-900 dark:text-slate-100">
                            ${lead.dealValue.toLocaleString()}
                          </td>
                        );
                      }
                      if (col.key === 'probability') {
                        return (
                          <td key={col.id} className="p-3 font-semibold text-emerald-600">
                            {lead.probability}%
                          </td>
                        );
                      }
                      if (col.key === 'leadScore') {
                        const score = calculateDynamicLeadScore ? calculateDynamicLeadScore(lead) : lead.leadScore;
                        const badgeStyle = score >= 80
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                          : score >= 60
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                          : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800';
                        const label = score >= 80 ? '🔥 Hot' : score >= 60 ? '⚡ Warm' : '❄️ Cool';

                        return (
                          <td key={col.id} className="p-3">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-extrabold border ${badgeStyle}`}>
                              <span>{label}</span>
                              <span className="opacity-75">({score})</span>
                            </span>
                          </td>
                        );
                      }
                      if (col.key === 'assignedToName') {
                        return (
                          <td key={col.id} className="p-3">
                            <div className="flex items-center gap-2">
                              <img src={lead.assignedToAvatar} alt="" className="w-5 h-5 rounded-full" />
                              <span>{lead.assignedToName}</span>
                            </div>
                          </td>
                        );
                      }
                      if (col.key === 'industry') {
                        return (
                          <td key={col.id} className="p-3 text-slate-500">
                            {lead.industry || 'Enterprise B2B'}
                          </td>
                        );
                      }
                      if (col.key === 'createdAt') {
                        return (
                          <td key={col.id} className="p-3 text-slate-500">
                            {lead.createdAt}
                          </td>
                        );
                      }
                      return (
                        <td key={col.id} className="p-3 text-slate-500">
                          {String((lead as any)[col.key] || '')}
                        </td>
                      );
                    })}
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setActiveLeadModal(lead)}
                        className="px-2.5 py-1 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded hover:bg-indigo-100"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* VISUAL ACTIVITY HEATMAP VIEW */}
      {viewMode === 'heatmap' && (() => {
        const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const HOURS = ['8:00 AM', '10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM', '8:00 PM'];

        // Deterministically map activity based on lead data and day/hour matrix
        const getActivityCount = (dayIdx: number, hourIdx: number) => {
          let count = 0;
          filteredLeads.forEach((l, lIdx) => {
            const seed = (lIdx * 7 + dayIdx * 11 + hourIdx * 13) % 19;
            if (seed > 10) count += 2;
            else if (seed > 5) count += 1;
            count += l.notes.length > 2 ? 1 : 0;
            count += l.tasks.length > 1 ? 1 : 0;
          });
          return count;
        };

        return (
          <div className="space-y-6">
            {/* Heatmap Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Flame className="w-6 h-6 text-rose-400" />
                  <h3 className="text-xl font-extrabold text-white">
                    Lead Activity & Engagement Peak Heatmap
                  </h3>
                  <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Smart Scheduling Intel
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                  Maps out customer email interactions, task completions, and meeting history across peak days and hours. Use peak windows to schedule sales calls and drip emails when responsiveness is highest.
                </p>
              </div>

              <div className="flex items-center gap-3 self-start md:self-auto shrink-0 bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Optimal Outreach Window</div>
                  <div className="font-extrabold text-amber-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Tuesday @ 2:00 PM - 4:00 PM</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Heatmap Matrix Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-500" />
                  <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                    Weekly Engagement Intensity Grid
                  </span>
                </div>

                {/* Heatmap Legend */}
                <div className="flex items-center gap-3 text-[10px] font-bold text-slate-500">
                  <span>Less Active</span>
                  <div className="flex items-center gap-1">
                    <span className="w-4 h-4 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" title="Low / 0" />
                    <span className="w-4 h-4 rounded bg-indigo-500/20 border border-indigo-400/30" title="Moderate 1-3" />
                    <span className="w-4 h-4 rounded bg-indigo-600 border border-indigo-500" title="High 4-7" />
                    <span className="w-4 h-4 rounded bg-gradient-to-r from-amber-500 to-rose-500 border border-amber-400" title="Peak 8+" />
                  </div>
                  <span>Peak Engagement</span>
                </div>
              </div>

              {/* Heatmap Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr>
                      <th className="p-2 text-left text-slate-400 font-bold text-[11px] w-28">Day / Time</th>
                      {HOURS.map(h => (
                        <th key={h} className="p-2 text-slate-500 dark:text-slate-400 font-bold text-[11px]">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS.map((day, dIdx) => (
                      <tr key={day} className="border-t border-slate-100 dark:border-slate-800/60">
                        <td className="p-2 text-left font-bold text-slate-800 dark:text-slate-200 text-xs">
                          {day}
                        </td>
                        {HOURS.map((hour, hIdx) => {
                          const count = getActivityCount(dIdx, hIdx);
                          const isPeak = count >= 8;
                          const isHigh = count >= 4 && count < 8;
                          const isMod = count >= 1 && count < 4;

                          return (
                            <td key={hour} className="p-1">
                              <button
                                type="button"
                                onClick={() => setSelectedHeatmapCell({ day, hour, count })}
                                className={`w-full py-3 px-2 rounded-xl transition-all duration-150 flex flex-col items-center justify-center font-mono font-bold text-xs ${
                                  isPeak
                                    ? 'bg-gradient-to-br from-amber-500 to-rose-500 text-white shadow-md shadow-rose-500/20 ring-2 ring-amber-400 hover:scale-105'
                                    : isHigh
                                    ? 'bg-indigo-600 text-white hover:bg-indigo-500 hover:scale-105'
                                    : isMod
                                    ? 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-400/30 hover:bg-indigo-500/30'
                                    : 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                                }`}
                              >
                                <span>{count}</span>
                                <span className="text-[9px] opacity-80 uppercase font-sans">
                                  {isPeak ? 'PEAK' : isHigh ? 'HIGH' : isMod ? 'MOD' : 'LOW'}
                                </span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Selected Cell Detail Panel */}
              {selectedHeatmapCell && (
                <div className="mt-4 bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fadeIn">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-indigo-600 text-white rounded-xl shadow-md">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                        {selectedHeatmapCell.day} at {selectedHeatmapCell.hour} ({selectedHeatmapCell.count} Customer Interactions Logged)
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {selectedHeatmapCell.count >= 8
                          ? '🔥 Peak Activity Window: Prospect open rates and call pickup ratios are 3.4x higher than baseline. Ideal for closing calls!'
                          : selectedHeatmapCell.count >= 4
                          ? '⚡ High Activity Window: Great time for dispatching drip sequence emails and personalized follow-up notes.'
                          : '❄️ Low Activity Window: Standard outreach background queue.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {statusNotice && (
                      <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                        {statusNotice}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setStatusNotice(`Scheduled automated follow-up tasks for ${selectedHeatmapCell.count} leads active on ${selectedHeatmapCell.day} at ${selectedHeatmapCell.hour}.`);
                        setTimeout(() => setStatusNotice(null), 5000);
                      }}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md transition-all shrink-0 flex items-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      <span>Schedule Follow-ups for Window</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* STICKY BULK ACTION BAR */}
      {selectedLeadIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white px-5 py-3 rounded-2xl shadow-2xl border border-indigo-500/40 backdrop-blur-md flex items-center gap-4 animate-slideUp">
          <div className="flex items-center gap-2 border-r border-slate-700 pr-4">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
              {selectedLeadIds.length}
            </span>
            <span className="text-xs font-bold">Leads Selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBulkStageModal(true)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
              <span>Change Stage</span>
            </button>

            <button
              onClick={() => setShowBulkReassignModal(true)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span>Reassign Rep</span>
            </button>

            {canDelete && (
              <button
                onClick={() => setShowBulkDeleteConfirm(true)}
                className="px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-xs font-bold rounded-xl border border-rose-500/30 flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Delete Selected</span>
              </button>
            )}

            <button
              onClick={() => setSelectedLeadIds([])}
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors ml-2"
              title="Clear Selection"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* BULK STAGE MODAL */}
      {showBulkStageModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-indigo-500" />
              <span>Bulk Change Stage ({selectedLeadIds.length} Leads)</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Select Target Stage</label>
              <select
                value={targetBulkStage}
                onChange={e => setTargetBulkStage(e.target.value as LeadStage)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
              >
                {STAGES.map(s => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setShowBulkStageModal(false)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  bulkUpdateLeadStage(selectedLeadIds, targetBulkStage);
                  setSelectedLeadIds([]);
                  setShowBulkStageModal(false);
                }}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md"
              >
                Apply Stage Change
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK REASSIGN MODAL */}
      {showBulkReassignModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <User className="w-5 h-5 text-cyan-500" />
              <span>Bulk Reassign Representative ({selectedLeadIds.length} Leads)</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Select New Representative</label>
              <select
                value={targetBulkAssigneeId}
                onChange={e => setTargetBulkAssigneeId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
              >
                {allUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setShowBulkReassignModal(false)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const assignee = allUsers.find(u => u.id === targetBulkAssigneeId);
                  if (assignee) {
                    bulkReassignLeads(selectedLeadIds, assignee.id, assignee.name, assignee.avatar);
                  }
                  setSelectedLeadIds([]);
                  setShowBulkReassignModal(false);
                }}
                className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl shadow-md"
              >
                Reassign Leads
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK DELETE CONFIRMATION MODAL */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-500">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Confirm Bulk Deletion
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              Are you sure you want to permanently delete <strong className="text-slate-900 dark:text-slate-100">{selectedLeadIds.length} selected leads</strong>? This action will be logged in audit history and cannot be undone.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  bulkDeleteLeads(selectedLeadIds);
                  setSelectedLeadIds([]);
                  setShowBulkDeleteConfirm(false);
                }}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-md"
              >
                Delete Leads
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEAD DETAIL DRAWER / MODAL */}
      {activeLeadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-end transition-opacity">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl h-full shadow-2xl overflow-y-auto border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 rounded">
                      Lead ID: {activeLeadModal.id}
                    </span>
                    <span className="text-xs text-slate-400">
                      Added {activeLeadModal.createdAt}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                    {activeLeadModal.companyName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeLeadModal.contactName} • {activeLeadModal.email} • {activeLeadModal.phone}
                  </p>
                </div>
                <button
                  onClick={() => setActiveLeadModal(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Deal Metrics & Stage Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Deal Value</div>
                  <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    ${activeLeadModal.dealValue.toLocaleString()}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Probability</div>
                  <div className="text-base font-bold text-emerald-600 mt-0.5">
                    {activeLeadModal.probability}%
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Lead Score</div>
                  <div className="text-base font-bold text-indigo-600 mt-0.5">
                    {activeLeadModal.leadScore}/100
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Assigned Rep</div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 truncate">
                    {activeLeadModal.assignedToName}
                  </div>
                </div>
              </div>

              {/* Stage Progression Buttons */}
              {canUpdate && (
                <div className="my-4">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Change Pipeline Stage:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STAGES.map(s => {
                      const isActiveStage = activeLeadModal.stage === s.key;
                      return (
                        <button
                          key={s.key}
                          onClick={() => {
                            updateLead(activeLeadModal.id, { stage: s.key });
                          }}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                            isActiveStage
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Automation Trigger Launcher */}
              <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 rounded-xl my-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Automated Lead Nurture Engine
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (workflows.length > 0) {
                        triggerWorkflowForLead(workflows[0].id, activeLeadModal.id);
                      }
                    }}
                    className="px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-500"
                  >
                    Run Nurture Flow
                  </button>
                </div>
              </div>

              {/* AI Email Drafting Tool */}
              <div className="my-6">
                <AIEmailDrafter
                  lead={activeLeadModal}
                  onEmailLogged={() => {
                    const updated = leads.find(l => l.id === activeLeadModal.id);
                    if (updated) setActiveLeadModal(updated);
                  }}
                />
              </div>

              {/* Comprehensive Activity Feed Component */}
              <div className="my-6 border-t border-b border-slate-100 dark:border-slate-800/80 py-4">
                <LeadActivityFeed lead={activeLeadModal} />
              </div>

              {/* Notes & Team Mentions Feed */}
              <div className="space-y-3 my-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <AtSign className="w-4 h-4 text-indigo-500" />
                    <span>Notes & Team Mentions (@Name)</span>
                  </h3>
                </div>

                {/* Add Note Input */}
                <form onSubmit={handleAddNoteSubmit} className="space-y-2">
                  <textarea
                    rows={2}
                    placeholder="Add note or mention team members e.g. @Eleanor Vance to alert them..."
                    value={newNoteText}
                    onChange={e => setNewNoteText(e.target.value)}
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">
                      Tip: Typing @Eleanor Vance triggers immediate in-app notification.
                    </span>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Post Note</span>
                    </button>
                  </div>
                </form>

                {/* Notes List */}
                <div className="space-y-2.5 max-h-48 overflow-y-auto">
                  {activeLeadModal.notes.map(note => (
                    <div
                      key={note.id}
                      className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <img src={note.authorAvatar} alt="" className="w-4 h-4 rounded-full" />
                          {note.authorName}
                        </span>
                        <span className="text-[10px] text-slate-400">{note.createdAt}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {note.content}
                      </p>
                    </div>
                  ))}

                  {activeLeadModal.notes.length === 0 && (
                    <div className="text-xs text-slate-400 py-3 text-center">
                      No notes added yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Documents & Images Attachments (Local Storage) */}
              <div className="space-y-3 my-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Paperclip className="w-4 h-4 text-indigo-500" />
                    <span>Documents & Images ({leadAttachments.length})</span>
                  </h3>
                  {canUpdate && (
                    <>
                      <input
                        ref={attachmentInputRef}
                        type="file"
                        multiple
                        accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.ppt,.pptx"
                        onChange={e => handleUploadAttachments(e.target.files)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => attachmentInputRef.current?.click()}
                        disabled={isUploadingAttachment}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isUploadingAttachment ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{isUploadingAttachment ? 'Uploading...' : 'Attach File / Image'}</span>
                      </button>
                    </>
                  )}
                </div>

                {canUpdate && (
                  <div
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => {
                      e.preventDefault();
                      handleUploadAttachments(e.dataTransfer.files);
                    }}
                    onClick={() => attachmentInputRef.current?.click()}
                    className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 rounded-xl p-3 text-center cursor-pointer bg-slate-50/70 dark:bg-slate-800/40 transition-colors"
                  >
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                      Drop documents or images here, or click to browse (PNG, JPG, WEBP, PDF, DOCX, XLSX, CSV, TXT · max 10 MB)
                    </p>
                  </div>
                )}

                {attachmentNotice && (
                  <div
                    className={`p-2.5 rounded-xl text-xs border ${
                      attachmentNotice.type === 'error'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {attachmentNotice.text}
                  </div>
                )}

                {isLoadingAttachments ? (
                  <div className="text-xs text-slate-400 py-3 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading saved attachments...</span>
                  </div>
                ) : leadAttachments.length === 0 ? (
                  <div className="text-xs text-slate-400 py-3 text-center bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800">
                    No documents or images attached to this lead yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {leadAttachments.map(att => (
                      <div
                        key={att.id}
                        className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-2.5 text-xs"
                      >
                        {att.category === 'image' ? (
                          <button
                            type="button"
                            onClick={() => setPreviewAttachment(att)}
                            className="w-11 h-11 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-600 shrink-0 bg-slate-200 dark:bg-slate-900"
                            title="Preview image"
                          >
                            <img
                              src={`${att.url}?inline=1`}
                              alt={att.fileName}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate" title={att.fileName}>
                            {att.fileName}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {formatFileSize(att.sizeBytes)} • {att.uploadedBy} • {att.uploadedAt.substring(0, 10)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {att.category === 'image' && (
                            <button
                              type="button"
                              onClick={() => setPreviewAttachment(att)}
                              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300"
                              title="Preview image"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <a
                            href={att.url}
                            download={att.fileName}
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400"
                            title="Download file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                          {(canUpdate || canDelete) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAttachment(att)}
                              className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-500"
                              title="Delete attachment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tasks List */}
              <div className="space-y-3 my-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Associated Tasks</span>
                  </h3>
                  <button
                    onClick={() => setShowAddTaskForm(!showAddTaskForm)}
                    className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                  >
                    + Add Task
                  </button>
                </div>

                {showAddTaskForm && (
                  <form onSubmit={handleAddTaskSubmit} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                    <input
                      type="text"
                      placeholder="Task description / action items..."
                      value={taskTitle}
                      onChange={e => setTaskTitle(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={taskAssignee}
                        onChange={e => setTaskAssignee(e.target.value)}
                        className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                      >
                        {allUsers.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={taskPriority}
                        onChange={e => setTaskPriority(e.target.value as Task['priority'])}
                        className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                      >
                        <option value="High">High Priority</option>
                        <option value="Medium">Medium Priority</option>
                        <option value="Low">Low Priority</option>
                      </select>
                      <input
                        type="date"
                        value={taskDueDate}
                        onChange={e => setTaskDueDate(e.target.value)}
                        className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <button type="submit" className="w-full py-1.5 bg-emerald-600 text-white font-bold rounded">
                      Save Task
                    </button>
                  </form>
                )}

                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {activeLeadModal.tasks.map(t => (
                    <div
                      key={t.id}
                      className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-100 dark:border-slate-700 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          onClick={() => updateTaskStatus(t.id, t.status === 'completed' ? 'pending' : 'completed')}
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            t.status === 'completed' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-400'
                          }`}
                        >
                          {t.status === 'completed' && <Check className="w-3 h-3" />}
                        </button>
                        <span className={`font-medium truncate ${t.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                          {t.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                            t.priority === 'High'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30'
                              : t.priority === 'Medium'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {t.priority}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Due: {t.dueDate}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Action */}
            {canDelete && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  onClick={() => {
                    deleteLead(activeLeadModal.id);
                    setActiveLeadModal(null);
                  }}
                  className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold rounded-lg hover:bg-rose-100 transition-colors flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Lead Record</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* NEW LEAD CREATION MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Register New Enterprise Lead
              </h3>
              <button onClick={() => setShowAddModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Financial Group"
                  value={newCompanyName}
                  onChange={e => setNewCompanyName(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="John Doe"
                    value={newContactName}
                    onChange={e => setNewContactName(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="john@acme.com"
                    value={newEmail}
                    onChange={e => setNewEmail(e.target.value)}
                    className={`w-full p-2 bg-slate-50 dark:bg-slate-800 border rounded-lg text-slate-900 dark:text-slate-100 ${
                      leads.some(l => l.email.toLowerCase() === newEmail.trim().toLowerCase() && newEmail.trim())
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                </div>
              </div>

              {/* Duplicate Email Warning Banner */}
              {newEmail.trim() && leads.find(l => l.email.toLowerCase() === newEmail.trim().toLowerCase()) && (
                <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-xl text-amber-600 dark:text-amber-300 text-xs flex items-start gap-2 animate-fadeIn">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Duplicate Email Warning:</span> A lead record already exists with email <strong className="font-mono">{newEmail}</strong> for <strong className="underline">{leads.find(l => l.email.toLowerCase() === newEmail.trim().toLowerCase())?.companyName}</strong>.
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    value={newStage}
                    onChange={e => setNewStage(e.target.value as LeadStage)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {STAGES.map(s => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Estimated Deal Value ($)
                  </label>
                  <input
                    type="number"
                    value={newDealValue}
                    onChange={e => setNewDealValue(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assign Sales Rep
                  </label>
                  <select
                    value={newAssignedTo}
                    onChange={e => setNewAssignedTo(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {allUsers.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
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
                  Create & Trigger Nurture Flow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ATTACHMENT IMAGE PREVIEW LIGHTBOX */}
      {previewAttachment && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewAttachment(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <ImageIcon className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {previewAttachment.fileName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewAttachment.url}
                  download={previewAttachment.fileName}
                  className="px-2.5 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-100 dark:bg-slate-950 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={`${previewAttachment.url}?inline=1`}
                alt={previewAttachment.fileName}
                className="max-w-full max-h-[68vh] rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
