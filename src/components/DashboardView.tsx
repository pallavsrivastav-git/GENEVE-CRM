import React, { useState, useEffect, useRef } from 'react';
import { toPng } from 'html-to-image';
import { useCRM } from '../context/CRMContext';
import {
  DollarSign,
  TrendingUp,
  Users,
  CheckCircle2,
  AlertCircle,
  GitBranch,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Clock,
  MessageSquare,
  ChevronRight,
  Sliders,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  LayoutGrid,
  PieChart,
  ListTodo,
  X,
  Check,
  Building2,
  Calendar,
  Trophy,
  Award,
  Target,
  Filter,
  Sparkles,
  ArrowRight,
  Medal,
  Camera,
  Loader2,
  Download,
  UserPlus,
  GripVertical,
  Save,
  FolderPlus,
  Trash2,
  Columns2,
  Maximize2,
  Layers,
  Bookmark,
  Edit3,
  Upload,
  FileJson,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Task, LeadStage } from '../types/crm';

interface DashboardViewProps {
  setActiveTab: (tab: string) => void;
  onSelectLead?: (leadId: string) => void;
}

export type KpiMetricId =
  | 'pipeline_value'
  | 'active_leads'
  | 'new_leads_week'
  | 'closed_won'
  | 'automated_nurtures';

export const KPI_METRIC_DEFINITIONS: { id: KpiMetricId; label: string; description: string }[] = [
  { id: 'pipeline_value', label: 'Total Pipeline Value', description: 'Cumulative dollar value across all pipeline deals' },
  { id: 'active_leads', label: 'Active Pipeline Leads', description: 'Open opportunities and average lead quality score' },
  { id: 'new_leads_week', label: 'New Leads This Week', description: 'Recent inbound leads added within the active period' },
  { id: 'closed_won', label: 'Closed Won Revenue', description: 'Booked revenue and quota attainment rate' },
  { id: 'automated_nurtures', label: 'Automated Nurtures', description: 'Active automation rules and automated actions' },
];

export interface DashboardWidgetConfig {
  id:
    | 'kpi_metrics'
    | 'sales_funnel'
    | 'team_leaderboard'
    | 'revenue_chart'
    | 'team_mentions'
    | 'recent_leads'
    | 'upcoming_tasks'
    | 'pending_tasks'
    | 'pipeline_distribution'
    | 'integrations_stack';
  title: string;
  description: string;
  visible: boolean;
  order: number;
  colSpan?: 6 | 12;
}

export interface SavedDashboardLayout {
  id: string;
  name: string;
  description: string;
  widgets: DashboardWidgetConfig[];
  enabledKpis: KpiMetricId[];
  isPreset?: boolean;
  updatedAt: string;
}

const DEFAULT_WIDGETS: DashboardWidgetConfig[] = [
  { id: 'kpi_metrics', title: 'Summary KPI Metrics', description: 'Pipeline value, active leads, won revenue, new leads this week, and automated nurtures', visible: true, order: 1, colSpan: 12 },
  { id: 'sales_funnel', title: 'Interactive Sales Funnel', description: 'Stage-by-stage pipeline conversion visualizer with segment filters', visible: true, order: 2, colSpan: 12 },
  { id: 'team_leaderboard', title: 'Team Sales Leaderboard', description: 'Gamified representative rankings, closed revenue, and activity volume', visible: true, order: 3, colSpan: 12 },
  { id: 'revenue_chart', title: 'Revenue Growth & Forecast', description: 'Monthly revenue trend vs target projection chart', visible: true, order: 4, colSpan: 6 },
  { id: 'team_mentions', title: 'Team Mentions & Alerts', description: 'Real-time @mention notifications and action alerts', visible: true, order: 5, colSpan: 6 },
  { id: 'recent_leads', title: 'Recent High-Value Leads', description: 'Top active sales opportunities and lead scores', visible: true, order: 6, colSpan: 6 },
  { id: 'upcoming_tasks', title: 'Pending Tasks Overview', description: 'Real-time task tracking, priority filters, due dates, and completion status across pipeline leads', visible: true, order: 7, colSpan: 6 },
  { id: 'pipeline_distribution', title: 'Sales Pipeline Distribution', description: 'Lead volume and stage breakdown visualizer', visible: true, order: 8, colSpan: 6 },
  { id: 'integrations_stack', title: 'Integrations & Stack Health', description: 'Marketing tools status and hosting edge cache hit ratio', visible: true, order: 9, colSpan: 6 },
];

const ALL_KPI_IDS: KpiMetricId[] = [
  'pipeline_value',
  'active_leads',
  'new_leads_week',
  'closed_won',
  'automated_nurtures',
];

const buildPresetWidgets = (visibleIds: DashboardWidgetConfig['id'][], spans?: Partial<Record<DashboardWidgetConfig['id'], 6 | 12>>): DashboardWidgetConfig[] => {
  const orderedIds = [
    ...visibleIds,
    ...DEFAULT_WIDGETS.map(w => w.id).filter(id => !visibleIds.includes(id)),
  ];
  return orderedIds.map((id, idx) => {
    const base = DEFAULT_WIDGETS.find(w => w.id === id)!;
    return {
      ...base,
      visible: visibleIds.includes(id),
      order: idx + 1,
      colSpan: spans?.[id] ?? base.colSpan ?? 12,
    };
  });
};

const DEFAULT_PRESET_LAYOUTS: SavedDashboardLayout[] = [
  {
    id: 'layout_executive',
    name: 'Executive Overview',
    description: 'Full 12-column command center with all KPIs, funnel, leaderboard, and forecasts',
    widgets: DEFAULT_WIDGETS,
    enabledKpis: ALL_KPI_IDS,
    isPreset: true,
    updatedAt: '2026-08-10',
  },
  {
    id: 'layout_sales_ops',
    name: 'Pipeline & Tasks Focus',
    description: 'Focused workflow pairing active deals, sales funnel, and pending tasks side-by-side',
    widgets: buildPresetWidgets(
      ['kpi_metrics', 'sales_funnel', 'recent_leads', 'upcoming_tasks', 'pipeline_distribution'],
      { kpi_metrics: 12, sales_funnel: 12, recent_leads: 6, upcoming_tasks: 6, pipeline_distribution: 12 }
    ),
    enabledKpis: ['pipeline_value', 'active_leads', 'new_leads_week', 'closed_won'],
    isPreset: true,
    updatedAt: '2026-08-10',
  },
  {
    id: 'layout_revenue_velocity',
    name: 'Revenue & Team Velocity',
    description: 'Revenue forecasting, rep leaderboard rankings, mentions, and stack health',
    widgets: buildPresetWidgets(
      ['kpi_metrics', 'revenue_chart', 'team_mentions', 'team_leaderboard', 'integrations_stack'],
      { kpi_metrics: 12, revenue_chart: 6, team_mentions: 6, team_leaderboard: 12, integrations_stack: 12 }
    ),
    enabledKpis: ['pipeline_value', 'closed_won', 'automated_nurtures'],
    isPreset: true,
    updatedAt: '2026-08-10',
  },
];

const revenueTrendData = [
  { month: 'Jan', revenue: 140000, target: 120000 },
  { month: 'Feb', revenue: 185000, target: 150000 },
  { month: 'Mar', revenue: 210000, target: 180000 },
  { month: 'Apr', revenue: 290000, target: 220000 },
  { month: 'May', revenue: 340000, target: 280000 },
  { month: 'Jun', revenue: 420000, target: 350000 },
  { month: 'Jul', revenue: 538000, target: 450000 },
];

const STAGE_COLORS: Record<LeadStage, { label: string; bg: string; text: string }> = {
  new: { label: 'New Lead', bg: 'bg-blue-500', text: 'text-blue-400' },
  contacted: { label: 'Contacted', bg: 'bg-cyan-500', text: 'text-cyan-400' },
  qualified: { label: 'Qualified', bg: 'bg-purple-500', text: 'text-purple-400' },
  proposal: { label: 'Proposal Sent', bg: 'bg-amber-500', text: 'text-amber-400' },
  negotiation: { label: 'Negotiation', bg: 'bg-orange-500', text: 'text-orange-400' },
  closed_won: { label: 'Closed Won', bg: 'bg-emerald-500', text: 'text-emerald-400' },
  closed_lost: { label: 'Closed Lost', bg: 'bg-rose-500', text: 'text-rose-400' },
};

export const DashboardView: React.FC<DashboardViewProps> = ({ setActiveTab, onSelectLead }) => {
  const {
    leads,
    notifications,
    workflows,
    integrations,
    currentUser,
    currentRole,
    cloudwaysStack,
    updateTaskStatus,
    allUsers,
    selectedStageFilter,
    setSelectedStageFilter,
    addAuditLog,
  } = useCRM();

  const [leaderboardSort, setLeaderboardSort] = useState<'revenue' | 'wonDeals' | 'activity'>('revenue');
  const dashboardRef = useRef<HTMLDivElement>(null);
  const layoutImportInputRef = useRef<HTMLInputElement>(null);
  const [isExportingPng, setIsExportingPng] = useState(false);

  const handleExportPngSnapshot = async () => {
    if (!dashboardRef.current) return;
    try {
      setIsExportingPng(true);
      const dataUrl = await toPng(dashboardRef.current, {
        quality: 0.95,
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `crm-dashboard-snapshot-${new Date().toISOString().substring(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      addAuditLog('EXPORT_DASHBOARD_PNG', 'Dashboard', 'success', `Exported dashboard PNG snapshot (${activeLayoutObj?.name || 'Custom'}).`);
    } catch (err) {
      console.error('Failed to export dashboard PNG snapshot:', err);
    } finally {
      setIsExportingPng(false);
    }
  };

  // Saved Custom Layouts & Active Layout State
  const [savedLayouts, setSavedLayouts] = useState<SavedDashboardLayout[]>(() => {
    try {
      const saved = localStorage.getItem('crm_dashboard_layouts_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_PRESET_LAYOUTS;
  });

  const [activeLayoutId, setActiveLayoutId] = useState<string>(() => {
    try {
      return localStorage.getItem('crm_dashboard_active_layout_v2') || 'layout_executive';
    } catch {
      return 'layout_executive';
    }
  });

  const [widgets, setWidgets] = useState<DashboardWidgetConfig[]>(() => {
    try {
      const saved = localStorage.getItem('crm_dashboard_widgets_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === DEFAULT_WIDGETS.length) {
          return parsed.map((w: DashboardWidgetConfig) => ({
            ...w,
            colSpan: w.colSpan ?? DEFAULT_WIDGETS.find(d => d.id === w.id)?.colSpan ?? 12,
          }));
        }
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_WIDGETS;
  });

  const [enabledKpis, setEnabledKpis] = useState<KpiMetricId[]>(() => {
    try {
      const saved = localStorage.getItem('crm_dashboard_kpis_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return ALL_KPI_IDS;
  });

  const [isEditGridMode, setIsEditGridMode] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<string | null>(null);
  const [hasUnsavedLayoutChanges, setHasUnsavedLayoutChanges] = useState(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [showSaveLayoutModal, setShowSaveLayoutModal] = useState(false);
  const [newLayoutName, setNewLayoutName] = useState('');
  const [newLayoutDescription, setNewLayoutDescription] = useState('');
  const [layoutFeedback, setLayoutFeedback] = useState<string | null>(null);
  const layoutHydratedRef = useRef(false);

  const activeLayoutObj = savedLayouts.find(l => l.id === activeLayoutId) || savedLayouts[0];

  // Hydrate custom layouts from SQLite backend
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/crm/state');
        if (!res.ok) return;
        const payload = await res.json();
        const s = payload?.state || {};
        if (cancelled) return;

        if (Array.isArray(s.dashboardLayouts) && s.dashboardLayouts.length > 0) {
          setSavedLayouts(s.dashboardLayouts);
          const targetId = typeof s.activeDashboardLayoutId === 'string' ? s.activeDashboardLayoutId : s.dashboardLayouts[0].id;
          const found = s.dashboardLayouts.find((l: SavedDashboardLayout) => l.id === targetId) || s.dashboardLayouts[0];
          setActiveLayoutId(found.id);
          if (Array.isArray(found.widgets)) setWidgets(found.widgets);
          if (Array.isArray(found.enabledKpis)) setEnabledKpis(found.enabledKpis);
        }
      } catch (e) {
        console.error('Failed to hydrate dashboard layouts:', e);
      } finally {
        if (!cancelled) layoutHydratedRef.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist widgets + enabled KPIs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('crm_dashboard_widgets_v1', JSON.stringify(widgets));
      localStorage.setItem('crm_dashboard_kpis_v2', JSON.stringify(enabledKpis));
    } catch (e) {
      console.error(e);
    }
  }, [widgets, enabledKpis]);

  // Persist layouts list & active layout ID to localStorage + SQLite
  useEffect(() => {
    try {
      localStorage.setItem('crm_dashboard_layouts_v2', JSON.stringify(savedLayouts));
      localStorage.setItem('crm_dashboard_active_layout_v2', activeLayoutId);
    } catch (e) {
      console.error(e);
    }

    if (!layoutHydratedRef.current) return;
    fetch('/api/crm/state/dashboardLayouts', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: savedLayouts }),
    }).catch(err => console.error('Failed to persist dashboard layouts:', err));

    fetch('/api/crm/state/activeDashboardLayoutId', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: activeLayoutId }),
    }).catch(err => console.error('Failed to persist active layout ID:', err));
  }, [savedLayouts, activeLayoutId]);

  const [taskPriorityFilter, setTaskPriorityFilter] = useState<'all' | 'High' | 'Medium' | 'Low'>('all');

  // Aggregate all tasks across all leads
  const allLeadTasks: Task[] = leads.flatMap(l => l.tasks || []);
  const pendingTasks = allLeadTasks.filter(t => t.status !== 'completed');
  const completedTasksCount = allLeadTasks.filter(t => t.status === 'completed').length;
  const urgentHighTasksCount = pendingTasks.filter(t => t.priority === 'High').length;
  const taskCompletionRate = Math.round((completedTasksCount / (allLeadTasks.length || 1)) * 100);

  // New Leads This Week calculation (leads created within last 14 days / current week window)
  const now = new Date();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const newLeadsThisWeek = leads.filter(l => {
    if (!l.createdAt) return false;
    const created = new Date(l.createdAt);
    return !isNaN(created.getTime()) && created >= fourteenDaysAgo;
  }).length;

  const totalPipelineValue = leads.reduce((sum, l) => sum + l.dealValue, 0);
  const totalWonValue = leads.filter(l => l.stage === 'closed_won').reduce((sum, l) => sum + l.dealValue, 0);
  const activeLeadsCount = leads.filter(l => l.stage !== 'closed_won' && l.stage !== 'closed_lost').length;
  const avgLeadScore = Math.round(leads.reduce((sum, l) => sum + l.leadScore, 0) / (leads.length || 1));

  const unreadAlerts = notifications.filter(n => !n.read);

  const showNotice = (msg: string) => {
    setLayoutFeedback(msg);
    setTimeout(() => setLayoutFeedback(null), 3500);
  };

  // Layout switcher & CRUD handlers
  const handleSelectLayout = (layoutId: string) => {
    const found = savedLayouts.find(l => l.id === layoutId);
    if (!found) return;
    setActiveLayoutId(found.id);
    setWidgets(
      found.widgets.map(w => ({
        ...w,
        colSpan: w.colSpan ?? DEFAULT_WIDGETS.find(d => d.id === w.id)?.colSpan ?? 12,
      }))
    );
    setEnabledKpis(found.enabledKpis.length > 0 ? found.enabledKpis : ALL_KPI_IDS);
    setHasUnsavedLayoutChanges(false);
    showNotice(`Switched dashboard to "${found.name}" layout.`);
  };

  const handleOpenSaveLayoutModal = () => {
    setNewLayoutName(activeLayoutObj && !activeLayoutObj.isPreset ? activeLayoutObj.name : '');
    setNewLayoutDescription(activeLayoutObj && !activeLayoutObj.isPreset ? activeLayoutObj.description : '');
    setShowSaveLayoutModal(true);
  };

  const handleUpdateCurrentCustomLayout = () => {
    if (!activeLayoutObj || activeLayoutObj.isPreset) {
      handleOpenSaveLayoutModal();
      return;
    }
    const today = new Date().toISOString().substring(0, 10);
    setSavedLayouts(prev =>
      prev.map(l =>
        l.id === activeLayoutObj.id
          ? { ...l, widgets: [...widgets], enabledKpis: [...enabledKpis], updatedAt: today }
          : l
      )
    );
    setHasUnsavedLayoutChanges(false);
    addAuditLog(
      'SAVE_DASHBOARD_LAYOUT',
      'Dashboard',
      'success',
      `Updated custom dashboard layout "${activeLayoutObj.name}" (${widgets.filter(w => w.visible).length} widgets, ${enabledKpis.length} KPIs).`
    );
    showNotice(`Saved changes to "${activeLayoutObj.name}".`);
  };

  const handleCreateCustomLayout = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLayoutName.trim();
    if (!trimmed) return;
    const today = new Date().toISOString().substring(0, 10);
    const created: SavedDashboardLayout = {
      id: `layout_custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: trimmed,
      description: newLayoutDescription.trim() || `${widgets.filter(w => w.visible).length} widgets & ${enabledKpis.length} KPI metrics`,
      widgets: [...widgets],
      enabledKpis: [...enabledKpis],
      isPreset: false,
      updatedAt: today,
    };
    setSavedLayouts(prev => [...prev, created]);
    setActiveLayoutId(created.id);
    setHasUnsavedLayoutChanges(false);
    setShowSaveLayoutModal(false);
    addAuditLog(
      'SAVE_DASHBOARD_LAYOUT',
      'Dashboard',
      'success',
      `Created custom dashboard layout "${created.name}" (${created.widgets.filter(w => w.visible).length} widgets, ${created.enabledKpis.length} KPIs).`
    );
    showNotice(`Created custom layout "${created.name}".`);
  };

  const handleDeleteCustomLayout = (layoutId: string) => {
    const target = savedLayouts.find(l => l.id === layoutId);
    if (!target || target.isPreset) return;
    const remaining = savedLayouts.filter(l => l.id !== layoutId);
    setSavedLayouts(remaining);
    if (activeLayoutId === layoutId && remaining.length > 0) {
      handleSelectLayout(remaining[0].id);
    }
    addAuditLog('DELETE_DASHBOARD_LAYOUT', 'Dashboard', 'warning', `Deleted custom dashboard layout "${target.name}".`);
    showNotice(`Removed custom layout "${target.name}".`);
  };

  const handleExportLayoutJson = () => {
    const layoutName = activeLayoutObj?.name || 'Custom Dashboard Layout';
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      exportedBy: currentUser.name,
      layout: {
        name: layoutName,
        description: activeLayoutObj?.description || 'Shared CRM dashboard grid layout',
        enabledKpis: [...enabledKpis],
        widgets: [...widgets].sort((a, b) => a.order - b.order),
      },
    };
    const slug = layoutName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dashboard-layout-${slug}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addAuditLog(
      'EXPORT_DASHBOARD_LAYOUT_JSON',
      'Dashboard',
      'success',
      `Exported dashboard layout "${layoutName}" as JSON for team sharing.`
    );
    showNotice(`Exported "${layoutName}" layout as JSON.`);
  };

  const handleImportLayoutJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawLayout = parsed?.layout && typeof parsed.layout === 'object' ? parsed.layout : parsed;

      if (!rawLayout || !Array.isArray(rawLayout.widgets)) {
        throw new Error('Invalid layout JSON: missing widgets array');
      }

      const validKpiSet = new Set<KpiMetricId>(ALL_KPI_IDS);
      const importedKpis: KpiMetricId[] = Array.isArray(rawLayout.enabledKpis)
        ? rawLayout.enabledKpis.filter((k: unknown): k is KpiMetricId => typeof k === 'string' && validKpiSet.has(k as KpiMetricId))
        : ALL_KPI_IDS;
      const finalKpis = importedKpis.length > 0 ? importedKpis : ALL_KPI_IDS;

      const defaultById = new Map(DEFAULT_WIDGETS.map(w => [w.id, w]));
      const seenWidgetIds = new Set<DashboardWidgetConfig['id']>();
      const importedWidgets: DashboardWidgetConfig[] = [];

      for (const item of rawLayout.widgets) {
        const base = item && typeof item.id === 'string' ? defaultById.get(item.id) : undefined;
        if (!base || seenWidgetIds.has(base.id)) continue;
        seenWidgetIds.add(base.id);
        importedWidgets.push({
          ...base,
          visible: typeof item.visible === 'boolean' ? item.visible : base.visible,
          order: importedWidgets.length + 1,
          colSpan: item.colSpan === 6 || item.colSpan === 12 ? item.colSpan : base.colSpan ?? 12,
        });
      }

      if (importedWidgets.length === 0) {
        throw new Error('Invalid layout JSON: no recognized dashboard widgets found');
      }

      for (const base of DEFAULT_WIDGETS) {
        if (!seenWidgetIds.has(base.id)) {
          importedWidgets.push({ ...base, visible: false, order: importedWidgets.length + 1 });
        }
      }

      const baseName =
        typeof rawLayout.name === 'string' && rawLayout.name.trim()
          ? rawLayout.name.trim().slice(0, 60)
          : file.name.replace(/\.json$/i, '') || 'Imported Layout';
      const today = new Date().toISOString().substring(0, 10);
      const importedLayout: SavedDashboardLayout = {
        id: `layout_imported_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: `${baseName} (Imported)`,
        description:
          typeof rawLayout.description === 'string' && rawLayout.description.trim()
            ? rawLayout.description.trim().slice(0, 140)
            : `Imported from ${file.name}`,
        widgets: importedWidgets,
        enabledKpis: finalKpis,
        isPreset: false,
        updatedAt: today,
      };

      setSavedLayouts(prev => [...prev, importedLayout]);
      setActiveLayoutId(importedLayout.id);
      setWidgets(importedWidgets);
      setEnabledKpis(finalKpis);
      setHasUnsavedLayoutChanges(false);

      addAuditLog(
        'IMPORT_DASHBOARD_LAYOUT_JSON',
        'Dashboard',
        'success',
        `Imported shared dashboard layout "${importedLayout.name}" from JSON (${importedWidgets.filter(w => w.visible).length} active widgets, ${finalKpis.length} KPIs).`
      );
      showNotice(`Imported & activated "${importedLayout.name}".`);
    } catch (err: any) {
      showNotice(err?.message || 'Invalid dashboard layout JSON file.');
    } finally {
      if (layoutImportInputRef.current) layoutImportInputRef.current.value = '';
    }
  };

  // Widget & KPI manipulation handlers
  const toggleKpiMetric = (metricId: KpiMetricId) => {
    setEnabledKpis(prev => {
      if (prev.includes(metricId)) {
        if (prev.length === 1) return prev; // Keep at least 1 metric visible
        return prev.filter(k => k !== metricId);
      }
      return [...prev, metricId];
    });
    setHasUnsavedLayoutChanges(true);
  };

  const toggleWidgetVisibility = (id: string) => {
    setWidgets(prev =>
      prev.map(w => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
    setHasUnsavedLayoutChanges(true);
  };

  const toggleWidgetColSpan = (id: string) => {
    setWidgets(prev =>
      prev.map(w => (w.id === id ? { ...w, colSpan: w.colSpan === 6 ? 12 : 6 } : w))
    );
    setHasUnsavedLayoutChanges(true);
  };

  const moveWidget = (index: number, direction: 'up' | 'down') => {
    const nextWidgets = [...widgets].sort((a, b) => a.order - b.order);
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= nextWidgets.length) return;

    const temp = nextWidgets[index];
    nextWidgets[index] = nextWidgets[targetIdx];
    nextWidgets[targetIdx] = temp;

    const reordered = nextWidgets.map((w, idx) => ({ ...w, order: idx + 1 }));
    setWidgets(reordered);
    setHasUnsavedLayoutChanges(true);
  };

  const reorderWidgetsById = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setWidgets(prev => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const fromIdx = sorted.findIndex(w => w.id === sourceId);
      const toIdx = sorted.findIndex(w => w.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = sorted.splice(fromIdx, 1);
      sorted.splice(toIdx, 0, moved);
      return sorted.map((w, idx) => ({ ...w, order: idx + 1 }));
    });
    setHasUnsavedLayoutChanges(true);
  };

  const resetWidgets = () => {
    setWidgets(DEFAULT_WIDGETS);
    setEnabledKpis(ALL_KPI_IDS);
    setActiveLayoutId('layout_executive');
    setHasUnsavedLayoutChanges(false);
    showNotice('Reset to Executive Overview default layout.');
  };

  // Sort widgets by order
  const orderedWidgets = [...widgets].sort((a, b) => a.order - b.order);
  const activeWidgets = orderedWidgets.filter(w => w.visible);

  const kpiGridColsClass =
    enabledKpis.length <= 1
      ? 'grid-cols-1'
      : enabledKpis.length === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : enabledKpis.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : enabledKpis.length === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5';

  // Render individual widget component based on ID
  const renderWidgetContent = (widgetId: DashboardWidgetConfig['id']) => {
    switch (widgetId) {
      case 'kpi_metrics':
        return (
          <div className="space-y-3">
            {isEditGridMode && (
              <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-indigo-50 dark:bg-slate-900/60 border border-indigo-200 dark:border-indigo-500/30 rounded-xl text-[11px]">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300 mr-1">Active KPI Cards:</span>
                {KPI_METRIC_DEFINITIONS.map(metric => {
                  const active = enabledKpis.includes(metric.id);
                  return (
                    <button
                      key={metric.id}
                      type="button"
                      onClick={() => toggleKpiMetric(metric.id)}
                      className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {active ? <Check className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{metric.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className={`grid ${kpiGridColsClass} gap-4`}>
              {enabledKpis.includes('pipeline_value') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                    <span>Total Pipeline Value</span>
                    <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 rounded-lg">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                    ${totalPipelineValue.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1 font-medium">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>+18.4% vs last month</span>
                  </div>
                </div>
              )}

              {enabledKpis.includes('active_leads') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                    <span>Active Pipeline Leads</span>
                    <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-lg">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                    {activeLeadsCount} Leads
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Avg Lead Quality Score: <span className="font-bold text-slate-800 dark:text-slate-200">{avgLeadScore}/100</span>
                  </div>
                </div>
              )}

              {enabledKpis.includes('new_leads_week') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                    <span>New Leads This Week</span>
                    <div className="p-2 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-lg">
                      <UserPlus className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                    {newLeadsThisWeek} New Leads
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1 font-medium">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Inbound pipeline velocity</span>
                  </div>
                </div>
              )}

              {enabledKpis.includes('closed_won') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                    <span>Closed Won Revenue</span>
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-lg">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
                    ${totalWonValue.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Target attainment: <span className="font-bold text-emerald-600">118%</span>
                  </div>
                </div>
              )}

              {enabledKpis.includes('automated_nurtures') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                    <span>Automated Nurtures</span>
                    <div className="p-2 bg-purple-50 dark:bg-purple-950/40 text-purple-600 rounded-lg">
                      <Zap className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                    {workflows.filter(w => w.active).length} Active Engine Rules
                  </div>
                  <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 font-medium">
                    472 Lead actions automated
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case 'sales_funnel': {
        const FUNNEL_STAGES: { key: LeadStage; label: string; bg: string; text: string; gradient: string }[] = [
          { key: 'new', label: 'New Lead', bg: 'bg-blue-500', text: 'text-blue-500', gradient: 'from-blue-600 via-indigo-600 to-cyan-500' },
          { key: 'contacted', label: 'Contacted', bg: 'bg-cyan-500', text: 'text-cyan-500', gradient: 'from-cyan-500 via-teal-500 to-indigo-500' },
          { key: 'qualified', label: 'Qualified', bg: 'bg-purple-500', text: 'text-purple-500', gradient: 'from-purple-600 via-violet-600 to-indigo-600' },
          { key: 'proposal', label: 'Proposal Sent', bg: 'bg-amber-500', text: 'text-amber-500', gradient: 'from-amber-500 via-orange-500 to-yellow-500' },
          { key: 'negotiation', label: 'Negotiation', bg: 'bg-orange-500', text: 'text-orange-500', gradient: 'from-orange-500 via-amber-600 to-rose-500' },
          { key: 'closed_won', label: 'Closed Won', bg: 'bg-emerald-500', text: 'text-emerald-500', gradient: 'from-emerald-500 via-teal-500 to-emerald-400' },
        ];

        const stageWeights: Record<LeadStage, number> = {
          new: 1,
          contacted: 2,
          qualified: 3,
          proposal: 4,
          negotiation: 5,
          closed_won: 6,
          closed_lost: 0,
        };

        const totalPool = leads.length || 1;

        const funnelData = FUNNEL_STAGES.map((stg, idx) => {
          const stageWeight = stageWeights[stg.key];
          const currentLeads = leads.filter(l => l.stage === stg.key);
          const currentVal = currentLeads.reduce((sum, l) => sum + l.dealValue, 0);

          const cumulative = leads.filter(l => {
            const w = stageWeights[l.stage];
            return w >= stageWeight;
          }).length;

          const prevCumulative = idx === 0 ? totalPool : leads.filter(l => stageWeights[l.stage] >= stageWeights[FUNNEL_STAGES[idx - 1].key]).length;

          const stepConversion = prevCumulative > 0 ? Math.round((cumulative / prevCumulative) * 100) : 0;
          const overallConversion = Math.round((cumulative / totalPool) * 100);
          const widthPercent = Math.max(18, Math.round((cumulative / totalPool) * 100));

          return {
            ...stg,
            currentCount: currentLeads.length,
            currentVal,
            cumulative,
            stepConversion,
            overallConversion,
            widthPercent,
          };
        });

        const handleFunnelSegmentClick = (stageKey: LeadStage) => {
          setSelectedStageFilter(stageKey);
          setActiveTab('leads');
        };

        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Filter className="w-5 h-5 text-indigo-500" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Interactive Sales Pipeline Funnel & Conversion Rates
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Click any stage segment below to jump directly into the pipeline filtered by that stage.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
                  Overall Win Conversion: <strong className="font-mono text-emerald-600">{funnelData[funnelData.length - 1].overallConversion}%</strong>
                </span>
              </div>
            </div>

            {/* Funnel Stage Visualizer Bars */}
            <div className="space-y-3.5">
              {funnelData.map((stg, idx) => (
                <div
                  key={stg.key}
                  onClick={() => handleFunnelSegmentClick(stg.key)}
                  className="group relative p-3 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 border border-slate-200/80 dark:border-slate-700/60 hover:border-indigo-400 dark:hover:border-indigo-500/80 rounded-xl cursor-pointer transition-all duration-200 shadow-xs"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center font-mono">
                        0{idx + 1}
                      </span>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {stg.label}
                        </span>
                        <span className="ml-2 text-[11px] text-slate-400">
                          ({stg.currentCount} active sitting, ${stg.currentVal.toLocaleString()})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      {idx > 0 && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Step Pass-through: <strong className="text-slate-800 dark:text-slate-200 font-mono">{stg.stepConversion}%</strong>
                        </span>
                      )}
                      <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                        Funnel Share: <strong className="font-mono">{stg.overallConversion}%</strong> ({stg.cumulative} leads)
                      </span>
                      <span className="hidden group-hover:inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/60 px-2 py-0.5 rounded-full">
                        Filter Leads <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Funnel Progress Bar with Tapered Width */}
                  <div className="w-full h-4 bg-slate-200/80 dark:bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-300/40 dark:border-slate-800">
                    <div
                      className={`h-full bg-gradient-to-r ${stg.gradient} rounded-full transition-all duration-700 shadow-inner group-hover:brightness-110`}
                      style={{ width: `${stg.widthPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'team_leaderboard': {
        const sortedReps = [...allUsers].map(usr => {
          const usrLeads = leads.filter(l => l.assignedToId === usr.id);
          const wonDeals = usrLeads.filter(l => l.stage === 'closed_won');
          const wonRevenue = wonDeals.reduce((sum, l) => sum + l.dealValue, 0);

          const notesCount = leads.flatMap(l => l.notes || []).filter(n => n.authorId === usr.id || n.authorName === usr.name).length;
          const tasksCount = leads.flatMap(l => l.tasks || []).filter(t => t.assignedToId === usr.id && t.status === 'completed').length;
          const activityVolume = notesCount + tasksCount;

          const quotaTarget = 150000;
          const quotaPercent = Math.min(100, Math.round((wonRevenue / quotaTarget) * 100));
          const gamifiedScore = Math.round((wonRevenue / 1000) * 10 + wonDeals.length * 100 + activityVolume * 15);

          return {
            user: usr,
            leadsCount: usrLeads.length,
            wonDealsCount: wonDeals.length,
            wonRevenue,
            notesCount,
            tasksCount,
            activityVolume,
            quotaTarget,
            quotaPercent,
            gamifiedScore,
          };
        }).sort((a, b) => {
          if (leaderboardSort === 'wonDeals') return b.wonDealsCount - a.wonDealsCount;
          if (leaderboardSort === 'activity') return b.activityVolume - a.activityVolume;
          return b.wonRevenue - a.wonRevenue;
        });

        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Team Leaderboard & Sales Gamification
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Top performers ranked by closed revenue, deal velocity, and logged activity volume.
                </p>
              </div>

              {/* Leaderboard Sort Filter */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto">
                <button
                  onClick={() => setLeaderboardSort('revenue')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    leaderboardSort === 'revenue'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  By Revenue
                </button>
                <button
                  onClick={() => setLeaderboardSort('wonDeals')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    leaderboardSort === 'wonDeals'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  By Closed Deals
                </button>
                <button
                  onClick={() => setLeaderboardSort('activity')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    leaderboardSort === 'activity'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  By Activity
                </button>
              </div>
            </div>

            {/* Rep Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {sortedReps.map((rep, rankIdx) => {
                const isTop1 = rankIdx === 0;
                const isTop2 = rankIdx === 1;
                const isTop3 = rankIdx === 2;

                return (
                  <div
                    key={rep.user.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                      isTop1
                        ? 'bg-amber-500/5 dark:bg-amber-500/10 border-amber-400/40 dark:border-amber-500/30 shadow-md'
                        : isTop2
                        ? 'bg-slate-100/60 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700'
                        : isTop3
                        ? 'bg-amber-900/5 dark:bg-amber-900/10 border-amber-800/30'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      {/* Rank Header */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5 font-extrabold text-xs">
                          {isTop1 ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center gap-1 shadow-xs">
                              <Trophy className="w-3 h-3" /> #1 Top Producer
                            </span>
                          ) : isTop2 ? (
                            <span className="px-2 py-0.5 rounded-full bg-slate-300 dark:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold flex items-center gap-1">
                              <Medal className="w-3 h-3 text-slate-400" /> #2 High Converter
                            </span>
                          ) : isTop3 ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-700/20 text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1 border border-amber-700/30">
                              <Award className="w-3 h-3" /> #3 Velocity Champ
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono">Rank #{rankIdx + 1}</span>
                          )}
                        </div>

                        <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full">
                          {rep.gamifiedScore} pts
                        </span>
                      </div>

                      {/* Rep Info */}
                      <div className="flex items-center gap-3">
                        <img
                          src={rep.user.avatar}
                          alt={rep.user.name}
                          className="w-10 h-10 rounded-full border-2 border-indigo-500/30 object-cover"
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {rep.user.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                            {rep.user.department}
                          </div>
                        </div>
                      </div>

                      {/* Quota & Closed Revenue */}
                      <div className="mt-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-500 dark:text-slate-400">Closed Won:</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                            ${rep.wonRevenue.toLocaleString()}
                          </span>
                        </div>

                        {/* Quota Progress Bar */}
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                            <span>$150k Quota Target</span>
                            <span className="font-bold text-slate-700 dark:text-slate-300">{rep.quotaPercent}%</span>
                          </div>
                          <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                              style={{ width: `${rep.quotaPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Activity Metrics */}
                    <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Deals: <strong className="text-slate-800 dark:text-slate-200">{rep.wonDealsCount}</strong></span>
                      <span>Activities: <strong className="text-indigo-600 dark:text-indigo-400">{rep.activityVolume}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'revenue_chart':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Revenue Growth & Forecast Trend
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Actual Closed Revenue vs Enterprise Monthly Target
                </p>
              </div>
              <button
                onClick={() => setActiveTab('analytics')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <span>Full Analytics</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueTrendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" tickFormatter={v => `$${v / 1000}k`} />
                  <Tooltip
                    formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Revenue']}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      case 'team_mentions':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-amber-500" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Team Mentions & Alerts
                  </h2>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/10 text-amber-600 rounded-full">
                  {unreadAlerts.length} Action Needed
                </span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {unreadAlerts.length === 0 ? (
                  <div className="text-xs text-slate-400 py-6 text-center">
                    All clear! No pending unread mentions.
                  </div>
                ) : (
                  unreadAlerts.map(n => (
                    <div
                      key={n.id}
                      onClick={() => setActiveTab('notifications')}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 hover:border-indigo-500/50 cursor-pointer transition-all text-xs"
                    >
                      <div className="flex items-center justify-between text-slate-900 dark:text-slate-100 font-semibold mb-1">
                        <span className="truncate flex items-center gap-1.5">
                          {n.actorAvatar && (
                            <img src={n.actorAvatar} alt="" className="w-4 h-4 rounded-full" />
                          )}
                          {n.title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px] line-clamp-2">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <button
              onClick={() => setActiveTab('notifications')}
              className="mt-4 w-full py-2 text-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg hover:bg-indigo-100 transition-colors"
            >
              Go to Notification Hub →
            </button>
          </div>
        );

      case 'recent_leads':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-500" />
                <span>High-Value Enterprise Opportunities</span>
              </h2>
              <button
                onClick={() => setActiveTab('leads')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View Full Pipeline
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {leads.slice(0, 4).map(lead => (
                <div
                  key={lead.id}
                  onClick={() => {
                    if (onSelectLead) onSelectLead(lead.id);
                    setActiveTab('leads');
                  }}
                  className="py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-lg cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center">
                      {lead.companyName.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {lead.companyName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <span>{lead.contactName}</span>
                        <span>•</span>
                        <span className="capitalize">{lead.stage.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      ${lead.dealValue.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-emerald-600 font-medium">
                      {lead.probability}% probability (Score: {lead.leadScore})
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'pending_tasks':
      case 'upcoming_tasks': {
        const displayPendingTasks = pendingTasks.filter(
          t => taskPriorityFilter === 'all' || t.priority === taskPriorityFilter
        );

        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            {/* Header & Status Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <ListTodo className="w-4.5 h-4.5 text-emerald-500" />
                  <span>Pending Tasks Overview</span>
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Action items and follow-up activities across your active sales pipeline
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg font-bold border border-amber-500/20">
                  ⚡ {urgentHighTasksCount} High Priority
                </span>
                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg font-bold border border-emerald-500/20">
                  {pendingTasks.length} Pending Total
                </span>
              </div>
            </div>

            {/* Task Completion Progress Bar */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 text-xs">
              <div className="flex-1 space-y-1">
                <div className="flex justify-between font-medium text-[11px] text-slate-600 dark:text-slate-300">
                  <span>Overall Team Task Completion</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{taskCompletionRate}%</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${taskCompletionRate}%` }}
                  />
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-slate-900 dark:text-slate-100">{completedTasksCount} / {allLeadTasks.length}</div>
                <div className="text-[10px] text-slate-400">Completed</div>
              </div>
            </div>

            {/* Priority Filter Tabs with Color Indicators */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {(['all', 'High', 'Medium', 'Low'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setTaskPriorityFilter(p)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors flex items-center gap-1.5 ${
                    taskPriorityFilter === p
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {p !== 'all' && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        p === 'High' ? 'bg-rose-500' : p === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                  <span>
                    {p === 'all' ? 'All' : p} {p !== 'all' && `(${pendingTasks.filter(t => t.priority === p).length})`}
                  </span>
                </button>
              ))}
            </div>

            {/* Tasks List */}
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {displayPendingTasks.length === 0 ? (
                <div className="text-xs text-slate-400 py-8 text-center bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                  No pending tasks matching priority "{taskPriorityFilter}".
                </div>
              ) : (
                displayPendingTasks.map(t => (
                  <div
                    key={t.id}
                    className={`p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60 border-l-4 flex items-center justify-between text-xs hover:border-slate-300 dark:hover:border-slate-600 transition-colors ${
                      t.priority === 'High'
                        ? 'border-l-rose-500'
                        : t.priority === 'Medium'
                        ? 'border-l-amber-500'
                        : 'border-l-emerald-500'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => updateTaskStatus(t.id, 'completed')}
                        className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-600 hover:border-emerald-500 hover:bg-emerald-500/20 flex items-center justify-center transition-all shrink-0 group"
                        title="Mark Task Complete"
                      >
                        <Check className="w-3 h-3 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                      <div>
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {t.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                          {t.leadName && (
                            <span className="font-medium text-indigo-600 dark:text-indigo-400">
                              Lead: {t.leadName}
                            </span>
                          )}
                          <span>Assigned: {t.assignedToName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded flex items-center gap-1 border ${
                          t.priority === 'High'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30'
                            : t.priority === 'Medium'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            t.priority === 'High'
                              ? 'bg-rose-500'
                              : t.priority === 'Medium'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        {t.priority}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1 bg-white dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {t.dueDate}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Navigation */}
            <div className="pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
              <span>Showing {displayPendingTasks.length} action items</span>
              <button
                onClick={() => setActiveTab('calendar')}
                className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1"
              >
                <span>View Full Team Calendar & Schedule</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      }

      case 'pipeline_distribution':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-purple-500" />
                <span>Sales Pipeline Stage Distribution</span>
              </h2>
              <button
                onClick={() => setActiveTab('leads')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Kanban View →
              </button>
            </div>

            <div className="space-y-3">
              {(Object.keys(STAGE_COLORS) as LeadStage[]).map(stg => {
                const stageLeads = leads.filter(l => l.stage === stg);
                const stageVal = stageLeads.reduce((sum, l) => sum + l.dealValue, 0);
                const percent = Math.round((stageLeads.length / (leads.length || 1)) * 100);

                return (
                  <div key={stg} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${STAGE_COLORS[stg].bg}`} />
                        {STAGE_COLORS[stg].label} ({stageLeads.length})
                      </span>
                      <span className="font-mono text-slate-500 dark:text-[#8E9299]">
                        ${stageVal.toLocaleString()} ({percent}%)
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${STAGE_COLORS[stg].bg} transition-all duration-500`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'integrations_stack':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Connected Marketing Platforms
                </span>
                <button
                  onClick={() => setActiveTab('integrations')}
                  className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                >
                  Hub ({integrations.filter(i => i.status === 'connected').length}/6)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3">
                {integrations.slice(0, 4).map(integ => (
                  <div
                    key={integ.id}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs flex items-center justify-between"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[90px]">
                      {integ.name}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        integ.status === 'connected' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Cloudways Stack Health
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  Optimal
                </span>
              </div>

              <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                <div className="flex justify-between">
                  <span>Varnish Edge Cache Hit:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {cloudwaysStack.varnishHitRatio}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Redis Object Cache:</span>
                  <span className="font-mono text-indigo-600 font-medium">
                    {cloudwaysStack.redisMemoryMB} MB
                  </span>
                </div>
              </div>

              <button
                onClick={() => setActiveTab('hosting')}
                className="mt-3 w-full py-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-lg transition-colors"
              >
                Cloudways Stack Config & Purge
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div ref={dashboardRef} className="space-y-6">
      {/* Welcome Banner & Widget Customizer Button */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold tracking-wider uppercase">
              <ShieldCheck className="w-4 h-4" />
              <span>{currentRole.name} Dashboard</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold mt-1 text-slate-100">
              Welcome back, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Enterprise CRM active with custom RBAC access, real-time lead mentions, customizable summary widgets, and Cloudways Lightning Stack acceleration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsEditGridMode(prev => !prev)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 shadow-sm border ${
                isEditGridMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/20'
                  : 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-slate-700'
              }`}
              title="Enable drag-and-drop grid editing directly on dashboard cards"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>{isEditGridMode ? 'Exit Grid Edit' : 'Drag & Drop Grid'}</span>
            </button>
            <button
              onClick={handleExportPngSnapshot}
              disabled={isExportingPng}
              className="px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 shadow-sm disabled:opacity-50"
              title="Export high-resolution PNG snapshot of dashboard layout and active widgets"
            >
              {isExportingPng ? (
                <>
                  <Loader2 className="w-4 h-4 text-emerald-300 animate-spin" />
                  <span>Generating PNG...</span>
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4 text-emerald-400" />
                  <span>Export PNG Snapshot</span>
                </>
              )}
            </button>
            <button
              onClick={() => setShowCustomizeModal(true)}
              className="px-3.5 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-500/40 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 shadow-sm"
              title="Select metrics, reorder widgets, resize grid columns, and save custom layouts"
            >
              <Sliders className="w-4 h-4 text-indigo-400" />
              <span>Customize Metrics & Widgets</span>
            </button>
            <button
              onClick={() => setActiveTab('leads')}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2"
            >
              <span>Manage Pipeline</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Ambient Glow */}
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Saved Custom Dashboard Layouts Strip */}
      <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-3.5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 mr-1">
            <Layers className="w-4 h-4 text-indigo-500" />
            <span>Saved Layouts:</span>
          </div>

          {savedLayouts.map(layout => {
            const isActive = layout.id === activeLayoutObj?.id;
            return (
              <div key={layout.id} className="inline-flex items-center group">
                <button
                  onClick={() => handleSelectLayout(layout.id)}
                  className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                    !layout.isPreset ? 'rounded-l-lg' : 'rounded-lg'
                  } ${
                    isActive
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                      : 'bg-slate-100 dark:bg-[#1A1D24] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2A2D35] hover:border-indigo-400'
                  }`}
                  title={layout.description}
                >
                  <Bookmark className="w-3 h-3" />
                  <span>{layout.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded ${isActive ? 'bg-black/25 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                    {layout.widgets.filter(w => w.visible).length}W · {layout.enabledKpis.length}M
                  </span>
                </button>
                {!layout.isPreset && (
                  <button
                    onClick={() => handleDeleteCustomLayout(layout.id)}
                    className={`px-2 py-1.5 rounded-r-lg border-y border-r text-xs transition-colors ${
                      isActive
                        ? 'bg-indigo-700 hover:bg-rose-600 text-indigo-100 hover:text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-[#1A1D24] hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border-slate-200 dark:border-[#2A2D35]'
                    }`}
                    title={`Delete custom layout "${layout.name}"`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {layoutFeedback && (
            <span className="text-[11px] font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
              {layoutFeedback}
            </span>
          )}
          {hasUnsavedLayoutChanges && (
            <span className="text-[11px] font-semibold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg">
              Unsaved Grid Changes
            </span>
          )}
          {activeLayoutObj && !activeLayoutObj.isPreset && hasUnsavedLayoutChanges && (
            <button
              onClick={handleUpdateCurrentCustomLayout}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>
          )}
          <input
            ref={layoutImportInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportLayoutJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExportLayoutJson}
            className="px-3 py-1.5 bg-slate-100 dark:bg-[#1A1D24] hover:bg-slate-200 dark:hover:bg-[#2A2D35] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#2A2D35] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
            title="Export active dashboard grid layout as a shareable JSON file"
          >
            <FileJson className="w-3.5 h-3.5 text-indigo-500" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => layoutImportInputRef.current?.click()}
            className="px-3 py-1.5 bg-slate-100 dark:bg-[#1A1D24] hover:bg-slate-200 dark:hover:bg-[#2A2D35] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#2A2D35] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
            title="Import a dashboard grid layout JSON file shared by a teammate"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-500" />
            <span>Import JSON</span>
          </button>
          <button
            onClick={handleOpenSaveLayoutModal}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Save As Custom Layout</span>
          </button>
        </div>
      </div>

      {/* Live Drag-and-Drop Grid Helper Banner */}
      {isEditGridMode && (
        <div className="p-3.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <GripVertical className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Drag-and-Drop Grid Active:</strong> Drag any card onto another card to swap positions, toggle <strong>Half (6 cols)</strong> / <strong>Full (12 cols)</strong> width, toggle KPI cards above, then click <strong>Save As Custom Layout</strong>.
            </span>
          </div>
          <button
            onClick={() => setIsEditGridMode(false)}
            className="px-3 py-1.5 bg-amber-500 text-slate-950 font-bold rounded-lg shrink-0 self-start sm:self-auto"
          >
            Finish Editing Grid
          </button>
        </div>
      )}

      {/* Save Custom Layout Modal */}
      {showSaveLayoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-slate-900 dark:text-[#E0E0E6]">
            <div className="p-5 border-b border-slate-200 dark:border-[#2A2D35] flex items-center justify-between bg-slate-50 dark:bg-[#1A1D24]/60">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-bold">Save Custom Dashboard Layout</h2>
              </div>
              <button
                onClick={() => setShowSaveLayoutModal(false)}
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-200 dark:hover:bg-[#2A2D35]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomLayout} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-800 dark:text-[#E0E0E6]">Layout Name *</label>
                <input
                  type="text"
                  required
                  value={newLayoutName}
                  onChange={e => setNewLayoutName(e.target.value)}
                  placeholder="e.g. Q3 Weekly Ops & Revenue"
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-800 dark:text-[#E0E0E6]">Description</label>
                <input
                  type="text"
                  value={newLayoutDescription}
                  onChange={e => setNewLayoutDescription(e.target.value)}
                  placeholder="Brief summary of included widgets & KPIs..."
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl space-y-1 text-[11px] text-slate-600 dark:text-[#8E9299]">
                <div><strong className="text-slate-900 dark:text-[#E0E0E6]">Included Widgets:</strong> {activeWidgets.length} active ({activeWidgets.map(w => w.title).join(', ')})</div>
                <div><strong className="text-slate-900 dark:text-[#E0E0E6]">Selected KPIs:</strong> {enabledKpis.length} metrics</div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-[#2A2D35]">
                <button
                  type="button"
                  onClick={() => setShowSaveLayoutModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-[#1A1D24] hover:bg-slate-200 dark:hover:bg-[#2A2D35] text-slate-700 dark:text-[#E0E0E6] rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Layout</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customize Metrics & Widgets Modal (Drag-and-drop + Width + KPI Metrics) */}
      {showCustomizeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-[#2A2D35] flex items-center justify-between bg-slate-50 dark:bg-[#1A1D24]/60">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6]">Customize Dashboard Metrics, Grid & Widgets</h2>
                  <p className="text-[11px] text-slate-500 dark:text-[#8E9299]">Drag rows to reorder, toggle KPI metrics, pick Half/Full column width, and save custom layouts</p>
                </div>
              </div>
              <button
                onClick={() => setShowCustomizeModal(false)}
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-200 dark:hover:bg-[#2A2D35]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[65vh] overflow-y-auto">
              {/* Individual KPI Metric Selector */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center justify-between">
                  <span>KPI Summary Metrics Combination ({enabledKpis.length}/{KPI_METRIC_DEFINITIONS.length} selected)</span>
                  <span className="text-[10px] text-slate-500 dark:text-[#8E9299]">Included when "Summary KPI Metrics" is visible</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {KPI_METRIC_DEFINITIONS.map(metric => {
                    const isEnabled = enabledKpis.includes(metric.id);
                    return (
                      <button
                        key={metric.id}
                        type="button"
                        onClick={() => toggleKpiMetric(metric.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                          isEnabled
                            ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-300 dark:border-indigo-500/40 text-slate-900 dark:text-[#E0E0E6]'
                            : 'bg-slate-50 dark:bg-[#1A1D24] border-slate-200 dark:border-[#2A2D35] text-slate-500 dark:text-[#8E9299] opacity-65'
                        }`}
                      >
                        <div className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 ${isEnabled ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-[#2A2D35]'}`}>
                          {isEnabled && <Check className="w-3 h-3" />}
                        </div>
                        <div>
                          <div className="text-xs font-bold">{metric.label}</div>
                          <div className="text-[10px] text-slate-500 dark:text-[#8E9299]">{metric.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Draggable Widget Rows */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-900 dark:text-[#E0E0E6]">
                  Dashboard Widgets (Drag handle to reorder or resize columns)
                </div>
                {orderedWidgets.map((w, idx) => (
                  <div
                    key={w.id}
                    draggable
                    onDragStart={e => {
                      setDraggedWidgetId(w.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={e => {
                      e.preventDefault();
                      if (dragOverWidgetId !== w.id) setDragOverWidgetId(w.id);
                    }}
                    onDrop={e => {
                      e.preventDefault();
                      if (draggedWidgetId) reorderWidgetsById(draggedWidgetId, w.id);
                      setDraggedWidgetId(null);
                      setDragOverWidgetId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedWidgetId(null);
                      setDragOverWidgetId(null);
                    }}
                    className={`p-3.5 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-3 cursor-grab active:cursor-grabbing ${
                      dragOverWidgetId === w.id && draggedWidgetId !== w.id
                        ? 'border-indigo-400 ring-2 ring-indigo-500/40 bg-indigo-50 dark:bg-indigo-950/30'
                        : w.visible
                        ? 'bg-slate-50 dark:bg-[#1A1D24] border-slate-200 dark:border-[#2A2D35]'
                        : 'bg-slate-100/60 dark:bg-[#14161C] border-slate-200/60 dark:border-[#2A2D35]/40 opacity-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <GripVertical className="w-4 h-4 text-slate-400 dark:text-[#8E9299] shrink-0" />
                      <span className="font-mono text-xs text-slate-500 dark:text-[#8E9299] font-bold">#{idx + 1}</span>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-[#E0E0E6]">{w.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-[#8E9299]">{w.description}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleWidgetColSpan(w.id)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-[#14161C] hover:bg-slate-100 dark:hover:bg-[#2A2D35] text-indigo-600 dark:text-indigo-300 border border-slate-200 dark:border-[#2A2D35] flex items-center gap-1"
                        title="Toggle grid column span (6 vs 12 columns)"
                      >
                        {w.colSpan === 6 ? (
                          <>
                            <Columns2 className="w-3.5 h-3.5" />
                            <span>Half (6/12)</span>
                          </>
                        ) : (
                          <>
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span>Full (12/12)</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWidgetVisibility(w.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                          w.visible
                            ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {w.visible ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Visible</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hidden</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveWidget(idx, 'up')}
                          className="p-1.5 rounded bg-white dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35] disabled:opacity-30"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedWidgets.length - 1}
                          onClick={() => moveWidget(idx, 'down')}
                          className="p-1.5 rounded bg-white dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35] disabled:opacity-30"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-[#14161C] border-t border-slate-200 dark:border-[#2A2D35] flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={resetWidgets}
                className="px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default Layout</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setShowCustomizeModal(false);
                    handleOpenSaveLayoutModal();
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Save as Custom Layout</span>
                </button>
                <button
                  onClick={() => setShowCustomizeModal(false)}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Render Active Dashboard Widgets in 12-Column Responsive Drag-and-Drop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {activeWidgets.map(widget => {
          const spanClass = widget.colSpan === 6 ? 'lg:col-span-6' : 'lg:col-span-12';
          const isDragOver = dragOverWidgetId === widget.id && draggedWidgetId !== widget.id;
          const isDragging = draggedWidgetId === widget.id;

          return (
            <div
              key={widget.id}
              draggable={isEditGridMode}
              onDragStart={e => {
                if (!isEditGridMode) return;
                setDraggedWidgetId(widget.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', widget.id);
              }}
              onDragOver={e => {
                if (!isEditGridMode) return;
                e.preventDefault();
                if (dragOverWidgetId !== widget.id) setDragOverWidgetId(widget.id);
              }}
              onDragLeave={() => {
                if (dragOverWidgetId === widget.id) setDragOverWidgetId(null);
              }}
              onDrop={e => {
                if (!isEditGridMode) return;
                e.preventDefault();
                const sourceId = draggedWidgetId || e.dataTransfer.getData('text/plain');
                if (sourceId) reorderWidgetsById(sourceId, widget.id);
                setDraggedWidgetId(null);
                setDragOverWidgetId(null);
              }}
              onDragEnd={() => {
                setDraggedWidgetId(null);
                setDragOverWidgetId(null);
              }}
              className={`${spanClass} animate-fadeIn transition-all ${
                isEditGridMode
                  ? `rounded-2xl p-2 border-2 ${
                      isDragOver
                        ? 'border-indigo-400 bg-indigo-500/10 ring-2 ring-indigo-500/40'
                        : isDragging
                        ? 'opacity-50 border-dashed border-amber-400'
                        : 'border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500/60 bg-slate-100/60 dark:bg-slate-900/20'
                    }`
                  : ''
              }`}
            >
              {isEditGridMode && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 mb-2 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-[11px] cursor-grab active:cursor-grabbing shadow-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                    <GripVertical className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span>{widget.title}</span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      ({widget.colSpan === 6 ? '6 cols' : '12 cols'})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleWidgetColSpan(widget.id)}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 text-indigo-600 dark:text-indigo-300 hover:text-white font-semibold flex items-center gap-1 transition-colors"
                      title="Toggle Half Width (6 cols) vs Full Width (12 cols)"
                    >
                      {widget.colSpan === 6 ? (
                        <>
                          <Maximize2 className="w-3 h-3" />
                          <span>Full</span>
                        </>
                      ) : (
                        <>
                          <Columns2 className="w-3 h-3" />
                          <span>Half</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWidgetVisibility(widget.id)}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-rose-600 text-rose-600 dark:text-rose-300 hover:text-white font-semibold flex items-center gap-1 transition-colors"
                      title="Hide widget from this layout"
                    >
                      <EyeOff className="w-3 h-3" />
                      <span>Hide</span>
                    </button>
                  </div>
                </div>
              )}

              {renderWidgetContent(widget.id)}
            </div>
          );
        })}
      </div>
    </div>
  );
};
