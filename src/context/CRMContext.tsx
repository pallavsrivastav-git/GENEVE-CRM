import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import {
  UserProfile,
  RoleDefinition,
  Lead,
  LeadStage,
  LeadNote,
  Task,
  NotificationItem,
  Workflow,
  WorkflowExecutionLog,
  Integration,
  SyncedEmail,
  AuditLog,
  CloudwaysStackMetrics,
  TableColumnConfig,
  SystemContentConfig,
  ComponentConfig,
  AutomatedRule,
  LeadAssignmentRule,
} from '../types/crm';
import {
  SYSTEM_PERMISSIONS,
  INITIAL_ROLES,
  INITIAL_USERS,
  INITIAL_LEADS,
  INITIAL_NOTIFICATIONS,
  INITIAL_WORKFLOWS,
  INITIAL_EXECUTION_LOGS,
  INITIAL_INTEGRATIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CLOUDWAYS_STACK,
  INITIAL_TABLE_COLUMNS,
  INITIAL_SYSTEM_CONTENT,
  INITIAL_COMPONENTS,
} from '../data/initialData';

let uniqueIdSequence = 0;
const createUniqueId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${++uniqueIdSequence}_${Math.random().toString(36).substring(2, 6)}`;

const ensureUniqueIds = <T extends { id: string }>(items: T[], prefix: string): T[] => {
  const seen = new Set<string>();
  return items.map(item => {
    if (!item.id || seen.has(item.id)) {
      const nextId = createUniqueId(prefix);
      seen.add(nextId);
      return { ...item, id: nextId };
    }
    seen.add(item.id);
    return item;
  });
};

const normalizeTaskPriority = (priority?: string): Task['priority'] => {
  const p = String(priority || '').toLowerCase();
  if (p === 'high' || p === 'urgent') return 'High';
  if (p === 'low') return 'Low';
  return 'Medium';
};

interface CRMContextType {
  // User & Auth
  currentUser: UserProfile;
  currentRole: RoleDefinition;
  allUsers: UserProfile[];
  switchUser: (userId: string) => void;
  hasPermission: (permissionId: string) => boolean;
  inviteUser: (userData: { name: string; email: string; roleId: string; department: string }) => { user: UserProfile; inviteLink: string };
  updateUserRole: (userId: string, newRoleId: string) => void;
  updateUserStatus: (userId: string, status: UserProfile['status']) => void;
  resendInvitation: (userId: string) => { inviteLink: string };
  deleteUser: (userId: string) => void;

  // Leads & Pipeline
  leads: Lead[];
  calculateDynamicLeadScore: (lead: Lead) => number;
  addLead: (leadData: Omit<Lead, 'id' | 'createdAt' | 'notes' | 'tasks'>) => void;
  updateLead: (leadId: string, updates: Partial<Lead>) => void;
  deleteLead: (leadId: string) => void;
  bulkDeleteLeads: (leadIds: string[]) => void;
  bulkUpdateLeadStage: (leadIds: string[], newStage: LeadStage) => void;
  bulkReassignLeads: (leadIds: string[], newAssigneeId: string, newAssigneeName: string, newAssigneeAvatar: string) => void;
  addLeadNote: (leadId: string, content: string) => void;
  addTask: (taskData: Omit<Task, 'id' | 'createdAt'>) => void;
  updateTaskStatus: (taskId: string, status: Task['status']) => void;

  // Notifications & Push
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  clearNotifications: () => void;
  browserPushEnabled: boolean;
  setBrowserPushEnabled: (enabled: boolean) => void;
  requestBrowserPushPermission: () => Promise<boolean>;
  sendBrowserPushNotification: (title: string, options?: { body?: string; tag?: string }) => void;

  // Automated Conditional Rules
  automatedRules: AutomatedRule[];
  addAutomatedRule: (rule: Omit<AutomatedRule, 'id' | 'executionsCount' | 'createdAt'>) => void;
  toggleAutomatedRule: (ruleId: string) => void;
  deleteAutomatedRule: (ruleId: string) => void;

  // Lead Routing & Auto-Assignment Engine
  leadAssignmentRules: LeadAssignmentRule[];
  addLeadAssignmentRule: (rule: Omit<LeadAssignmentRule, 'id' | 'matchedLeadsCount' | 'createdAt'>) => void;
  toggleLeadAssignmentRule: (ruleId: string) => void;
  deleteLeadAssignmentRule: (ruleId: string) => void;
  selectedStageFilter: string | null;
  setSelectedStageFilter: (stage: string | null) => void;

  // RBAC Roles & Security
  roles: RoleDefinition[];
  addCustomRole: (role: Omit<RoleDefinition, 'id'>) => void;
  updateRole: (roleId: string, updates: Partial<RoleDefinition>) => void;
  deleteRole: (roleId: string) => void;
  ipWhitelist: string[];
  addIpToWhitelist: (ip: string) => void;
  removeIpFromWhitelist: (ip: string) => void;
  mfaEnforced: boolean;
  setMfaEnforced: React.Dispatch<React.SetStateAction<boolean>>;
  auditLogs: AuditLog[];
  addAuditLog: (action: string, module: AuditLog['module'], status: AuditLog['status'], details: string) => void;

  // Workflows
  workflows: Workflow[];
  workflowLogs: WorkflowExecutionLog[];
  addWorkflow: (wf: Omit<Workflow, 'id' | 'totalExecutions' | 'successRate'>) => void;
  toggleWorkflow: (wfId: string) => void;
  triggerWorkflowForLead: (wfId: string, leadId: string) => void;

  // Integrations & Email Sync
  integrations: Integration[];
  updateIntegration: (id: string, updates: Partial<Integration>) => void;
  syncIntegration: (id: string) => void;
  syncedEmails: SyncedEmail[];
  autoEmailSyncEnabled: boolean;
  toggleAutoEmailSync: () => void;
  triggerManualEmailSync: () => Promise<number>;
  attachEmailToLeadNote: (emailId: string, targetLeadId?: string) => void;
  lastEmailSyncMessage: string | null;
  sendRealEmail: (params: { to: string; subject: string; text: string }) => Promise<{ sent: boolean; messageId?: string; provider?: string; error?: string }>;

  // Cloudways Lightning Stack
  cloudwaysStack: CloudwaysStackMetrics;
  purgeVarnishCache: () => void;
  flushRedisCache: () => void;
  restartService: (serviceName: keyof CloudwaysStackMetrics['services']) => void;
  toggleCdn: () => void;

  // Theme Customization (Sophisticated Dark vs Clean Light)
  themeMode: 'dark' | 'light';
  setThemeMode: (mode: 'dark' | 'light') => void;
  accentColor: string;
  setAccentColor: (color: string) => void;

  // Admin Application Customizer & Component / Column Editor
  tableColumns: TableColumnConfig[];
  updateTableColumn: (colId: string, updates: Partial<TableColumnConfig>) => void;
  reorderTableColumns: (columns: TableColumnConfig[]) => void;
  systemContent: SystemContentConfig;
  updateSystemContent: (updates: Partial<SystemContentConfig>) => void;
  componentsConfig: ComponentConfig[];
  toggleComponent: (compId: string) => void;
  resetAppCustomizations: () => void;
}

const CRMContext = createContext<CRMContextType | undefined>(undefined);

export const CRMProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<UserProfile[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<UserProfile>(INITIAL_USERS[0]); // Eleanor Vance (Super Admin)
  const [roles, setRoles] = useState<RoleDefinition[]>(INITIAL_ROLES);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [workflows, setWorkflows] = useState<Workflow[]>(INITIAL_WORKFLOWS);
  const [workflowLogs, setWorkflowLogs] = useState<WorkflowExecutionLog[]>(INITIAL_EXECUTION_LOGS);
  const [integrations, setIntegrations] = useState<Integration[]>(INITIAL_INTEGRATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [cloudwaysStack, setCloudwaysStack] = useState<CloudwaysStackMetrics>(INITIAL_CLOUDWAYS_STACK);
  const [ipWhitelist, setIpWhitelist] = useState<string[]>(['192.168.1.100', '192.168.1.105', '192.168.1.112', '10.0.4.0/24']);
  const [mfaEnforced, setMfaEnforced] = useState<boolean>(true);

  // Automated Conditional Rules Initial Data
  const [automatedRules, setAutomatedRules] = useState<AutomatedRule[]>([
    {
      id: 'rule_1',
      name: 'Closed Won Celebration & Onboarding Email',
      description: 'Automatically trigger high-priority celebration notification and send onboarding email sequence when deal closes.',
      triggerType: 'stage_change',
      triggerValue: 'closed_won',
      actionType: 'send_email',
      actionConfig: {
        emailSubject: 'Welcome to Cloudways Enterprise! Onboarding & Next Steps',
        emailBody: 'Dear Partner, welcome aboard! We are thrilled to partner with your team.',
      },
      active: true,
      executionsCount: 14,
      lastRunAt: '2026-07-30 14:22',
      createdAt: '2026-06-01',
    },
    {
      id: 'rule_2',
      name: 'High Score Lead AE Auto-Assignment',
      description: 'Assign incoming leads with propensity score > 80 directly to Senior Enterprise Representative.',
      triggerType: 'score_above',
      triggerValue: 80,
      actionType: 'assign_task',
      actionConfig: {
        taskTitle: 'VIP High-Score Outreach within 2 Hours',
        taskAssigneeId: 'usr_1',
        taskAssigneeName: 'Eleanor Vance',
      },
      active: true,
      executionsCount: 29,
      lastRunAt: '2026-07-31 09:15',
      createdAt: '2026-06-15',
    },
    {
      id: 'rule_3',
      name: 'Enterprise $100k+ Deal Executive Alert',
      description: 'Notify Executive leadership and Slack channel whenever a deal above $100,000 reaches proposal stage.',
      triggerType: 'deal_value_above',
      triggerValue: 100000,
      actionType: 'notify_team',
      actionConfig: {
        notifyMessage: 'High-Value Enterprise Deal Alert! Opportunity exceeding $100,000 active.',
      },
      active: true,
      executionsCount: 8,
      lastRunAt: '2026-07-28 16:45',
      createdAt: '2026-07-01',
    },
  ]);

  // Lead Routing & Auto-Assignment Engine State
  const [leadAssignmentRules, setLeadAssignmentRules] = useState<LeadAssignmentRule[]>([
    {
      id: 'assign_rule_1',
      name: 'High Propensity Score AE Route',
      description: 'Automatically route leads with lead quality score >= 80 to Senior Enterprise Representative Eleanor Vance.',
      conditionType: 'score_above',
      conditionValue: 80,
      assignToUserId: 'usr_1',
      assignToUserName: 'Eleanor Vance',
      assignToUserAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
      active: true,
      priority: 1,
      matchedLeadsCount: 18,
      createdAt: '2026-06-01',
    },
    {
      id: 'assign_rule_2',
      name: 'Enterprise $100k+ Opportunity Route',
      description: 'Automatically route opportunities over $100,000 to VP of Sales Marcus Thorne.',
      conditionType: 'deal_value_above',
      conditionValue: 100000,
      assignToUserId: 'usr_2',
      assignToUserName: 'Marcus Thorne',
      assignToUserAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
      active: true,
      priority: 2,
      matchedLeadsCount: 12,
      createdAt: '2026-06-10',
    },
    {
      id: 'assign_rule_3',
      name: 'Inbound Demo Technical Sales Route',
      description: 'Route all leads originating from Inbound Demo requests to Technical Solutions Architect Sophia Martinez.',
      conditionType: 'source_is',
      conditionValue: 'Inbound Demo',
      assignToUserId: 'usr_3',
      assignToUserName: 'Sophia Martinez',
      assignToUserAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80',
      active: true,
      priority: 3,
      matchedLeadsCount: 25,
      createdAt: '2026-06-15',
    },
  ]);

  const [selectedStageFilter, setSelectedStageFilter] = useState<string | null>(null);

  const addLeadAssignmentRule = (rule: Omit<LeadAssignmentRule, 'id' | 'matchedLeadsCount' | 'createdAt'>) => {
    const newRule: LeadAssignmentRule = {
      ...rule,
      id: createUniqueId('assign_rule'),
      matchedLeadsCount: 0,
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setLeadAssignmentRules(prev => [...prev, newRule]);
    addAuditLog('CREATE_ASSIGNMENT_RULE', 'Workflows', 'success', `Created automated lead routing rule "${newRule.name}".`);
  };

  const toggleLeadAssignmentRule = (ruleId: string) => {
    const target = leadAssignmentRules.find(r => r.id === ruleId);
    setLeadAssignmentRules(prev => prev.map(r => r.id === ruleId ? { ...r, active: !r.active } : r));
    if (target) {
      addAuditLog('TOGGLE_ASSIGNMENT_RULE', 'Workflows', 'success', `${target.active ? 'Paused' : 'Activated'} lead routing rule "${target.name}".`);
    }
  };

  const deleteLeadAssignmentRule = (ruleId: string) => {
    const target = leadAssignmentRules.find(r => r.id === ruleId);
    setLeadAssignmentRules(prev => prev.filter(r => r.id !== ruleId));
    if (target) {
      addAuditLog('DELETE_ASSIGNMENT_RULE', 'Workflows', 'warning', `Deleted lead routing rule "${target.name}".`);
    }
  };

  // Browser Push Notification State
  const [browserPushEnabled, setBrowserPushEnabledState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('crm_browser_push') === 'true';
    } catch (e) {
      return false;
    }
  });

  const setBrowserPushEnabled = (enabled: boolean) => {
    setBrowserPushEnabledState(enabled);
    try {
      localStorage.setItem('crm_browser_push', enabled ? 'true' : 'false');
    } catch (e) {
      console.error(e);
    }
  };

  const requestBrowserPushPermission = async (): Promise<boolean> => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          setBrowserPushEnabled(true);
          return true;
        }
      } catch (e) {
        console.error(e);
      }
    }
    return false;
  };

  const sendBrowserPushNotification = (title: string, options?: { body?: string; tag?: string }) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted' && browserPushEnabled) {
      try {
        new Notification(title, {
          body: options?.body || 'CRM System Notification',
          icon: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80',
          tag: options?.tag,
        });
      } catch (e) {
        console.error('Push notification failed:', e);
      }
    }
  };

  // Theme State ('dark' | 'light')
  const [themeMode, setThemeModeState] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('crm_theme_mode');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {
      console.error(e);
    }
    return 'dark';
  });

  const [accentColor, setAccentColorState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('crm_accent_color');
      if (saved) return saved;
    } catch (e) {
      console.error(e);
    }
    return 'indigo';
  });

  const setThemeMode = (mode: 'dark' | 'light') => {
    setThemeModeState(mode);
    try {
      localStorage.setItem('crm_theme_mode', mode);
    } catch (e) {
      console.error(e);
    }
  };

  const setAccentColor = (color: string) => {
    setAccentColorState(color);
    try {
      localStorage.setItem('crm_accent_color', color);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', themeMode);
    if (themeMode === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accentColor);
  }, [accentColor]);

  // Admin Customizer State
  const [tableColumns, setTableColumns] = useState<TableColumnConfig[]>(INITIAL_TABLE_COLUMNS);
  const [systemContent, setSystemContent] = useState<SystemContentConfig>(INITIAL_SYSTEM_CONTENT);
  const [componentsConfig, setComponentsConfig] = useState<ComponentConfig[]>(INITIAL_COMPONENTS);
  const [lastEmailSyncMessage, setLastEmailSyncMessage] = useState<string | null>(null);

  // SQLite Backend Hydration & Debounced Persistence ($0 Local DB)
  const isHydratedRef = useRef(false);
  const persistTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const persistSlice = (key: string, value: unknown) => {
    if (!isHydratedRef.current) return;
    if (persistTimersRef.current[key]) {
      clearTimeout(persistTimersRef.current[key]);
    }
    persistTimersRef.current[key] = setTimeout(() => {
      fetch(`/api/crm/state/${encodeURIComponent(key)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value }),
      }).catch(err => console.error(`Failed to persist ${key}:`, err));
    }, 350);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/crm/state');
        if (!res.ok) throw new Error('State fetch failed');
        const payload = await res.json();
        const s = payload?.state || {};
        if (cancelled) return;

        if (Array.isArray(s.users) && s.users.length > 0) setUsers(ensureUniqueIds(s.users, 'usr'));
        if (Array.isArray(s.roles) && s.roles.length > 0) setRoles(ensureUniqueIds(s.roles, 'role'));
        if (Array.isArray(s.leads)) {
          const normalizedLeads = ensureUniqueIds(s.leads, 'lead').map((lead: Lead) => ({
            ...lead,
            tasks: Array.isArray(lead.tasks)
              ? lead.tasks.map((t: Task) => ({ ...t, priority: normalizeTaskPriority(t.priority) }))
              : [],
          }));
          setLeads(normalizedLeads);
        }
        if (Array.isArray(s.notifications)) setNotifications(ensureUniqueIds(s.notifications, 'notif'));
        if (Array.isArray(s.workflows)) setWorkflows(ensureUniqueIds(s.workflows, 'wf'));
        if (Array.isArray(s.workflowLogs)) setWorkflowLogs(ensureUniqueIds(s.workflowLogs, 'log'));
        if (Array.isArray(s.integrations)) setIntegrations(ensureUniqueIds(s.integrations, 'integ'));
        if (Array.isArray(s.auditLogs)) setAuditLogs(ensureUniqueIds(s.auditLogs, 'audit'));
        if (Array.isArray(s.automatedRules)) setAutomatedRules(ensureUniqueIds(s.automatedRules, 'rule'));
        if (Array.isArray(s.leadAssignmentRules)) setLeadAssignmentRules(ensureUniqueIds(s.leadAssignmentRules, 'assign_rule'));
        if (Array.isArray(s.syncedEmails)) setSyncedEmails(ensureUniqueIds(s.syncedEmails, 'email'));
        if (Array.isArray(s.ipWhitelist)) setIpWhitelist(s.ipWhitelist);
        if (typeof s.mfaEnforced === 'boolean') setMfaEnforced(s.mfaEnforced);
        if (typeof s.autoEmailSyncEnabled === 'boolean') setAutoEmailSyncEnabled(s.autoEmailSyncEnabled);
        if (Array.isArray(s.tableColumns)) setTableColumns(s.tableColumns);
        if (s.systemContent && typeof s.systemContent === 'object') setSystemContent(s.systemContent);
        if (Array.isArray(s.componentsConfig)) setComponentsConfig(s.componentsConfig);
      } catch (err) {
        console.error('SQLite hydration fallback to defaults:', err);
      } finally {
        if (!cancelled) {
          isHydratedRef.current = true;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => { persistSlice('leads', leads); }, [leads]);
  useEffect(() => { persistSlice('users', users); }, [users]);
  useEffect(() => { persistSlice('roles', roles); }, [roles]);
  useEffect(() => { persistSlice('notifications', notifications); }, [notifications]);
  useEffect(() => { persistSlice('workflows', workflows); }, [workflows]);
  useEffect(() => { persistSlice('workflowLogs', workflowLogs); }, [workflowLogs]);
  useEffect(() => { persistSlice('integrations', integrations); }, [integrations]);
  useEffect(() => { persistSlice('auditLogs', auditLogs); }, [auditLogs]);
  useEffect(() => { persistSlice('automatedRules', automatedRules); }, [automatedRules]);
  useEffect(() => { persistSlice('leadAssignmentRules', leadAssignmentRules); }, [leadAssignmentRules]);
  useEffect(() => { persistSlice('ipWhitelist', ipWhitelist); }, [ipWhitelist]);
  useEffect(() => { persistSlice('mfaEnforced', mfaEnforced); }, [mfaEnforced]);
  useEffect(() => { persistSlice('tableColumns', tableColumns); }, [tableColumns]);
  useEffect(() => { persistSlice('systemContent', systemContent); }, [systemContent]);
  useEffect(() => { persistSlice('componentsConfig', componentsConfig); }, [componentsConfig]);

  // Derive current user role definition
  const currentRole = roles.find(r => r.id === currentUser.roleId) || roles[0];

  // Helper to check if current role has permission
  const hasPermission = (permissionId: string): boolean => {
    if (currentRole.id === 'super_admin') return true;
    return currentRole.permissions.includes(permissionId);
  };

  const addAuditLog = (
    action: string,
    module: AuditLog['module'],
    status: AuditLog['status'],
    details: string
  ) => {
    const newLog: AuditLog = {
      id: createUniqueId('audit'),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentRole.name,
      action,
      module,
      ipAddress: '192.168.1.100', // Simulated active session IP
      status,
      details,
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const switchUser = (userId: string) => {
    const found = users.find(u => u.id === userId);
    if (found) {
      setCurrentUser(found);
      const targetRole = roles.find(r => r.id === found.roleId)?.name || 'User';
      addAuditLog('USER_SESSION_SWITCH', 'RBAC & Auth', 'success', `Switched active preview session to user ${found.name} (${targetRole}).`);
    }
  };

  // User Management Methods
  const inviteUser = (userData: { name: string; email: string; roleId: string; department: string }) => {
    const token = `inv_${Math.random().toString(36).substring(2, 12)}`;
    const avatarList = [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    ];
    const randomAvatar = avatarList[Math.floor(Math.random() * avatarList.length)];

    const newUser: UserProfile = {
      id: createUniqueId('usr'),
      name: userData.name,
      email: userData.email,
      avatar: randomAvatar,
      roleId: userData.roleId,
      department: userData.department || 'Operations',
      status: 'invited',
      mfaEnabled: false,
      lastActive: 'Pending Acceptance',
      invitedBy: currentUser.name,
      invitedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      inviteToken: token,
    };

    setUsers(prev => [...prev, newUser]);
    const targetRoleName = roles.find(r => r.id === userData.roleId)?.name || 'User Role';
    addAuditLog('INVITE_USER', 'RBAC & Auth', 'success', `Issued platform invitation to ${userData.name} (${userData.email}) for role "${targetRoleName}".`);
    addNotification({
      type: 'security',
      title: 'User Invitation Issued',
      message: `${currentUser.name} invited ${userData.name} (${userData.email}) as ${targetRoleName}.`,
      linkType: 'security',
    });

    const inviteLink = `https://crm.enterprise-app.com/invite?token=${token}`;
    return { user: newUser, inviteLink };
  };

  const updateUserRole = (userId: string, newRoleId: string) => {
    const targetUser = users.find(u => u.id === userId);
    const targetRole = roles.find(r => r.id === newRoleId);
    if (!targetUser || !targetRole) return;

    setUsers(prev => prev.map(u => u.id === userId ? { ...u, roleId: newRoleId } : u));
    
    if (currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, roleId: newRoleId }));
    }

    addAuditLog('UPDATE_USER_ROLE', 'RBAC & Auth', 'success', `Updated security role for user ${targetUser.name} to "${targetRole.name}".`);
    addNotification({
      type: 'security',
      title: 'User Security Role Changed',
      message: `${currentUser.name} updated role for ${targetUser.name} to "${targetRole.name}".`,
      linkType: 'security',
    });
  };

  const updateUserStatus = (userId: string, status: UserProfile['status']) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u));
    addAuditLog('UPDATE_USER_STATUS', 'RBAC & Auth', status === 'inactive' ? 'warning' : 'success', `Changed status of user ${targetUser.name} to "${status.toUpperCase()}".`);
  };

  const resendInvitation = (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return { inviteLink: '' };

    const newToken = `inv_${Math.random().toString(36).substring(2, 12)}`;
    const updatedAt = new Date().toISOString().replace('T', ' ').substring(0, 16);

    setUsers(prev => prev.map(u => u.id === userId ? { ...u, inviteToken: newToken, invitedAt: updatedAt } : u));
    addAuditLog('RESEND_INVITATION', 'RBAC & Auth', 'success', `Re-issued invite token to ${targetUser.email}.`);
    addNotification({
      type: 'security',
      title: 'Invite Token Re-issued',
      message: `Updated invitation link for ${targetUser.email}.`,
      linkType: 'security',
    });

    return { inviteLink: `https://crm.enterprise-app.com/invite?token=${newToken}` };
  };

  const deleteUser = (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser || targetUser.roleId === 'super_admin') return;

    setUsers(prev => prev.filter(u => u.id !== userId));
    addAuditLog('DELETE_USER', 'RBAC & Auth', 'warning', `Permanently removed user account ${targetUser.name} (${targetUser.email}) from platform.`);
  };

  // Notification Helpers
  const addNotification = (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    const newNotif: NotificationItem = {
      ...notif,
      id: createUniqueId('notif'),
      timestamp: 'Just now',
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  // Dynamic Lead Scoring Calculator
  const calculateDynamicLeadScore = (lead: Lead): number => {
    const stagePoints: Record<LeadStage, number> = {
      closed_won: 95,
      negotiation: 80,
      proposal: 70,
      qualified: 55,
      contacted: 40,
      new: 25,
      closed_lost: 10,
    };

    const baseStage = stagePoints[lead.stage] || 30;
    const notesCount = lead.notes ? lead.notes.length : 0;
    const notesBonus = Math.min(20, notesCount * 5);

    const completedTasks = lead.tasks ? lead.tasks.filter(t => t.status === 'completed').length : 0;
    const tasksBonus = Math.min(24, completedTasks * 8);

    const dealBonus = lead.dealValue >= 100000 ? 10 : lead.dealValue >= 50000 ? 5 : 0;

    const total = baseStage + notesBonus + tasksBonus + dealBonus;
    if (lead.stage === 'closed_won') return 100;
    return Math.min(99, Math.max(5, total));
  };

  // Lead Helpers
  const addLead = (leadData: Omit<Lead, 'id' | 'createdAt' | 'notes' | 'tasks'>) => {
    let finalAssigneeId = leadData.assignedToId;
    let finalAssigneeName = leadData.assignedToName;
    let finalAssigneeAvatar = leadData.assignedToAvatar;
    let matchedRuleName = '';

    // Evaluate lead routing & assignment engine
    const sortedRules = [...leadAssignmentRules].filter(r => r.active).sort((a, b) => a.priority - b.priority);
    for (const rule of sortedRules) {
      let isMatch = false;
      if (rule.conditionType === 'score_above' && leadData.leadScore >= Number(rule.conditionValue)) {
        isMatch = true;
      } else if (rule.conditionType === 'deal_value_above' && leadData.dealValue >= Number(rule.conditionValue)) {
        isMatch = true;
      } else if (rule.conditionType === 'source_is' && leadData.source === String(rule.conditionValue)) {
        isMatch = true;
      } else if (rule.conditionType === 'default') {
        isMatch = true;
      }

      if (isMatch) {
        finalAssigneeId = rule.assignToUserId;
        finalAssigneeName = rule.assignToUserName;
        finalAssigneeAvatar = rule.assignToUserAvatar;
        matchedRuleName = rule.name;
        setLeadAssignmentRules(prev => prev.map(r => r.id === rule.id ? { ...r, matchedLeadsCount: r.matchedLeadsCount + 1 } : r));
        break;
      }
    }

    const initialLead: Lead = {
      ...leadData,
      assignedToId: finalAssigneeId || leadData.assignedToId,
      assignedToName: finalAssigneeName || leadData.assignedToName,
      assignedToAvatar: finalAssigneeAvatar || leadData.assignedToAvatar,
      id: createUniqueId('lead'),
      createdAt: new Date().toISOString().substring(0, 10),
      notes: [],
      tasks: [],
    };

    const dynamicScore = calculateDynamicLeadScore(initialLead);
    const newLead = { ...initialLead, leadScore: dynamicScore };

    setLeads(prev => [newLead, ...prev]);
    addAuditLog('CREATE_LEAD', 'Leads & Deals', 'success', `Created new lead record "${newLead.companyName}" ($${newLead.dealValue.toLocaleString()}) routed to ${newLead.assignedToName}${matchedRuleName ? ` via rule "${matchedRuleName}"` : ''}.`);

    // Check automated workflows for lead_created trigger
    workflows.filter(w => w.active && w.trigger === 'lead_created').forEach(wf => {
      triggerWorkflowForLead(wf.id, newLead.id);
    });

    // Check value threshold trigger
    workflows.filter(w => w.active && w.trigger === 'value_threshold').forEach(wf => {
      if (newLead.dealValue >= (wf.triggerConfig.minValue || 100000)) {
        triggerWorkflowForLead(wf.id, newLead.id);
      }
    });

    // Send notification
    addNotification({
      type: 'lead_update',
      title: 'New Lead Registered',
      message: `${currentUser.name} added "${newLead.companyName}" to ${newLead.stage} stage.`,
      linkId: newLead.id,
      linkType: 'lead',
      actorName: currentUser.name,
      actorAvatar: currentUser.avatar,
    });
  };

  const updateLead = (leadId: string, updates: Partial<Lead>) => {
    const existingLead = leads.find(l => l.id === leadId);
    if (!existingLead) return;

    const oldStage = existingLead.stage;
    const changedFields = Object.keys(updates).filter(
      k => (updates as Record<string, unknown>)[k] !== (existingLead as unknown as Record<string, unknown>)[k]
    );

    setLeads(prev => prev.map(l => (l.id === leadId ? { ...l, ...updates } : l)));

    if (updates.stage && updates.stage !== oldStage) {
      addAuditLog('UPDATE_LEAD_STAGE', 'Leads & Deals', 'success', `Moved "${existingLead.companyName}" from stage ${oldStage} to ${updates.stage}.`);

      // Trigger stage change workflow
      workflows.filter(w => w.active && w.trigger === 'stage_changed').forEach(wf => {
        if (!wf.triggerConfig.targetStage || wf.triggerConfig.targetStage === updates.stage) {
          triggerWorkflowForLead(wf.id, existingLead.id);
        }
      });

      // Trigger notification
      addNotification({
        type: 'lead_update',
        title: `Lead Stage Changed: ${existingLead.companyName}`,
        message: `${currentUser.name} moved deal to "${updates.stage.replace('_', ' ').toUpperCase()}".`,
        linkId: existingLead.id,
        linkType: 'lead',
        actorName: currentUser.name,
        actorAvatar: currentUser.avatar,
      });
    }

    const nonStageFields = changedFields.filter(f => f !== 'stage');
    if (nonStageFields.length > 0) {
      addAuditLog(
        'UPDATE_LEAD_DATA',
        'Leads & Deals',
        'success',
        `Modified fields [${nonStageFields.join(', ')}] on lead "${existingLead.companyName}".`
      );
    }
  };

  const deleteLead = (leadId: string) => {
    const target = leads.find(l => l.id === leadId);
    if (!target) return;
    setLeads(prev => prev.filter(l => l.id !== leadId));
    addAuditLog('DELETE_LEAD', 'Leads & Deals', 'warning', `Permanently deleted lead record "${target.companyName}".`);
  };

  const bulkDeleteLeads = (leadIds: string[]) => {
    if (!leadIds || leadIds.length === 0) return;
    setLeads(prev => prev.filter(l => !leadIds.includes(l.id)));
    addAuditLog('BULK_DELETE_LEADS', 'Leads & Deals', 'warning', `Bulk deleted ${leadIds.length} lead records.`);
    addNotification({
      type: 'lead_update',
      title: 'Bulk Lead Deletion',
      message: `${currentUser.name} removed ${leadIds.length} leads from pipeline.`,
    });
  };

  const bulkUpdateLeadStage = (leadIds: string[], newStage: LeadStage) => {
    if (!leadIds || leadIds.length === 0) return;
    setLeads(prev => prev.map(l => leadIds.includes(l.id) ? { ...l, stage: newStage } : l));
    addAuditLog('BULK_UPDATE_LEAD_STAGE', 'Leads & Deals', 'success', `Bulk updated ${leadIds.length} leads to stage "${newStage.replace('_', ' ').toUpperCase()}".`);
    addNotification({
      type: 'lead_update',
      title: 'Bulk Stage Update',
      message: `${currentUser.name} updated stage for ${leadIds.length} leads to "${newStage.replace('_', ' ').toUpperCase()}".`,
    });
  };

  const bulkReassignLeads = (leadIds: string[], newAssigneeId: string, newAssigneeName: string, newAssigneeAvatar: string) => {
    if (!leadIds || leadIds.length === 0) return;
    setLeads(prev => prev.map(l => leadIds.includes(l.id) ? {
      ...l,
      assignedToId: newAssigneeId,
      assignedToName: newAssigneeName,
      assignedToAvatar: newAssigneeAvatar,
    } : l));
    addAuditLog('BULK_REASSIGN_LEADS', 'Leads & Deals', 'success', `Bulk reassigned ${leadIds.length} leads to representative ${newAssigneeName}.`);
    addNotification({
      type: 'lead_update',
      title: 'Bulk Lead Reassignment',
      message: `${currentUser.name} reassigned ${leadIds.length} leads to ${newAssigneeName}.`,
    });
  };

  const addAutomatedRule = (ruleData: Omit<AutomatedRule, 'id' | 'executionsCount' | 'createdAt'>) => {
    const newRule: AutomatedRule = {
      ...ruleData,
      id: createUniqueId('rule'),
      executionsCount: 0,
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setAutomatedRules(prev => [newRule, ...prev]);
    addAuditLog('CREATE_AUTOMATED_RULE', 'Workflows', 'success', `Created automated conditional rule "${newRule.name}".`);
  };

  const toggleAutomatedRule = (ruleId: string) => {
    const target = automatedRules.find(r => r.id === ruleId);
    setAutomatedRules(prev => prev.map(r => r.id === ruleId ? { ...r, active: !r.active } : r));
    if (target) {
      addAuditLog('TOGGLE_AUTOMATED_RULE', 'Workflows', 'success', `${target.active ? 'Disabled' : 'Enabled'} conditional rule "${target.name}".`);
    }
  };

  const deleteAutomatedRule = (ruleId: string) => {
    const target = automatedRules.find(r => r.id === ruleId);
    setAutomatedRules(prev => prev.filter(r => r.id !== ruleId));
    if (target) {
      addAuditLog('DELETE_AUTOMATED_RULE', 'Workflows', 'warning', `Deleted conditional rule "${target.name}".`);
    }
  };

  const addLeadNote = (leadId: string, content: string) => {
    // Detect @mentions e.g. @Eleanor Vance or @Marcus Thorne or user IDs
    const mentionedUserIds: string[] = [];
    users.forEach(u => {
      if (content.toLowerCase().includes(`@${u.name.toLowerCase()}`) || content.includes(u.id)) {
        mentionedUserIds.push(u.id);
      }
    });

    const newNote: LeadNote = {
      id: createUniqueId('n'),
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorAvatar: currentUser.avatar,
      content,
      mentions: mentionedUserIds,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setLeads(prev => prev.map(l => {
      if (l.id !== leadId) return l;
      return { ...l, notes: [...l.notes, newNote] };
    }));

    const targetLead = leads.find(l => l.id === leadId);
    addAuditLog(
      'ADD_LEAD_NOTE',
      'Leads & Deals',
      'success',
      `Added note to "${targetLead?.companyName || leadId}"${mentionedUserIds.length > 0 ? ` mentioning ${mentionedUserIds.length} teammate(s)` : ''}.`
    );

    // Notify mentioned users!
    mentionedUserIds.forEach(mId => {
      const mentionedUser = users.find(u => u.id === mId);
      if (mentionedUser) {
        addNotification({
          type: 'mention',
          title: `Team Mention by ${currentUser.name}`,
          message: `${currentUser.name} mentioned you in lead note for "${targetLead?.companyName || 'Deal'}": "${content.substring(0, 70)}..."`,
          linkId: leadId,
          linkType: 'lead',
          actorName: currentUser.name,
          actorAvatar: currentUser.avatar,
        });
      }
    });
  };

  const addTask = (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...taskData,
      priority: normalizeTaskPriority(taskData.priority),
      id: createUniqueId('t'),
      createdAt: new Date().toISOString().substring(0, 10),
    };

    if (taskData.leadId) {
      setLeads(prev => prev.map(l => {
        if (l.id !== taskData.leadId) return l;
        return { ...l, tasks: [...l.tasks, newTask] };
      }));
    }

    addAuditLog(
      'CREATE_TASK',
      'Leads & Deals',
      'success',
      `Created ${newTask.priority.toUpperCase()} task "${newTask.title}" assigned to ${newTask.assignedToName}${newTask.leadName ? ` for "${newTask.leadName}"` : ''}.`
    );

    addNotification({
      type: 'task',
      title: `New Task Assigned: ${newTask.title}`,
      message: `Assigned to ${newTask.assignedToName} (Priority: ${newTask.priority.toUpperCase()}). Due: ${newTask.dueDate}.`,
      linkId: newTask.id,
      linkType: 'task',
      actorName: currentUser.name,
      actorAvatar: currentUser.avatar,
    });
  };

  const updateTaskStatus = (taskId: string, status: Task['status']) => {
    let matchedTaskTitle = taskId;
    let matchedLeadName = '';
    for (const lead of leads) {
      const found = lead.tasks.find(t => t.id === taskId);
      if (found) {
        matchedTaskTitle = found.title;
        matchedLeadName = lead.companyName;
        break;
      }
    }

    setLeads(prev => prev.map(l => ({
      ...l,
      tasks: l.tasks.map(t => t.id === taskId ? { ...t, status } : t)
    })));

    addAuditLog(
      'UPDATE_TASK_STATUS',
      'Leads & Deals',
      'success',
      `Marked task "${matchedTaskTitle}"${matchedLeadName ? ` (${matchedLeadName})` : ''} as ${status.toUpperCase()}.`
    );
  };

  // RBAC Helpers
  const addCustomRole = (roleData: Omit<RoleDefinition, 'id'>) => {
    const newRole: RoleDefinition = {
      ...roleData,
      id: createUniqueId('role'),
      isSystem: false,
    };
    setRoles(prev => [...prev, newRole]);
    addAuditLog('CREATE_ROLE', 'RBAC & Auth', 'success', `Created custom system role "${newRole.name}" with ${newRole.permissions.length} permissions.`);
  };

  const updateRole = (roleId: string, updates: Partial<RoleDefinition>) => {
    setRoles(prev => prev.map(r => r.id === roleId ? { ...r, ...updates } : r));
    addAuditLog('UPDATE_ROLE_PERMISSIONS', 'RBAC & Auth', 'success', `Updated permissions matrix for role ID "${roleId}".`);
  };

  const deleteRole = (roleId: string) => {
    const target = roles.find(r => r.id === roleId);
    if (target?.isSystem) return; // Cannot delete system role
    setRoles(prev => prev.filter(r => r.id !== roleId));
    addAuditLog('DELETE_ROLE', 'RBAC & Auth', 'warning', `Deleted custom role "${target?.name}".`);
  };

  const addIpToWhitelist = (ip: string) => {
    if (!ipWhitelist.includes(ip)) {
      setIpWhitelist(prev => [...prev, ip]);
      addAuditLog('ADD_IP_WHITELIST', 'Security Settings', 'success', `Whitelisted client IP range "${ip}".`);
      addNotification({
        type: 'security',
        title: 'IP Whitelist Updated',
        message: `${currentUser.name} added ${ip} to active network whitelist.`,
        linkType: 'security',
      });
    }
  };

  const removeIpFromWhitelist = (ip: string) => {
    setIpWhitelist(prev => prev.filter(i => i !== ip));
    addAuditLog('REMOVE_IP_WHITELIST', 'Security Settings', 'warning', `Removed IP range "${ip}" from network whitelist.`);
  };

  // Workflow Automation Helpers
  const addWorkflow = (wfData: Omit<Workflow, 'id' | 'totalExecutions' | 'successRate'>) => {
    const newWf: Workflow = {
      ...wfData,
      id: createUniqueId('wf'),
      totalExecutions: 0,
      successRate: 100,
    };
    setWorkflows(prev => [...prev, newWf]);
    addAuditLog('CREATE_WORKFLOW', 'Workflows', 'success', `Created automated lead nurture workflow "${newWf.name}".`);
  };

  const toggleWorkflow = (wfId: string) => {
    setWorkflows(prev => prev.map(w => {
      if (w.id !== wfId) return w;
      const updated = { ...w, active: !w.active };
      addAuditLog('TOGGLE_WORKFLOW', 'Workflows', 'success', `${updated.active ? 'Activated' : 'Deactivated'} automated workflow "${w.name}".`);
      return updated;
    }));
  };

  const triggerWorkflowForLead = (wfId: string, leadId: string) => {
    const wf = workflows.find(w => w.id === wfId);
    const targetLead = leads.find(l => l.id === leadId);
    if (!wf || !targetLead) return;

    const newLog: WorkflowExecutionLog = {
      id: createUniqueId('log'),
      workflowId: wf.id,
      workflowName: wf.name,
      leadId: targetLead.id,
      leadName: targetLead.companyName,
      status: 'success',
      triggeredAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      details: `Executed ${wf.actions.length} action steps for "${targetLead.companyName}". Actions: ${wf.actions.map(a => a.label).join(', ')}.`,
    };

    setWorkflowLogs(prev => [newLog, ...prev]);

    setWorkflows(prev => prev.map(w => {
      if (w.id !== wfId) return w;
      return {
        ...w,
        totalExecutions: w.totalExecutions + 1,
        lastExecutedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };
    }));

    addNotification({
      type: 'automation',
      title: `Automation Triggered: ${wf.name}`,
      message: `Successfully executed nurture sequence for ${targetLead.companyName}.`,
      linkId: wf.id,
      linkType: 'workflow',
    });
  };

  // Integration Helpers
  const updateIntegration = (id: string, updates: Partial<Integration>) => {
    setIntegrations(prev => prev.map(i => i.id === id ? { ...i, ...updates } : i));
    addAuditLog('UPDATE_INTEGRATION', 'Integrations', 'success', `Updated configuration for ${id} integration.`);
  };

  const syncIntegration = (id: string) => {
    const target = integrations.find(i => i.id === id);
    if (!target) return;

    setIntegrations(prev => prev.map(i => {
      if (i.id !== id) return i;
      return {
        ...i,
        status: 'connected',
        lastSyncedAt: 'Just now',
        syncedRecordsCount: (i.syncedRecordsCount || 0) + Math.floor(Math.random() * 15) + 1,
      };
    }));

    addAuditLog('SYNC_INTEGRATION', 'Integrations', 'success', `Triggered manual record synchronization with ${target.name}.`);
    addNotification({
      type: 'automation',
      title: `Third-Party Sync Complete: ${target.name}`,
      message: `Synchronized CRM records and field mappings with ${target.name} successfully.`,
    });
  };

  // Automated Email Sync Service State & Methods
  const [syncedEmails, setSyncedEmails] = useState<SyncedEmail[]>([
    {
      id: 'email_sync_101',
      senderEmail: 'r.sterling@apexfintech.com',
      senderName: 'Robert Sterling',
      recipientEmail: 's.chen@enterprise-crm.io',
      recipientName: 'Sophia Chen',
      subject: 'Re: Enterprise SLA Terms & Cloudways Failover Specs',
      snippet: 'Hi Sophia, I reviewed section 4.2 of the revised contract with our security team. The 99.99% Cloudways guarantee is accepted.',
      body: 'Hi Sophia,\n\nI reviewed section 4.2 of the revised contract with our security team. The 99.99% Cloudways guarantee is accepted. Please send over the final executable PDF via DocuSign so we can execute before end of month.\n\nBest regards,\nRobert Sterling\nCTO, Apex Financial Technologies',
      timestamp: '2026-08-11 14:32',
      direction: 'inbound',
      leadId: 'lead_101',
      leadName: 'Apex Financial Technologies',
      status: 'auto_logged',
      sentiment: 'positive',
      accountProvider: 'Gmail Workspace',
    },
    {
      id: 'email_sync_102',
      senderEmail: 'a.prescott@globallogistics.io',
      senderName: 'Amanda Prescott',
      recipientEmail: 'm.thorne@enterprise-crm.io',
      recipientName: 'Marcus Thorne',
      subject: 'Urgent: Requesting Demo for Multi-Region Logistics Hub',
      snippet: 'Marcus, our supply chain team is evaluating Cloudways infrastructure for 12 international warehouses in UAE and UK.',
      body: 'Dear Marcus,\n\nOur supply chain team is evaluating Cloudways infrastructure for 12 international warehouses in UAE and UK. We need real-time DB sync and Redis object caching. Can we jump on a call today at 3 PM EST?\n\nBest,\nAmanda Prescott\nGlobal Logistics Corp',
      timestamp: '2026-08-11 11:15',
      direction: 'inbound',
      leadId: 'lead_102',
      leadName: 'Global Cloud Logistics Corp',
      status: 'synced',
      sentiment: 'urgent',
      accountProvider: 'Microsoft Outlook',
    },
    {
      id: 'email_sync_103',
      senderEmail: 'sales@cloudtech-innovations.de',
      senderName: 'Hans Gruber',
      recipientEmail: 'e.vance@enterprise-crm.io',
      recipientName: 'Eleanor Vance',
      subject: 'Inquiry regarding Enterprise API Rate Limits & Webhooks',
      snippet: 'Hello Eleanor, we found your company through the Prospect Directory and want to know more about the webhook integration capabilities.',
      body: 'Hello Eleanor,\n\nWe found your company through the Prospect Directory and want to know more about the webhook integration capabilities for automated lead routing.\n\nRegards,\nHans Gruber',
      timestamp: '2026-08-10 16:45',
      direction: 'inbound',
      status: 'synced',
      sentiment: 'question',
      accountProvider: 'IMAP Enterprise',
    },
  ]);

  const [autoEmailSyncEnabled, setAutoEmailSyncEnabled] = useState<boolean>(true);

  useEffect(() => { persistSlice('syncedEmails', syncedEmails); }, [syncedEmails]);
  useEffect(() => { persistSlice('autoEmailSyncEnabled', autoEmailSyncEnabled); }, [autoEmailSyncEnabled]);

  const toggleAutoEmailSync = () => {
    setAutoEmailSyncEnabled(prev => !prev);
    addAuditLog('TOGGLE_EMAIL_SYNC', 'Integrations', 'success', `Automated Email Correspondence Sync daemon ${!autoEmailSyncEnabled ? 'enabled' : 'disabled'}.`);
  };

  const triggerManualEmailSync = async (): Promise<number> => {
    try {
      const resp = await fetch('/api/email/sync', { method: 'POST' });
      const data = await resp.json();

      if (!resp.ok) {
        const errMsg = data?.error || 'Failed to sync IMAP mailbox.';
        setLastEmailSyncMessage(errMsg);
        addAuditLog('MANUAL_EMAIL_SYNC', 'Integrations', 'warning', errMsg);
        return 0;
      }

      if (!data.configured) {
        setLastEmailSyncMessage(data.message || 'Configure free IMAP/SMTP credentials to sync a real mailbox.');
        return 0;
      }

      if (Array.isArray(data.emails)) {
        setSyncedEmails(data.emails);
      }

      const pulledCount = Number(data.pulledCount || 0);
      setLastEmailSyncMessage(data.message || `Synced ${pulledCount} email thread(s) from IMAP inbox.`);

      setIntegrations(prev => prev.map(i => {
        if (i.id === 'auto_email_sync') {
          return {
            ...i,
            lastSyncedAt: 'Just now',
            syncedRecordsCount: (i.syncedRecordsCount || 0) + pulledCount,
          };
        }
        return i;
      }));

      addAuditLog('MANUAL_EMAIL_SYNC', 'Integrations', 'success', `IMAP email sync pulled ${pulledCount} new thread(s).`);
      if (pulledCount > 0) {
        addNotification({
          type: 'automation',
          title: 'Email Correspondence Pulled',
          message: `Synced ${pulledCount} new inbox message(s) via IMAP.`,
        });
      }

      return pulledCount;
    } catch (err: any) {
      const msg = err?.message || 'Network error syncing IMAP mailbox';
      setLastEmailSyncMessage(msg);
      return 0;
    }
  };

  const sendRealEmail = async (params: { to: string; subject: string; text: string }) => {
    try {
      const resp = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await resp.json();
      if (resp.ok && data.sent) {
        addAuditLog('SEND_SMTP_EMAIL', 'Integrations', 'success', `Sent email "${params.subject}" to ${params.to} via ${data.provider}.`);
      }
      return data;
    } catch (err: any) {
      return { sent: false, error: err?.message || 'Failed to reach SMTP endpoint' };
    }
  };

  const attachEmailToLeadNote = (emailId: string, targetLeadId?: string) => {
    const targetEmail = syncedEmails.find(e => e.id === emailId);
    if (!targetEmail) return;

    const leadIdToUse = targetLeadId || targetEmail.leadId;
    if (!leadIdToUse) return;

    const leadObj = leads.find(l => l.id === leadIdToUse);
    if (!leadObj) return;

    addLeadNote(leadIdToUse, `📧 [Auto-Synced Email Correspondence]\nFrom: ${targetEmail.senderName} (${targetEmail.senderEmail})\nSubject: ${targetEmail.subject}\nDate: ${targetEmail.timestamp}\n\n${targetEmail.body}`);

    setSyncedEmails(prev => prev.map(e => e.id === emailId ? { ...e, status: 'auto_logged', leadId: leadIdToUse, leadName: leadObj.companyName } : e));

    addAuditLog('LOG_EMAIL_TO_NOTE', 'Leads & Deals', 'success', `Attached synced email correspondence "${targetEmail.subject}" as a note to lead ${leadObj.companyName}.`);
  };

  // Cloudways Lightning Stack Helpers
  const purgeVarnishCache = () => {
    setCloudwaysStack(prev => ({
      ...prev,
      lastCacheFlush: new Date().toISOString().replace('T', ' ').substring(0, 19),
      varnishHitRatio: 99.8,
    }));
    addAuditLog('PURGE_VARNISH_CACHE', 'Cloudways Hosting', 'success', 'Flushed Varnish HTTP reverse-proxy full page cache for Cloudways Lightning Stack.');
    addNotification({
      type: 'security',
      title: 'Cloudways Varnish Purged',
      message: 'Varnish full page cache purged successfully across all edge instances.',
    });
  };

  const flushRedisCache = () => {
    setCloudwaysStack(prev => ({
      ...prev,
      redisMemoryMB: 12.4, // Memory reduced after flush
      lastCacheFlush: new Date().toISOString().replace('T', ' ').substring(0, 19),
    }));
    addAuditLog('FLUSH_REDIS_CACHE', 'Cloudways Hosting', 'success', 'Flushed Redis in-memory object cache and session store.');
    addNotification({
      type: 'security',
      title: 'Cloudways Redis Flushed',
      message: 'Redis key-value store cleared.',
    });
  };

  const restartService = (serviceName: keyof CloudwaysStackMetrics['services']) => {
    setCloudwaysStack(prev => ({
      ...prev,
      services: { ...prev.services, [serviceName]: 'restarting' }
    }));

    addAuditLog('RESTART_SERVICE', 'Cloudways Hosting', 'warning', `Initiated soft restart of Cloudways ${serviceName} daemon.`);

    setTimeout(() => {
      setCloudwaysStack(prev => ({
        ...prev,
        services: { ...prev.services, [serviceName]: 'running' }
      }));
      addNotification({
        type: 'security',
        title: `Service Restarted: ${serviceName}`,
        message: `Cloudways Lightning Stack service ${serviceName} is online and operational.`,
      });
    }, 1800);
  };

  const toggleCdn = () => {
    setCloudwaysStack(prev => {
      const updated = !prev.cdnActive;
      addAuditLog('TOGGLE_CLOUDWAYS_CDN', 'Cloudways Hosting', 'success', `${updated ? 'Enabled' : 'Disabled'} Cloudways CDN Edge Acceleration.`);
      return { ...prev, cdnActive: updated };
    });
  };

  // Admin Customizer Handlers
  const updateTableColumn = (colId: string, updates: Partial<TableColumnConfig>) => {
    setTableColumns(prev => prev.map(c => c.id === colId ? { ...c, ...updates } : c));
    addAuditLog('UPDATE_COLUMN_CONFIG', 'Admin Customizer', 'success', `Updated table column settings for "${colId}".`);
  };

  const reorderTableColumns = (columns: TableColumnConfig[]) => {
    setTableColumns(columns);
    addAuditLog('REORDER_COLUMNS', 'Admin Customizer', 'success', 'Reordered pipeline table column structure.');
  };

  const updateSystemContent = (updates: Partial<SystemContentConfig>) => {
    setSystemContent(prev => ({ ...prev, ...updates }));
    addAuditLog('UPDATE_SYSTEM_CONTENT', 'Admin Customizer', 'success', 'Updated application text labels, title, and system notice banner.');
  };

  const toggleComponent = (compId: string) => {
    setComponentsConfig(prev => prev.map(c => {
      if (c.id === compId) {
        const nextState = !c.enabled;
        addAuditLog('TOGGLE_COMPONENT', 'Admin Customizer', 'success', `${nextState ? 'Enabled' : 'Disabled'} application component module "${c.name}".`);
        return { ...c, enabled: nextState };
      }
      return c;
    }));
  };

  const resetAppCustomizations = () => {
    setTableColumns(INITIAL_TABLE_COLUMNS);
    setSystemContent(INITIAL_SYSTEM_CONTENT);
    setComponentsConfig(INITIAL_COMPONENTS);
    addAuditLog('RESET_CUSTOMIZATIONS', 'Admin Customizer', 'warning', 'Reset all component toggles, column layouts, and system labels to default factory settings.');
  };

  return (
    <CRMContext.Provider
      value={{
        currentUser,
        currentRole,
        allUsers: users,
        switchUser,
        hasPermission,
        inviteUser,
        updateUserRole,
        updateUserStatus,
        resendInvitation,
        deleteUser,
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
        notifications,
        unreadNotificationsCount,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        clearNotifications,
        browserPushEnabled,
        setBrowserPushEnabled,
        requestBrowserPushPermission,
        sendBrowserPushNotification,
        automatedRules,
        addAutomatedRule,
        toggleAutomatedRule,
        deleteAutomatedRule,
        leadAssignmentRules,
        addLeadAssignmentRule,
        toggleLeadAssignmentRule,
        deleteLeadAssignmentRule,
        selectedStageFilter,
        setSelectedStageFilter,
        roles,
        addCustomRole,
        updateRole,
        deleteRole,
        ipWhitelist,
        addIpToWhitelist,
        removeIpFromWhitelist,
        mfaEnforced,
        setMfaEnforced,
        auditLogs,
        addAuditLog,
        workflows,
        workflowLogs,
        addWorkflow,
        toggleWorkflow,
        triggerWorkflowForLead,
        integrations,
        updateIntegration,
        syncIntegration,
        syncedEmails,
        autoEmailSyncEnabled,
        toggleAutoEmailSync,
        triggerManualEmailSync,
        attachEmailToLeadNote,
        lastEmailSyncMessage,
        sendRealEmail,
        cloudwaysStack,
        purgeVarnishCache,
        flushRedisCache,
        restartService,
        toggleCdn,
        themeMode,
        setThemeMode,
        accentColor,
        setAccentColor,
        tableColumns,
        updateTableColumn,
        reorderTableColumns,
        systemContent,
        updateSystemContent,
        componentsConfig,
        toggleComponent,
        resetAppCustomizations,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};

export const useCRM = () => {
  const context = useContext(CRMContext);
  if (!context) {
    throw new Error('useCRM must be used within a CRMProvider');
  }
  return context;
};
