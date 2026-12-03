import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { RoleDefinition, Permission, UserProfile, AuditLog } from '../types/crm';
import { SYSTEM_PERMISSIONS } from '../data/initialData';
import {
  ShieldCheck,
  Plus,
  Lock,
  Key,
  Globe,
  FileText,
  Search,
  Check,
  X,
  Edit2,
  Trash2,
  QrCode,
  ShieldAlert,
  Download,
  CheckCircle2,
  UserPlus,
  Users,
  Mail,
  Copy,
  Send,
  UserCheck,
  UserX,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  Sliders,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Save,
  Edit3,
  Layers,
  Settings,
} from 'lucide-react';

export const RbacSecurityView: React.FC = () => {
  const {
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
    hasPermission,
    currentRole,
    currentUser,
    allUsers,
    inviteUser,
    updateUserRole,
    updateUserStatus,
    resendInvitation,
    deleteUser,
    switchUser,
    tableColumns,
    updateTableColumn,
    reorderTableColumns,
    systemContent,
    updateSystemContent,
    componentsConfig,
    toggleComponent,
    resetAppCustomizations,
    themeMode,
    setThemeMode,
  } = useCRM();

  const [activeTab, setActiveTab] = useState<'users' | 'matrix' | 'customizer' | 'ip' | 'audit'>('users');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleDefinition | null>(null);

  // System Content Customizer state
  const [editingContent, setEditingContent] = useState(systemContent);
  const [contentSaveSuccess, setContentSaveSuccess] = useState(false);

  React.useEffect(() => {
    setEditingContent(systemContent);
  }, [systemContent]);

  // Invite User Modal & Form State
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDepartment, setInviteDepartment] = useState('Global Sales');
  const [inviteRoleId, setInviteRoleId] = useState('sales_rep');
  const [createdInviteInfo, setCreatedInviteInfo] = useState<{ user: UserProfile; inviteLink: string } | null>(null);
  const [copiedTokenUserId, setCopiedTokenUserId] = useState<string | null>(null);

  // User Filter State
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<string>('all');

  // New/Edit Role Form State
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  // IP Whitelist Form State
  const [newIpInput, setNewIpInput] = useState('');

  // Audit Search & Filter State
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<'all' | 'data' | 'permissions' | 'exports' | 'security'>('all');
  const [auditModuleFilter, setAuditModuleFilter] = useState<string>('all');
  const [auditStatusFilter, setAuditStatusFilter] = useState<'all' | 'success' | 'warning' | 'denied'>('all');
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLog | null>(null);
  const [showMfaModal, setShowMfaModal] = useState(false);

  const canInviteUsers = hasPermission('users:invite') || currentRole.id === 'super_admin';
  const canManageRbac = hasPermission('security:manage_rbac') || currentRole.id === 'super_admin';

  const handleOpenInviteModal = () => {
    setInviteName('');
    setInviteEmail('');
    setInviteDepartment('Global Sales');
    setInviteRoleId('sales_rep');
    setCreatedInviteInfo(null);
    setShowInviteModal(true);
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;

    const result = inviteUser({
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      roleId: inviteRoleId,
      department: inviteDepartment,
    });

    setCreatedInviteInfo(result);
  };

  const handleCopyInviteLink = (link: string, userId?: string) => {
    navigator.clipboard.writeText(link);
    if (userId) {
      setCopiedTokenUserId(userId);
      setTimeout(() => setCopiedTokenUserId(null), 2500);
    }
  };

  const handleOpenNewRole = () => {
    setEditingRole(null);
    setRoleName('');
    setRoleDesc('');
    setSelectedPermissions([]);
    setShowRoleModal(true);
  };

  const handleOpenEditRole = (role: RoleDefinition) => {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDesc(role.description);
    setSelectedPermissions([...role.permissions]);
    setShowRoleModal(true);
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return;

    if (editingRole) {
      updateRole(editingRole.id, {
        name: roleName,
        description: roleDesc,
        permissions: selectedPermissions,
      });
    } else {
      addCustomRole({
        name: roleName,
        description: roleDesc,
        permissions: selectedPermissions,
        color: 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
      });
    }

    setShowRoleModal(false);
  };

  const togglePermission = (permId: string) => {
    if (selectedPermissions.includes(permId)) {
      setSelectedPermissions(prev => prev.filter(p => p !== permId));
    } else {
      setSelectedPermissions(prev => [...prev, permId]);
    }
  };

  const handleAddIp = (e: React.FormEvent) => {
    e.preventDefault();
    if (newIpInput.trim()) {
      addIpToWhitelist(newIpInput.trim());
      setNewIpInput('');
    }
  };

  const filteredUsers = allUsers.filter(u => {
    const matchesSearch =
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.department.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || u.roleId === userRoleFilter;
    const matchesStatus = userStatusFilter === 'all' || u.status === userStatusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const getAuditCategory = (log: AuditLog): 'data' | 'permissions' | 'exports' | 'security' => {
    if (log.action.startsWith('EXPORT_') || log.action.startsWith('PRINT_')) {
      return 'exports';
    }
    if (log.module === 'RBAC & Auth' || /ROLE|USER|INVITE|PERMISSION/i.test(log.action)) {
      return 'permissions';
    }
    if (
      log.module === 'Leads & Deals' ||
      log.module === 'Workflows' ||
      log.module === 'Dashboard' ||
      /CREATE_LEAD|UPDATE_LEAD|DELETE_LEAD|BULK_|ADD_LEAD_NOTE|CREATE_TASK|UPDATE_TASK|WORKFLOW|RULE|EMAIL|COLUMN|SYSTEM_CONTENT|CUSTOMIZATIONS|DASHBOARD_LAYOUT|PROSPECT/i.test(
        log.action
      )
    ) {
      return 'data';
    }
    return 'security';
  };

  const auditCounts = {
    total: auditLogs.length,
    data: auditLogs.filter(l => getAuditCategory(l) === 'data').length,
    permissions: auditLogs.filter(l => getAuditCategory(l) === 'permissions').length,
    exports: auditLogs.filter(l => getAuditCategory(l) === 'exports').length,
  };

  const auditModules = Array.from(new Set(auditLogs.map(l => l.module)));

  const filteredAuditLogs = auditLogs.filter(l => {
    const q = auditSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      l.userName.toLowerCase().includes(q) ||
      l.userRole.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.module.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q) ||
      l.ipAddress.includes(auditSearch.trim());
    const matchesCategory = auditCategoryFilter === 'all' || getAuditCategory(l) === auditCategoryFilter;
    const matchesModule = auditModuleFilter === 'all' || l.module === auditModuleFilter;
    const matchesStatus = auditStatusFilter === 'all' || l.status === auditStatusFilter;
    return matchesSearch && matchesCategory && matchesModule && matchesStatus;
  });

  const handleExportAuditLogsCsv = () => {
    const esc = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['ID', 'Timestamp', 'User Name', 'User Role', 'Category', 'Action', 'Module', 'IP Address', 'Status', 'Details'];
    const rows = filteredAuditLogs.map(l => [
      esc(l.id),
      esc(l.timestamp),
      esc(l.userName),
      esc(l.userRole),
      esc(getAuditCategory(l).toUpperCase()),
      esc(l.action),
      esc(l.module),
      esc(l.ipAddress),
      esc(l.status.toUpperCase()),
      esc(l.details),
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `security_audit_logs_${new Date().toISOString().substring(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addAuditLog(
      'EXPORT_AUDIT_LOG',
      'Security Settings',
      'success',
      `Exported ${filteredAuditLogs.length} filtered audit log entries (${auditCategoryFilter}) to CSV.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-[#E0E0E6]">
              Enterprise Security, RBAC & User Administration
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-1">
            Superadmin invite management, role matrix controls, IP whitelisting, 2FA MFA rules, and real-time audit trail.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canInviteUsers && (
            <button
              onClick={handleOpenInviteModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Invite Team Member</span>
            </button>
          )}
          {canManageRbac && (
            <button
              onClick={handleOpenNewRole}
              className="px-3.5 py-2 bg-slate-50 dark:bg-[#1A1D24] hover:bg-slate-200 dark:hover:bg-[#2A2D35] text-slate-900 dark:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Custom Role</span>
            </button>
          )}
        </div>
      </div>

      {/* Security Quick Status Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-[#8E9299]">Public Sign-Up Status</div>
            <div className="text-sm font-bold text-rose-400 mt-0.5 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Disabled (Invite Only)</span>
            </div>
          </div>
          <span className="text-[10px] bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold px-2 py-1 rounded border border-rose-500/30">
            Enforced Policy
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-[#8E9299]">2FA / MFA Policy</div>
            <div className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] mt-0.5">
              {mfaEnforced ? 'Enforced System-wide' : 'Optional'}
            </div>
          </div>
          <button
            onClick={() => {
              setMfaEnforced(!mfaEnforced);
              addAuditLog('TOGGLE_MFA_POLICY', 'Security Settings', 'success', `Toggled MFA policy enforcement to ${!mfaEnforced}.`);
            }}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              mfaEnforced ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299]'
            }`}
          >
            {mfaEnforced ? 'Active' : 'Enable'}
          </button>
        </div>

        <div className="p-4 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-[#8E9299]">Active Team Users</div>
            <div className="text-sm font-bold text-indigo-400 mt-0.5">
              {allUsers.length} Users ({allUsers.filter(u => u.status === 'invited').length} Pending Invites)
            </div>
          </div>
          <button
            onClick={() => setActiveTab('users')}
            className="text-xs text-indigo-400 font-bold hover:underline"
          >
            Manage Users →
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-[#2A2D35] pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'users'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-100 dark:hover:bg-[#1A1D24]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Accounts & Role Controls</span>
          <span className="px-1.5 py-0.2 text-[10px] bg-black/30 rounded-full font-bold">
            {allUsers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('matrix')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'matrix'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-100 dark:hover:bg-[#1A1D24]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Roles & Permission Matrix</span>
          <span className="px-1.5 py-0.2 text-[10px] bg-black/30 rounded-full font-bold">
            {roles.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('customizer')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'customizer'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-100 dark:hover:bg-[#1A1D24]'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>App Component, Column & Content Customizer</span>
          <span className="px-1.5 py-0.2 text-[10px] bg-indigo-500/15 dark:bg-indigo-500/30 text-indigo-700 dark:text-indigo-300 rounded-full font-bold">
            Admin Panel
          </span>
        </button>

        <button
          onClick={() => setActiveTab('ip')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'ip'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-100 dark:hover:bg-[#1A1D24]'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>IP Whitelisting & 2FA</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'audit'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] hover:bg-slate-100 dark:hover:bg-[#1A1D24]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Audit Logs</span>
          <span className="px-1.5 py-0.2 text-[10px] bg-black/30 rounded-full font-bold">
            {auditLogs.length}
          </span>
        </button>
      </div>

      {/* TAB 1: USER ACCOUNTS & ROLE CONTROLS (ADMIN ACTION PANEL) */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Sign Up Policy Banner Notice */}
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-500/30 rounded-xl flex items-start gap-3">
            <Lock className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold text-indigo-700 dark:text-indigo-300">Superadmin Access Policy: </span>
              <span className="text-slate-900 dark:text-[#E0E0E6]">
                Public sign-ups are disabled across this environment. Account creation is strictly authorized via Superadmin user invitations. As an admin, you can invite team members below and dynamically control their assigned security roles.
              </span>
            </div>
          </div>

          {/* User Filter Controls Bar */}
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] p-4 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500 dark:text-[#8E9299]" />
              <input
                type="text"
                placeholder="Search user by name, email, or department..."
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] rounded-lg border border-slate-200 dark:border-[#2A2D35] focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={userRoleFilter}
                onChange={e => setUserRoleFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] rounded-lg border border-slate-200 dark:border-[#2A2D35] focus:outline-none"
              >
                <option value="all">All Roles</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <select
                value={userStatusFilter}
                onChange={e => setUserStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] rounded-lg border border-slate-200 dark:border-[#2A2D35] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="invited">Invited (Pending)</option>
                <option value="inactive">Inactive / Suspended</option>
              </select>

              {canInviteUsers && (
                <button
                  onClick={handleOpenInviteModal}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Invite User</span>
                </button>
              )}
            </div>
          </div>

          {/* Users Admin Control Table */}
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-[#0D0F13] text-slate-500 dark:text-[#8E9299] font-bold uppercase text-[10px] border-b border-slate-200 dark:border-[#2A2D35]">
                  <tr>
                    <th className="p-3.5">User & Profile</th>
                    <th className="p-3.5">Department</th>
                    <th className="p-3.5">Assigned Security Role (Admin Control)</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">MFA</th>
                    <th className="p-3.5">Last Active / Invited</th>
                    <th className="p-3.5 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#2A2D35]">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500 dark:text-[#8E9299]">
                        No user accounts match your search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map(user => {
                      const userRoleObj = roles.find(r => r.id === user.roleId) || roles[0];
                      const isCurrentUser = user.id === currentUser.id;

                      return (
                        <tr key={user.id} className="hover:bg-slate-100 dark:hover:bg-[#1A1D24]/60 transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={user.avatar}
                                alt={user.name}
                                className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-[#2A2D35]"
                              />
                              <div>
                                <div className="font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-1.5">
                                  <span>{user.name}</span>
                                  {isCurrentUser && (
                                    <span className="px-1.5 py-0.2 text-[9px] bg-indigo-500/15 dark:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 font-bold rounded border border-indigo-500/30">
                                      YOU (Active)
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-[#8E9299] font-mono">{user.email}</div>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5 text-slate-900 dark:text-[#E0E0E6] font-medium">
                            {user.department}
                          </td>

                          <td className="p-3.5">
                            {/* Role Control Selector */}
                            {canManageRbac ? (
                              <div className="relative max-w-xs">
                                <select
                                  value={user.roleId}
                                  onChange={e => updateUserRole(user.id, e.target.value)}
                                  disabled={user.roleId === 'super_admin' && currentUser.roleId !== 'super_admin'}
                                  className={`w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border focus:outline-none transition-all cursor-pointer ${userRoleObj.color}`}
                                >
                                  {roles.map(r => (
                                    <option key={r.id} value={r.id} className="bg-white dark:bg-[#14161C] text-slate-900 dark:text-[#E0E0E6]">
                                      {r.name} {r.isSystem ? '(System)' : '(Custom)'}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${userRoleObj.color}`}>
                                {userRoleObj.name}
                              </span>
                            )}
                          </td>

                          <td className="p-3.5">
                            {user.status === 'active' && (
                              <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1 w-fit">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                <span>Active</span>
                              </span>
                            )}
                            {user.status === 'invited' && (
                              <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 w-fit">
                                <Mail className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                <span>Invited (Pending)</span>
                              </span>
                            )}
                            {user.status === 'inactive' && (
                              <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1 w-fit">
                                <AlertCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                                <span>Suspended</span>
                              </span>
                            )}
                          </td>

                          <td className="p-3.5">
                            {user.mfaEnabled ? (
                              <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                                <Key className="w-3 h-3" /> TOTP 2FA
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 dark:text-[#5C5F66]">Disabled</span>
                            )}
                          </td>

                          <td className="p-3.5 text-[11px] text-slate-500 dark:text-[#8E9299]">
                            {user.status === 'invited' ? (
                              <div>
                                <div className="font-semibold text-amber-400">Invited {user.invitedAt || 'Recently'}</div>
                                <div className="text-[10px] text-slate-400 dark:text-[#5C5F66]">By {user.invitedBy || 'Superadmin'}</div>
                              </div>
                            ) : (
                              <span>{user.lastActive}</span>
                            )}
                          </td>

                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Switch Active Session */}
                              <button
                                onClick={() => switchUser(user.id)}
                                title="Switch session to test permissions"
                                className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-[#2A2D35] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>

                              {/* Invite Actions */}
                              {user.status === 'invited' && (
                                <>
                                  <button
                                    onClick={() => {
                                      const link = `https://crm.enterprise-app.com/invite?token=${user.inviteToken || 'inv_token_9821389012389a'}`;
                                      handleCopyInviteLink(link, user.id);
                                    }}
                                    title="Copy Invitation Link"
                                    className="px-2 py-1 text-[11px] font-semibold bg-indigo-500/15 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 rounded hover:bg-indigo-600/25 flex items-center gap-1"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>{copiedTokenUserId === user.id ? 'Copied!' : 'Copy Link'}</span>
                                  </button>

                                  <button
                                    onClick={() => resendInvitation(user.id)}
                                    title="Resend Invitation Token"
                                    className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-[#2A2D35] text-amber-400 hover:text-amber-300"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}

                              {/* Status Toggle (Active / Suspended) */}
                              {user.status !== 'invited' && user.id !== currentUser.id && (
                                <button
                                  onClick={() =>
                                    updateUserStatus(user.id, user.status === 'active' ? 'inactive' : 'active')
                                  }
                                  title={user.status === 'active' ? 'Suspend Account' : 'Reactivate Account'}
                                  className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-[#2A2D35] ${
                                    user.status === 'active' ? 'text-slate-500 dark:text-[#8E9299] hover:text-rose-400' : 'text-emerald-400'
                                  }`}
                                >
                                  {user.status === 'active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                                </button>
                              )}

                              {/* Delete User */}
                              {user.roleId !== 'super_admin' && user.id !== currentUser.id && (
                                <button
                                  onClick={() => deleteUser(user.id)}
                                  title="Delete User Account"
                                  className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ROLES & PERMISSIONS MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map(role => (
              <div
                key={role.id}
                className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${role.color}`}>
                      {role.name}
                    </span>
                    {role.isSystem && (
                      <span className="text-[10px] text-slate-500 dark:text-[#8E9299] uppercase font-semibold">
                        System Default
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-3 leading-relaxed">
                    {role.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-[#2A2D35]">
                    <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-[#8E9299] tracking-wider mb-2">
                      Permissions Granted ({role.permissions.length})
                    </div>

                    <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                      {role.permissions.map(pId => (
                        <span
                          key={pId}
                          className="px-2 py-0.5 text-[10px] bg-slate-50 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] rounded border border-slate-200 dark:border-[#2A2D35] font-mono"
                        >
                          {pId}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {canManageRbac && (
                  <div className="mt-5 pt-3 border-t border-slate-200 dark:border-[#2A2D35] flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleOpenEditRole(role)}
                      className="px-3 py-1 text-xs font-semibold bg-slate-50 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35] rounded hover:bg-slate-200 dark:hover:bg-[#2A2D35] flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit Permissions</span>
                    </button>
                    {!role.isSystem && (
                      <button
                        onClick={() => deleteRole(role.id)}
                        className="px-2 py-1 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: APP COMPONENT, COLUMN & CONTENT CUSTOMIZER (ADMIN PANEL) */}
      {activeTab === 'customizer' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Admin Banner */}
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 dark:bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6]">
                  Admin System & Component Customizer Panel
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-0.5">
                  Make dynamic changes to any application components, table column configurations, global system notices, or content labels across the platform.
                </p>
              </div>
            </div>

            <button
              onClick={resetAppCustomizations}
              className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all self-end sm:self-auto shrink-0"
              title="Reset all component toggles, custom column names, and system labels to initial defaults"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Factory Defaults</span>
            </button>
          </div>

          {/* Section 1: System Content & Branding Customizer */}
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2A2D35] pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6]">
                  Global System Content & Text Labels
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-[#8E9299]">Live Application Updates</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-[#8E9299] font-medium mb-1">Application Title</label>
                <input
                  type="text"
                  value={editingContent.appName}
                  onChange={e => setEditingContent({ ...editingContent, appName: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. Apex Enterprise CRM"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-[#8E9299] font-medium mb-1">Application Subtitle / Tagline</label>
                <input
                  type="text"
                  value={editingContent.appSubtitle}
                  onChange={e => setEditingContent({ ...editingContent, appSubtitle: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. Enterprise Edition"
                />
              </div>

              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-500 dark:text-[#8E9299] font-medium">Global System Announcement Notice</label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingContent.enableBanner}
                      onChange={e => setEditingContent({ ...editingContent, enableBanner: e.target.checked })}
                      className="rounded bg-slate-50 dark:bg-[#1A1D24] border-slate-200 dark:border-[#2A2D35] text-indigo-600 focus:ring-0"
                    />
                    <span className="text-[11px] text-indigo-400 font-semibold">Enable Banner Alert</span>
                  </label>
                </div>
                <input
                  type="text"
                  value={editingContent.systemNotice}
                  onChange={e => setEditingContent({ ...editingContent, systemNotice: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  placeholder="e.g. Quarter-end closing deadline is approaching..."
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-[#8E9299] font-medium mb-1">System Support Email</label>
                <input
                  type="email"
                  value={editingContent.supportEmail}
                  onChange={e => setEditingContent({ ...editingContent, supportEmail: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-[#8E9299] font-medium mb-1">System Footer Attribution Text</label>
                <input
                  type="text"
                  value={editingContent.footerText}
                  onChange={e => setEditingContent({ ...editingContent, footerText: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              {contentSaveSuccess && (
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 animate-fadeIn">
                  <Check className="w-4 h-4" />
                  System content updated successfully!
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  updateSystemContent(editingContent);
                  setContentSaveSuccess(true);
                  setTimeout(() => setContentSaveSuccess(false), 3000);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Save System Content Changes</span>
              </button>
            </div>
          </div>

          {/* Section 2: Table Columns Customizer */}
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-[#2A2D35] pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>Pipeline & Leads Table Column Customizer</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-0.5">
                  Change column labels, toggle column visibility, or adjust column ordering in application data tables.
                </p>
              </div>
              <span className="text-xs text-indigo-400 font-semibold bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                {tableColumns.filter(c => c.visible).length} of {tableColumns.length} Columns Active
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-900 dark:text-[#E0E0E6]">
                <thead className="bg-slate-50 dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] font-semibold uppercase text-[10px] border-b border-slate-200 dark:border-[#2A2D35]">
                  <tr>
                    <th className="p-3 w-16">Priority</th>
                    <th className="p-3">Data Field Key</th>
                    <th className="p-3">Display Column Label (Editable)</th>
                    <th className="p-3 text-center">Visibility</th>
                    <th className="p-3 text-right">Order Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#2A2D35]">
                  {tableColumns.map((col, idx) => (
                    <tr key={col.id} className="hover:bg-slate-100 dark:hover:bg-[#1A1D24]/50">
                      <td className="p-3 font-mono text-slate-500 dark:text-[#8E9299] font-bold text-center">
                        #{idx + 1}
                      </td>
                      <td className="p-3 font-mono text-indigo-600 dark:text-indigo-300">
                        {String(col.key)}
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          value={col.label}
                          onChange={e => updateTableColumn(col.id, { label: e.target.value })}
                          className="w-full max-w-xs p-1.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => updateTableColumn(col.id, { visible: !col.visible })}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 mx-auto ${
                            col.visible
                              ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {col.visible ? (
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
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            disabled={idx === 0}
                            onClick={() => {
                              const nextCols = [...tableColumns];
                              const temp = nextCols[idx];
                              nextCols[idx] = nextCols[idx - 1];
                              nextCols[idx - 1] = temp;
                              reorderTableColumns(nextCols.map((c, i) => ({ ...c, order: i + 1 })));
                            }}
                            className="p-1 rounded bg-slate-50 dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] disabled:opacity-30 disabled:hover:text-slate-500 dark:hover:text-[#8E9299]"
                            title="Move Up"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            disabled={idx === tableColumns.length - 1}
                            onClick={() => {
                              const nextCols = [...tableColumns];
                              const temp = nextCols[idx];
                              nextCols[idx] = nextCols[idx + 1];
                              nextCols[idx + 1] = temp;
                              reorderTableColumns(nextCols.map((c, i) => ({ ...c, order: i + 1 })));
                            }}
                            className="p-1 rounded bg-slate-50 dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] disabled:opacity-30 disabled:hover:text-slate-500 dark:hover:text-[#8E9299]"
                            title="Move Down"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Component Module Toggles */}
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2A2D35] pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
                  <Settings className="w-4 h-4 text-indigo-400" />
                  <span>Application Component & Feature Module Switches</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-0.5">
                  Enable or disable specific UI components and sub-modules application-wide.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {componentsConfig.map(comp => (
                <div
                  key={comp.id}
                  className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                    comp.enabled
                      ? 'bg-slate-50 dark:bg-[#1A1D24] border-slate-200 dark:border-[#2A2D35]'
                      : 'bg-white dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35]/50 opacity-60'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#E0E0E6]">{comp.name}</span>
                      <span className="px-2 py-0.5 text-[9px] uppercase font-semibold bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-500/30">
                        {comp.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#8E9299]">{comp.description}</p>
                  </div>

                  <button
                    onClick={() => toggleComponent(comp.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      comp.enabled
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-200 dark:bg-[#2A2D35] text-slate-600 dark:text-[#8E9299]'
                    }`}
                  >
                    {comp.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Theme Customization Card in Admin Customizer */}
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2A2D35] pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
                  <Settings className="w-4 h-4 text-indigo-400" />
                  <span>Workspace Theme & CSS Variables Mode</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-0.5">
                  Toggle between Sophisticated Dark and Clean Light modes powered by CSS variable injection.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setThemeMode('dark')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    themeMode === 'dark'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
                  }`}
                >
                  Sophisticated Dark
                </button>
                <button
                  onClick={() => setThemeMode('light')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    themeMode === 'light'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]'
                  }`}
                >
                  Clean Light
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: IP WHITELISTING & 2FA */}
      {activeTab === 'ip' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
              <Globe className="w-4 h-4 text-indigo-400" />
              <span>Network IP Range Whitelist</span>
            </h2>

            <form onSubmit={handleAddIp} className="flex gap-2 text-xs">
              <input
                type="text"
                placeholder="e.g. 192.168.1.150 or 10.0.0.0/24"
                value={newIpInput}
                onChange={e => setNewIpInput(e.target.value)}
                className="flex-1 p-2 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-sm"
              >
                Whitelist IP
              </button>
            </form>

            <div className="divide-y divide-slate-200 dark:divide-[#2A2D35] max-h-60 overflow-y-auto">
              {ipWhitelist.map(ip => (
                <div key={ip} className="py-2.5 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-900 dark:text-[#E0E0E6] font-bold">{ip}</span>
                  <button
                    onClick={() => removeIpFromWhitelist(ip)}
                    className="text-rose-400 hover:text-rose-300 text-[11px] font-sans font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-400" />
              <span>Two-Factor Authentication (2FA) Status</span>
            </h2>

            <div className="p-4 bg-slate-50 dark:bg-[#1A1D24] rounded-xl border border-slate-200 dark:border-[#2A2D35] text-xs space-y-2">
              <div className="font-bold text-slate-900 dark:text-[#E0E0E6]">
                User Account MFA Enforcer
              </div>
              <p className="text-slate-500 dark:text-[#8E9299]">
                Current active session user ({currentUser.name}) has 2FA enabled using Time-based One-Time Passcode (TOTP).
              </p>
              <button
                onClick={() => setShowMfaModal(true)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs flex items-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Inspect 2FA QR Code & Backup Keys</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS SECTION */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          {/* Accountability Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setAuditCategoryFilter('all')}
              className={`p-4 rounded-xl border text-left transition-all ${
                auditCategoryFilter === 'all'
                  ? 'bg-indigo-600/15 border-indigo-500/50'
                  : 'bg-white dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35] hover:border-indigo-500/30'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-[#8E9299]">Total Tracked Events</div>
              <div className="text-xl font-bold text-slate-900 dark:text-[#E0E0E6] mt-1 font-mono">{auditCounts.total}</div>
              <div className="text-[10px] text-indigo-400 mt-0.5">Full accountability ledger</div>
            </button>

            <button
              type="button"
              onClick={() => setAuditCategoryFilter('data')}
              className={`p-4 rounded-xl border text-left transition-all ${
                auditCategoryFilter === 'data'
                  ? 'bg-cyan-600/15 border-cyan-500/50'
                  : 'bg-white dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35] hover:border-cyan-500/30'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-[#8E9299]">Data Changes</div>
              <div className="text-xl font-bold text-cyan-400 mt-1 font-mono">{auditCounts.data}</div>
              <div className="text-[10px] text-slate-500 dark:text-[#8E9299] mt-0.5">Leads, tasks, rules & layouts</div>
            </button>

            <button
              type="button"
              onClick={() => setAuditCategoryFilter('permissions')}
              className={`p-4 rounded-xl border text-left transition-all ${
                auditCategoryFilter === 'permissions'
                  ? 'bg-purple-600/15 border-purple-500/50'
                  : 'bg-white dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35] hover:border-purple-500/30'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-[#8E9299]">Permission Modifications</div>
              <div className="text-xl font-bold text-purple-400 mt-1 font-mono">{auditCounts.permissions}</div>
              <div className="text-[10px] text-slate-500 dark:text-[#8E9299] mt-0.5">Roles, invites & access matrix</div>
            </button>

            <button
              type="button"
              onClick={() => setAuditCategoryFilter('exports')}
              className={`p-4 rounded-xl border text-left transition-all ${
                auditCategoryFilter === 'exports'
                  ? 'bg-emerald-600/15 border-emerald-500/50'
                  : 'bg-white dark:bg-[#14161C] border-slate-200 dark:border-[#2A2D35] hover:border-emerald-500/30'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-[#8E9299]">Export Events</div>
              <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">{auditCounts.exports}</div>
              <div className="text-[10px] text-slate-500 dark:text-[#8E9299] mt-0.5">CSV, PNG & PDF downloads</div>
            </button>
          </div>

          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#2A2D35] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-purple-400" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6]">
                    Audit Logs & Accountability Trail
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] text-slate-500 dark:text-[#8E9299] rounded">
                    Showing {filteredAuditLogs.length} of {auditLogs.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[#8E9299] mt-0.5">
                  Tracks data edits, RBAC permission changes, export events, and security settings across all users.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500 dark:text-[#8E9299]" />
                  <input
                    type="text"
                    placeholder="Search user, action, IP, details..."
                    value={auditSearch}
                    onChange={e => setAuditSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <select
                  value={auditModuleFilter}
                  onChange={e => setAuditModuleFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:outline-none"
                >
                  <option value="all">All Modules</option>
                  {auditModules.map(mod => (
                    <option key={mod} value={mod}>{mod}</option>
                  ))}
                </select>

                <select
                  value={auditStatusFilter}
                  onChange={e => setAuditStatusFilter(e.target.value as 'all' | 'success' | 'warning' | 'denied')}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                  <option value="denied">Denied</option>
                </select>

                <button
                  onClick={handleExportAuditLogsCsv}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {([
                { id: 'all', label: 'All Events' },
                { id: 'data', label: 'Data Changes' },
                { id: 'permissions', label: 'Permission Modifications' },
                { id: 'exports', label: 'Export Events' },
                { id: 'security', label: 'Security & Hosting' },
              ] as const).map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAuditCategoryFilter(cat.id)}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    auditCategoryFilter === cat.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-[#1A1D24] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-[#0D0F13] text-slate-500 dark:text-[#8E9299] font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">Timestamp</th>
                    <th className="p-2.5">User & Role</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Action</th>
                    <th className="p-2.5">Module</th>
                    <th className="p-2.5">IP Address</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Details</th>
                    <th className="p-2.5 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#2A2D35]">
                  {filteredAuditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500 dark:text-[#8E9299]">
                        No audit log events match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredAuditLogs.map(log => {
                      const cat = getAuditCategory(log);
                      const catStyles =
                        cat === 'data'
                          ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                          : cat === 'permissions'
                          ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30'
                          : cat === 'exports'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
                      const catLabel =
                        cat === 'data'
                          ? 'Data Change'
                          : cat === 'permissions'
                          ? 'Permission'
                          : cat === 'exports'
                          ? 'Export'
                          : 'Security';

                      return (
                        <tr
                          key={log.id}
                          onClick={() => setSelectedAuditLog(log)}
                          className="hover:bg-slate-100 dark:hover:bg-[#1A1D24]/60 cursor-pointer transition-colors"
                        >
                          <td className="p-2.5 text-[11px] font-mono text-slate-500 dark:text-[#8E9299] whitespace-nowrap">{log.timestamp}</td>
                          <td className="p-2.5">
                            <div className="font-bold text-slate-900 dark:text-[#E0E0E6]">{log.userName}</div>
                            <div className="text-[10px] text-slate-500 dark:text-[#8E9299]">{log.userRole}</div>
                          </td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 text-[10px] font-semibold rounded border whitespace-nowrap ${catStyles}`}>
                              {catLabel}
                            </span>
                          </td>
                          <td className="p-2.5 font-mono text-indigo-600 dark:text-indigo-400 font-bold whitespace-nowrap">{log.action}</td>
                          <td className="p-2.5 text-slate-900 dark:text-[#E0E0E6] whitespace-nowrap">{log.module}</td>
                          <td className="p-2.5 font-mono text-slate-500 dark:text-[#8E9299]">{log.ipAddress}</td>
                          <td className="p-2.5">
                            <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                              log.status === 'success'
                                ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : log.status === 'warning'
                                ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            }`}>
                              {log.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-500 dark:text-[#8E9299] text-[11px] max-w-xs truncate">{log.details}</td>
                          <td className="p-2.5 text-right">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setSelectedAuditLog(log);
                              }}
                              className="p-1.5 rounded bg-slate-50 dark:bg-[#1A1D24] hover:bg-indigo-600 text-slate-500 dark:text-[#8E9299] hover:text-white border border-slate-200 dark:border-[#2A2D35]"
                              title="Inspect full audit entry"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Entry Detail Inspector Modal */}
          {selectedAuditLog && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl shadow-2xl max-w-lg w-full p-6 text-slate-900 dark:text-[#E0E0E6] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2A2D35] pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold">Audit Log Record Details</h3>
                  </div>
                  <button
                    onClick={() => setSelectedAuditLog(null)}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-[#2A2D35] text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-slate-50 dark:bg-[#1A1D24] rounded-lg border border-slate-200 dark:border-[#2A2D35]">
                    <div className="text-[10px] text-slate-500 dark:text-[#8E9299]">Action</div>
                    <div className="font-mono font-bold text-indigo-400 mt-0.5">{selectedAuditLog.action}</div>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-[#1A1D24] rounded-lg border border-slate-200 dark:border-[#2A2D35]">
                    <div className="text-[10px] text-slate-500 dark:text-[#8E9299]">Timestamp</div>
                    <div className="font-mono text-slate-900 dark:text-[#E0E0E6] mt-0.5">{selectedAuditLog.timestamp}</div>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-[#1A1D24] rounded-lg border border-slate-200 dark:border-[#2A2D35]">
                    <div className="text-[10px] text-slate-500 dark:text-[#8E9299]">Actor & Role</div>
                    <div className="font-bold text-slate-900 dark:text-[#E0E0E6] mt-0.5">{selectedAuditLog.userName} ({selectedAuditLog.userRole})</div>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-[#1A1D24] rounded-lg border border-slate-200 dark:border-[#2A2D35]">
                    <div className="text-[10px] text-slate-500 dark:text-[#8E9299]">Module & IP</div>
                    <div className="text-slate-900 dark:text-[#E0E0E6] mt-0.5">{selectedAuditLog.module} · <span className="font-mono">{selectedAuditLog.ipAddress}</span></div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-[#1A1D24] rounded-xl border border-slate-200 dark:border-[#2A2D35] text-xs space-y-1">
                  <div className="text-[10px] text-slate-500 dark:text-[#8E9299] font-semibold uppercase">Full Event Payload</div>
                  <p className="text-slate-900 dark:text-[#E0E0E6] leading-relaxed">{selectedAuditLog.details}</p>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-[#2A2D35]">
                  <button
                    onClick={() => setSelectedAuditLog(null)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* INVITE USER MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto text-slate-900 dark:text-[#E0E0E6]">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2A2D35] pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-[#E0E0E6]">
                  Invite Internal Team Member
                </h3>
              </div>
              <button onClick={() => setShowInviteModal(false)}>
                <X className="w-5 h-5 text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]" />
              </button>
            </div>

            {!createdInviteInfo ? (
              <form onSubmit={handleSendInvite} className="space-y-4 mt-4 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-[11px] text-slate-500 dark:text-[#8E9299]">
                  <p className="font-semibold text-indigo-700 dark:text-indigo-300 mb-0.5">Superadmin Invitation Policy</p>
                  No public registration form exists. An invitation link with a unique security token will be generated for the user.
                </div>

                <div>
                  <label className="block font-semibold text-slate-900 dark:text-[#E0E0E6] mb-1">
                    Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={inviteName}
                    onChange={e => setInviteName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-900 dark:text-[#E0E0E6] mb-1">
                    Corporate Email Address <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. s.jenkins@enterprise-crm.io"
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#5C5F66] focus:border-indigo-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-900 dark:text-[#E0E0E6] mb-1">
                    Department
                  </label>
                  <select
                    value={inviteDepartment}
                    onChange={e => setInviteDepartment(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Global Sales">Global Sales</option>
                    <option value="Executive Operations">Executive Operations</option>
                    <option value="Enterprise Accounts">Enterprise Accounts</option>
                    <option value="Customer Success">Customer Success</option>
                    <option value="Security & Compliance">Security & Compliance</option>
                    <option value="Engineering & DevOps">Engineering & DevOps</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-900 dark:text-[#E0E0E6] mb-1">
                    Assign System Security Role <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={inviteRoleId}
                    onChange={e => setInviteRoleId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6] focus:border-indigo-500 focus:outline-none"
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.permissions.length} permissions)
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-500 dark:text-[#8E9299] mt-1">
                    {roles.find(r => r.id === inviteRoleId)?.description}
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-[#2A2D35]">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-4 py-2 bg-slate-50 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-[#2A2D35]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-md shadow-indigo-600/30 flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Generate & Issue Invite Token</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Invitation Result View */
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6]">
                    User Invitation Issued Successfully!
                  </h4>
                  <p className="text-slate-500 dark:text-[#8E9299] mt-1">
                    An account placeholder for <strong className="text-slate-900 dark:text-[#E0E0E6]">{createdInviteInfo.user.name}</strong> ({createdInviteInfo.user.email}) has been created in pending state.
                  </p>
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 dark:text-[#8E9299] mb-1">
                    Secure Cryptographic Invite Link:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={createdInviteInfo.inviteLink}
                      className="flex-1 p-2 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg font-mono text-[11px] text-indigo-700 dark:text-indigo-300 select-all"
                    />
                    <button
                      onClick={() => handleCopyInviteLink(createdInviteInfo.inviteLink)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg flex items-center gap-1.5 shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedTokenUserId ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-[#2A2D35]">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatedInviteInfo(null);
                      setInviteName('');
                      setInviteEmail('');
                    }}
                    className="text-xs text-indigo-400 font-semibold hover:underline"
                  >
                    + Invite Another Member
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE / EDIT ROLE MODAL */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl shadow-2xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2A2D35] pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-[#E0E0E6]">
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create Custom Security Role'}
              </h3>
              <button onClick={() => setShowRoleModal(false)}>
                <X className="w-5 h-5 text-slate-500 dark:text-[#8E9299] hover:text-slate-900 dark:hover:text-[#E0E0E6]" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-900 dark:text-[#E0E0E6] mb-1">
                  Role Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Regional Sales Lead"
                  value={roleName}
                  onChange={e => setRoleName(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-900 dark:text-[#E0E0E6] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="Scope of authority..."
                  value={roleDesc}
                  onChange={e => setRoleDesc(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-900 dark:text-[#E0E0E6]"
                />
              </div>

              {/* Permissions Checklist */}
              <div>
                <label className="block font-semibold text-slate-900 dark:text-[#E0E0E6] mb-2">
                  Select Granular Permissions ({selectedPermissions.length} selected)
                </label>

                <div className="space-y-3 max-h-60 overflow-y-auto p-3 bg-slate-50 dark:bg-[#1A1D24] rounded-xl border border-slate-200 dark:border-[#2A2D35]">
                  {SYSTEM_PERMISSIONS.map(perm => {
                    const isChecked = selectedPermissions.includes(perm.id);
                    return (
                      <label key={perm.id} className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => togglePermission(perm.id)}
                          className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-[#E0E0E6]">
                            {perm.name} <span className="text-[10px] text-indigo-400 font-mono">({perm.id})</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-[#8E9299]">
                            {perm.description}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-[#2A2D35]">
                <button
                  type="button"
                  onClick={() => setShowRoleModal(false)}
                  className="px-4 py-2 bg-slate-50 dark:bg-[#1A1D24] text-slate-900 dark:text-[#E0E0E6] font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-[#2A2D35]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-md shadow-indigo-600/30"
                >
                  Save Role & Update Policy Matrix
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MFA QR CODE MODAL */}
      {showMfaModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center text-slate-900 dark:text-[#E0E0E6]">
            <h3 className="text-base font-bold text-slate-900 dark:text-[#E0E0E6]">
              Two-Factor Authentication Setup
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#8E9299] mt-1">
              Scan with Google Authenticator or Authy
            </p>

            <div className="my-4 p-4 bg-white border border-slate-200 rounded-xl inline-block shadow-inner">
              <div className="w-36 h-36 bg-slate-900 text-white p-2 flex items-center justify-center font-mono text-[10px] text-center">
                [TOTP QR CODE MATRIX SIMULATOR]
              </div>
            </div>

            <div className="text-[11px] font-mono bg-slate-50 dark:bg-[#1A1D24] p-2 rounded text-slate-900 dark:text-[#E0E0E6] border border-slate-200 dark:border-[#2A2D35]">
              Secret Key: JBSWY3DPEHPK3PXP
            </div>

            <button
              onClick={() => setShowMfaModal(false)}
              className="mt-4 w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

