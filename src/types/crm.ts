export type UserRole = 
  | 'super_admin'
  | 'sales_manager'
  | 'sales_rep'
  | 'support_agent'
  | 'auditor'
  | string;

export interface Permission {
  id: string;
  name: string;
  category: 'Leads & Deals' | 'Workflows' | 'Analytics & Reports' | 'Integrations' | 'Security & RBAC' | 'Hosting & Infrastructure';
  description: string;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  isSystem?: boolean;
  permissions: string[]; // Permission IDs
  color: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  roleId: string;
  department: string;
  status: 'active' | 'inactive' | 'invited';
  mfaEnabled: boolean;
  lastActive: string;
  invitedBy?: string;
  invitedAt?: string;
  inviteToken?: string;
}

export type LeadStage = 
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'closed_won'
  | 'closed_lost';

export interface LeadNote {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string; // May contain @mentions
  mentions: string[]; // User IDs mentioned
  createdAt: string;
}

export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface Task {
  id: string;
  title: string;
  description?: string;
  assignedToId: string;
  assignedToName: string;
  leadId?: string;
  leadName?: string;
  dueDate: string;
  priority: TaskPriority;
  status: 'pending' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface LeadAttachment {
  id: string;
  leadId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: 'image' | 'document';
  uploadedBy: string;
  uploadedAt: string;
  url: string;
}

export interface Lead {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  stage: LeadStage;
  dealValue: number;
  probability: number; // Percentage
  leadScore: number; // 1-100
  assignedToId: string;
  assignedToName: string;
  assignedToAvatar: string;
  source: 'Organic Search' | 'Inbound Demo' | 'LinkedIn' | 'Email Campaign' | 'Partner Referral' | 'Conference';
  tags: string[];
  createdAt: string;
  lastContactedAt: string;
  notes: LeadNote[];
  tasks: Task[];
  attachments?: LeadAttachment[];
}

export type NotificationType = 'task' | 'lead_update' | 'mention' | 'automation' | 'security';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  timestamp: string;
  linkId?: string; // Lead ID, Task ID, Workflow ID
  linkType?: 'lead' | 'task' | 'workflow' | 'security';
  actorName?: string;
  actorAvatar?: string;
}

export type WorkflowTrigger = 
  | 'lead_created'
  | 'stage_changed'
  | 'score_threshold'
  | 'value_threshold'
  | 'lead_inactive';

export type WorkflowActionType = 
  | 'send_email_nurture'
  | 'assign_task'
  | 'update_lead_stage'
  | 'notify_slack_webhook'
  | 'sync_third_party_crm'
  | 'tag_lead';

export interface WorkflowAction {
  id: string;
  type: WorkflowActionType;
  label: string;
  config: Record<string, any>;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  trigger: WorkflowTrigger;
  triggerConfig: Record<string, any>;
  actions: WorkflowAction[];
  active: boolean;
  totalExecutions: number;
  successRate: number; // Percentage e.g. 98.5
  lastExecutedAt?: string;
  category: 'Lead Nurturing' | 'High Value Alert' | 'Re-engagement' | 'Onboarding';
}

export interface WorkflowExecutionLog {
  id: string;
  workflowId: string;
  workflowName: string;
  leadId: string;
  leadName: string;
  status: 'success' | 'failed' | 'pending';
  triggeredAt: string;
  details: string;
}

export interface SyncedEmail {
  id: string;
  senderEmail: string;
  senderName: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  snippet: string;
  body: string;
  timestamp: string;
  direction: 'inbound' | 'outbound';
  leadId?: string;
  leadName?: string;
  status: 'synced' | 'pending' | 'auto_logged';
  sentiment?: 'positive' | 'neutral' | 'urgent' | 'question';
  accountProvider: 'Gmail Workspace' | 'Microsoft Outlook' | 'IMAP Enterprise';
}

export interface Integration {
  id: string;
  name: string;
  category: 'CRM' | 'Email Marketing' | 'Automation' | 'Hosting' | 'Email Sync';
  logoUrl: string;
  description: string;
  status: 'connected' | 'disconnected' | 'error';
  apiKey?: string;
  webhookUrl?: string;
  lastSyncedAt?: string;
  syncedRecordsCount?: number;
  fieldMappings: { localField: string; remoteField: string }[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  module:
    | 'RBAC & Auth'
    | 'Leads & Deals'
    | 'Workflows'
    | 'Integrations'
    | 'Security Settings'
    | 'Cloudways Hosting'
    | 'Admin Customizer'
    | 'Analytics & Reports'
    | 'Dashboard'
    | 'Prospect Finder'
    | 'Settings';
  ipAddress: string;
  status: 'success' | 'warning' | 'denied';
  details: string;
}

export interface TableColumnConfig {
  id: string;
  key: keyof Lead | string;
  label: string;
  visible: boolean;
  order: number;
}

export interface SystemContentConfig {
  appName: string;
  appSubtitle: string;
  systemNotice: string;
  enableBanner: boolean;
  supportEmail: string;
  footerText: string;
}

export interface ComponentConfig {
  id: string;
  name: string;
  description: string;
  category: 'Layout & Navigation' | 'Dashboard & Analytics' | 'Leads & Pipeline' | 'Security & RBAC' | 'Hosting Stack';
  enabled: boolean;
}

export interface AutomatedRule {
  id: string;
  name: string;
  description: string;
  triggerType: 'stage_change' | 'score_above' | 'deal_value_above' | 'lead_source' | 'inactivity_days';
  triggerValue: string | number;
  actionType: 'send_email' | 'assign_task' | 'change_stage' | 'add_tag' | 'notify_team';
  actionConfig: {
    emailSubject?: string;
    emailBody?: string;
    taskTitle?: string;
    taskAssigneeId?: string;
    taskAssigneeName?: string;
    newStage?: LeadStage;
    tag?: string;
    notifyMessage?: string;
  };
  active: boolean;
  executionsCount: number;
  lastRunAt?: string;
  createdAt: string;
}

export interface LeadAssignmentRule {
  id: string;
  name: string;
  description: string;
  conditionType: 'score_above' | 'deal_value_above' | 'source_is' | 'industry_is' | 'default';
  conditionValue?: string | number;
  assignToUserId: string;
  assignToUserName: string;
  assignToUserAvatar: string;
  active: boolean;
  priority: number;
  matchedLeadsCount: number;
  createdAt: string;
}

export interface CloudwaysStackMetrics {
  serverName: string;
  provider: 'DigitalOcean' | 'Linode' | 'AWS' | 'Google Cloud';
  ipAddress: string;
  datacenter: string;
  stackName: 'Cloudways Lightning Stack (Nginx + Varnish + Redis + PHP 8.3)';
  cpuUsage: number; // %
  ramUsage: number; // %
  storageUsage: number; // %
  varnishHitRatio: number; // %
  redisMemoryMB: number;
  phpVersion: string;
  mariaDbVersion: string;
  services: {
    nginx: 'running' | 'restarting' | 'stopped';
    varnish: 'running' | 'restarting' | 'stopped';
    redis: 'running' | 'restarting' | 'stopped';
    phpFpm: 'running' | 'restarting' | 'stopped';
    mariaDb: 'running' | 'restarting' | 'stopped';
  };
  cdnActive: boolean;
  sslActive: boolean;
  sslExpiryDays: number;
  lastCacheFlush: string;
}
