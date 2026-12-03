import React, { useState, useEffect } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  Server,
  Zap,
  RefreshCw,
  HardDrive,
  Cpu,
  FileCode,
  Copy,
  Check,
  Database,
  CheckCircle2,
  Flame,
  Download,
  Package,
  FileText,
} from 'lucide-react';

interface SystemDiagnostics {
  platform: string;
  release: string;
  arch: string;
  hostname: string;
  nodeVersion: string;
  uptimeSeconds: number;
  totalMemMB: number;
  freeMemMB: number;
  ramUsagePercent: number;
  cpuCores: number;
  cpuUsagePercent: number;
  dbEngine: string;
  dbSizeMB: number;
  persistedProspectsCount: number;
  osmLiveProspectsCount: number;
  cronRefreshEnabled: boolean;
  ollamaConfigured: boolean;
  geminiConfigured: boolean;
  emailConfigured: boolean;
}

export const CloudwaysStackView: React.FC = () => {
  const {
    cloudwaysStack,
    purgeVarnishCache,
    flushRedisCache,
    toggleCdn,
    hasPermission,
  } = useCRM();

  const [activeConfigTab, setActiveConfigTab] = useState<
    'windows' | 'pm2' | 'caddy' | 'tunnel' | 'postgres' | 'nginx' | 'varnish' | 'docker'
  >('windows');
  const [copiedCode, setCopiedCode] = useState(false);
  const [diagnostics, setDiagnostics] = useState<SystemDiagnostics | null>(null);
  const [loadingDiag, setLoadingDiag] = useState(false);

  const canManageHosting = hasPermission('hosting:manage_cloudways');

  const fetchDiagnostics = async () => {
    setLoadingDiag(true);
    try {
      const res = await fetch('/api/system/status');
      if (res.ok) {
        setDiagnostics(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch server status:', err);
    } finally {
      setLoadingDiag(false);
    }
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  const windowsBatCode = `@echo off
REM Zero-Cost Windows 11 On-Premise CRM Launcher
echo Installing dependencies and building production bundle...
call npm install
call npm run build

echo Starting CRM on port 3000 (SQLite + Express + Vite)...
set NODE_ENV=production
set PORT=3000
node dist\\server.cjs
pause`;

  const pm2EcosystemCode = `// ecosystem.config.cjs - Zero-cost 24/7 Process Manager (npm install -g pm2)
module.exports = {
  apps: [
    {
      name: "enterprise-crm",
      script: "dist/server.cjs",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3000
      }
    }
  ]
};
// Run on Windows 11 / WSL2:
//   pm2 start ecosystem.config.cjs
//   pm2 save`;

  const caddyfileCode = `# Caddyfile - Free Reverse Proxy with Automatic Let's Encrypt HTTPS
crm.yourdomain.com {
    reverse_proxy 127.0.0.1:3000
}

# Or local office LAN access on port 80:
:80 {
    reverse_proxy 127.0.0.1:3000
}`;

  const cloudflaredCode = `# Zero-Cost Remote Access Without Static IP or Port Forwarding
# 1. Download cloudflared for Windows (free): https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
# 2. Authenticate once (free Cloudflare account):
cloudflared tunnel login

# 3. Create & route tunnel to your local Windows 11 CRM server:
cloudflared tunnel create crm-local
cloudflared tunnel route dns crm-local crm.yourdomain.com
cloudflared tunnel run --url http://127.0.0.1:3000 crm-local`;

  const postgresSqlCode = `-- Optional Local PostgreSQL Community Edition Schema ($0 License)
-- Download free installer for Windows 11: https://www.postgresql.org/download/windows/

CREATE TABLE IF NOT EXISTS crm_state (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prospects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  industry TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL,
  employee_count INTEGER NOT NULL DEFAULT 25,
  revenue TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_title TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  estimated_lead_score INTEGER NOT NULL DEFAULT 75,
  opened_post_launch BOOLEAN NOT NULL DEFAULT FALSE,
  refreshed_from_web BOOLEAN NOT NULL DEFAULT FALSE,
  last_web_indexed_at TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'City',
  osm_id TEXT,
  source TEXT NOT NULL DEFAULT 'OpenStreetMap',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`;

  const nginxConfigCode = `# Reverse Proxy - Nginx Configuration (Linux / WSL2)
server {
    listen 80;
    server_name crm.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}`;

  const varnishVclCode = `# Optional Varnish Cache Rules (Exclude /api/ routes)
vcl 4.1;
backend default {
    .host = "127.0.0.1";
    .port = "3000";
}
sub vcl_recv {
    if (req.url ~ "^/api/") {
        return (pass);
    }
    return (hash);
}`;

  const dockerComposeCode = `version: '3.8'
services:
  crm-app:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./data:/app/data
    environment:
      - NODE_ENV=production
      - PORT=3000
    restart: always`;

  const getActiveCode = () => {
    switch (activeConfigTab) {
      case 'windows':
        return windowsBatCode;
      case 'pm2':
        return pm2EcosystemCode;
      case 'caddy':
        return caddyfileCode;
      case 'tunnel':
        return cloudflaredCode;
      case 'postgres':
        return postgresSqlCode;
      case 'nginx':
        return nginxConfigCode;
      case 'varnish':
        return varnishVclCode;
      default:
        return dockerComposeCode;
    }
  };

  const getActiveFilename = () => {
    switch (activeConfigTab) {
      case 'windows':
        return 'start-windows.bat';
      case 'pm2':
        return 'ecosystem.config.cjs';
      case 'caddy':
        return 'Caddyfile';
      case 'tunnel':
        return 'cloudflared-setup.bat';
      case 'postgres':
        return 'postgres-schema.sql';
      case 'nginx':
        return 'nginx.conf';
      case 'varnish':
        return 'varnish.vcl';
      default:
        return 'docker-compose.yml';
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(getActiveCode());
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDownloadActiveScript = () => {
    const content = getActiveCode();
    const filename = getActiveFilename();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <Flame className="w-4 h-4 text-emerald-400" />
              <span>$0 Self-Hosted Infrastructure Stack</span>
            </div>
            <h1 className="text-xl font-bold mt-1 text-slate-100">
              On-Premise Windows 11 / Linux Zero-Subscription Runtime
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Live Node.js + Built-in SQLite WAL storage + OpenStreetMap Prospect Engine + Free IMAP/SMTP + Optional Local Ollama AI. Zero recurring SaaS fees.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDiagnostics}
              disabled={loadingDiag}
              className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold rounded-lg flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDiag ? 'animate-spin' : ''}`} />
              <span>Refresh Host Metrics</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Server Specs & Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Live Runtime Identity */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-500" />
              <span>Live Host Environment</span>
            </span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold px-2 py-0.5 rounded">
              $0 / month
            </span>
          </div>

          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">OS / Arch:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                {diagnostics ? `${diagnostics.platform} (${diagnostics.arch})` : 'Loading...'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Node.js Runtime:</span>
              <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                {diagnostics?.nodeVersion || 'v22+'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Database Engine:</span>
              <span className="font-semibold">{diagnostics?.dbEngine || 'SQLite WAL'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">DB Storage / OSM Cache:</span>
              <span className="font-mono">
                {diagnostics ? `${diagnostics.dbSizeMB} MB (${diagnostics.persistedProspectsCount} prospects)` : '...'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Resource Utilization */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-500" />
              <span>Real-Time Server Load</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              {diagnostics ? `${diagnostics.cpuCores} vCPUs` : ''}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1 text-slate-600 dark:text-slate-400">
                <span>CPU Load:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {diagnostics ? `${diagnostics.cpuUsagePercent}%` : `${cloudwaysStack.cpuUsage}%`}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full"
                  style={{ width: `${diagnostics?.cpuUsagePercent ?? cloudwaysStack.cpuUsage}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1 text-slate-600 dark:text-slate-400">
                <span>RAM Utilization ({diagnostics ? `${diagnostics.totalMemMB} MB` : 'System'}):</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {diagnostics ? `${diagnostics.ramUsagePercent}%` : `${cloudwaysStack.ramUsage}%`}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-purple-600 h-full rounded-full"
                  style={{ width: `${diagnostics?.ramUsagePercent ?? cloudwaysStack.ramUsage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Zero-Cost Modules Status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-500" />
              <span>Zero-Cost Services Status</span>
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">SQLite Local Persistence:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">OpenStreetMap Prospect Sync:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {diagnostics?.cronRefreshEnabled ? 'Daily Cron Active' : 'Manual'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Free IMAP / SMTP Mail:</span>
              <span className={`font-bold ${diagnostics?.emailConfigured ? 'text-emerald-500' : 'text-amber-500'}`}>
                {diagnostics?.emailConfigured ? 'Connected' : 'Configure in Integrations'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">AI Drafter Engine:</span>
              <span className="font-mono text-[11px] text-indigo-500 font-bold">
                {diagnostics?.ollamaConfigured ? 'Ollama Local' : diagnostics?.geminiConfigured ? 'Gemini Free Tier' : 'Built-in Template'}
              </span>
            </div>
            {canManageHosting && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={purgeVarnishCache}
                  className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg text-[11px] flex items-center justify-center gap-1"
                >
                  <Zap className="w-3 h-3 text-amber-500" />
                  <span>Flush Cache</span>
                </button>
                <button
                  onClick={flushRedisCache}
                  className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg text-[11px] flex items-center justify-center gap-1"
                >
                  <HardDrive className="w-3 h-3 text-purple-500" />
                  <span>Reset Stats</span>
                </button>
                <button
                  onClick={toggleCdn}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold ${
                    cloudwaysStack.cdnActive ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-800'
                  }`}
                >
                  {cloudwaysStack.cdnActive ? 'Edge On' : 'Edge Off'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 1-CLICK DEPLOYMENT BUNDLE & DOCUMENTS DOWNLOAD */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Download Full Deployment Kit &amp; Documents</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Download the complete source code, Windows 11 scripts, PostgreSQL schema, Solution Design Document, and Secretary Deployment Guide.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 self-start sm:self-auto">
            Excludes .env &amp; private local DB
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <a
            href="/api/deployment/bundle.zip"
            download="enterprise-crm-deployment-bundle.zip"
            className="p-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/25 transition-all flex items-center justify-between gap-3 group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Package className="w-4 h-4 shrink-0" />
                <span>Complete Code + Scripts (.zip)</span>
              </div>
              <div className="text-[11px] text-indigo-100 mt-1">
                Full app code, deploy/, db/ &amp; docs/ ready for Windows 11
              </div>
            </div>
            <Download className="w-4 h-4 shrink-0 group-hover:translate-y-0.5 transition-transform" />
          </a>

          <a
            href="/api/deployment/docs/sdd"
            download="Solution-Design-Document.md"
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 transition-all flex items-center justify-between gap-3 group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Solution Design Document</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Architecture diagram, stack &amp; security design (.md)
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 group-hover:translate-y-0.5 transition-transform" />
          </a>

          <a
            href="/api/deployment/docs/guide"
            download="Deployment-Guide-Step-by-Step.md"
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 transition-all flex items-center justify-between gap-3 group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Secretary Deployment Guide</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Click-by-click setup &amp; configuration steps (.md)
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 group-hover:translate-y-0.5 transition-transform" />
          </a>
        </div>
      </div>

      {/* WINDOWS 11 & ZERO-COST DEPLOYMENT GENERATOR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileCode className="w-5 h-5 text-emerald-600" />
              <span>Windows 11 &amp; Zero-Cost Self-Hosting Deployment Scripts</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ready-to-run launcher, PM2 daemon, Caddy free SSL, Cloudflare Tunnel remote access, and local PostgreSQL schema.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadActiveScript}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-2 shadow-sm transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Download {getActiveFilename()}</span>
            </button>
            <button
              onClick={handleCopyCode}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg flex items-center gap-2 shadow-md shadow-indigo-600/30 transition-all"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? 'Copied Script!' : 'Copy Config Snippet'}</span>
            </button>
          </div>
        </div>

        {/* Configuration Selector Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2 text-xs">
          {(
            [
              { id: 'windows', label: 'start-windows.bat' },
              { id: 'pm2', label: 'PM2 (24/7 Daemon)' },
              { id: 'caddy', label: 'Caddyfile (Free SSL)' },
              { id: 'tunnel', label: 'Cloudflare Tunnel ($0)' },
              { id: 'postgres', label: 'PostgreSQL Schema' },
              { id: 'nginx', label: 'nginx.conf' },
              { id: 'varnish', label: 'varnish.vcl' },
              { id: 'docker', label: 'docker-compose.yml' },
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveConfigTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeConfigTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Code Editor Preview */}
        <div className="bg-slate-950 text-slate-100 p-4 rounded-xl font-mono text-xs overflow-x-auto border border-slate-800 shadow-inner max-h-80">
          <pre>{getActiveCode()}</pre>
        </div>
      </div>
    </div>
  );
};
