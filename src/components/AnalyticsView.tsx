import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  BarChart3,
  Download,
  FileText,
  TrendingUp,
  DollarSign,
  Users,
  PieChart as PieChartIcon,
  Calendar,
  Lock,
  Printer,
  X,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const conversionFunnelData = [
  { stage: 'New Leads', count: 140, fill: '#6366f1' },
  { stage: 'Contacted', count: 98, fill: '#06b6d4' },
  { stage: 'Qualified', count: 64, fill: '#a855f7' },
  { stage: 'Proposal Sent', count: 42, fill: '#f59e0b' },
  { stage: 'Negotiation', count: 28, fill: '#f97316' },
  { stage: 'Closed Won', count: 22, fill: '#10b981' },
];

const teamPerformanceData = [
  { name: 'Marcus Thorne', deals: 14, revenue: 520000, target: 450000 },
  { name: 'Sophia Chen', deals: 11, revenue: 410000, target: 380000 },
  { name: 'David Miller', deals: 8, revenue: 260000, target: 250000 },
  { name: 'Eleanor Vance', deals: 6, revenue: 310000, target: 300000 },
];

const leadSourceData = [
  { name: 'Inbound Demo', value: 42, color: '#4f46e5' },
  { name: 'Partner Referral', value: 28, color: '#10b981' },
  { name: 'Organic Search', value: 18, color: '#06b6d4' },
  { name: 'Email Campaign', value: 12, color: '#f59e0b' },
];

export const AnalyticsView: React.FC = () => {
  const { leads, hasPermission, currentRole, addAuditLog } = useCRM();
  const [dateRange, setDateRange] = useState('q3_2026');
  const [showExportModal, setShowExportModal] = useState(false);

  const canViewFinancials = hasPermission('reports:view_financials');
  const canExport = hasPermission('reports:export');

  const totalWon = leads.filter(l => l.stage === 'closed_won').reduce((s, l) => s + l.dealValue, 0);
  const avgCycleDays = 18.5;

  const handleExportCSV = () => {
    addAuditLog('EXPORT_REPORTS', 'Analytics & Reports', 'success', 'Downloaded CSV sales lead conversion report.');
    
    // 1. Conversion Funnel Summary
    const funnelHeader = 'LEAD CONVERSION FUNNEL SUMMARY\nStage,Lead Count,Conversion Share (%)\n';
    const totalLeadsCount = leads.length || 1;
    const funnelRows = conversionFunnelData.map(f => {
      const share = ((f.count / totalLeadsCount) * 100).toFixed(1);
      return `"${f.stage}",${f.count},${share}%`;
    }).join('\n');

    // 2. Detailed Lead Conversion Records
    const leadsHeader = '\n\nDETAILED LEAD CONVERSION RECORDS\nLead ID,Company Name,Contact Name,Email,Phone,Sales Stage,Deal Value ($),Win Probability (%),Lead Score,Conversion Status,Assigned Rep,Lead Source,Date Added\n';
    const leadsRows = leads.map(l => {
      const conversionStatus = l.stage === 'closed_won' ? 'Converted (Won)' : l.stage === 'closed_lost' ? 'Lost' : 'In Progress';
      return `"${l.id}","${(l.companyName || '').replace(/"/g, '""')}","${(l.contactName || '').replace(/"/g, '""')}","${l.email || ''}","${l.phone || 'N/A'}","${l.stage.replace('_', ' ').toUpperCase()}",${l.dealValue || 0},${l.probability || 0},${l.leadScore || 0},"${conversionStatus}","${l.assignedToName || ''}","${l.source || ''}","${l.createdAt || ''}"`;
    }).join('\n');

    const csvContent = funnelHeader + funnelRows + leadsHeader + leadsRows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `lead_conversion_report_${dateRange}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportModal(false);
  };

  const handleDownloadPDFDocument = () => {
    addAuditLog('EXPORT_REPORTS', 'Analytics & Reports', 'success', 'Downloaded formatted Executive Sales Report document.');
    const reportHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Executive Sales Performance Report - ${dateRange.toUpperCase()}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #1e293b; background: #fff; }
          .header { border-b: 2px solid #4f46e5; padding-bottom: 15px; margin-bottom: 25px; display: flex; justify-content: space-between; align-items: center; }
          .title { font-size: 24px; font-weight: bold; color: #0f172a; }
          .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
          .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 30px; }
          .kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; text-align: center; }
          .kpi-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; }
          .kpi-value { font-size: 22px; font-weight: bold; color: #4f46e5; margin-top: 5px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
          th { background: #f1f5f9; font-weight: bold; text-transform: uppercase; font-size: 10px; color: #475569; }
          tr:nth-child(even) { background: #f8fafc; }
          .footer { margin-top: 40px; border-t: 1px solid #e2e8f0; pt: 15px; font-size: 10px; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">Apex Enterprise CRM</div>
            <div class="subtitle">Executive Sales Performance Report • Filter: ${dateRange.replace('_', ' ').toUpperCase()}</div>
          </div>
          <div style="font-size: 11px; color: #64748b;">
            Generated: ${new Date().toLocaleString()}
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Total Closed Revenue</div>
            <div class="kpi-value">$${totalWon.toLocaleString()}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Average Sales Cycle</div>
            <div class="kpi-value">${avgCycleDays} Days</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Pipeline Win Rate</div>
            <div class="kpi-value">34.2%</div>
          </div>
        </div>

        <h3>Active Pipeline Deals</h3>
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Contact Person</th>
              <th>Stage</th>
              <th>Deal Value ($)</th>
              <th>Win Probability</th>
              <th>AI Score</th>
              <th>Account Rep</th>
            </tr>
          </thead>
          <tbody>
            ${leads.map(l => `
              <tr>
                <td><strong>${l.companyName}</strong></td>
                <td>${l.contactName} (${l.email})</td>
                <td>${l.stage.replace('_', ' ').toUpperCase()}</td>
                <td>$${l.dealValue.toLocaleString()}</td>
                <td>${l.probability}%</td>
                <td>${l.leadScore}/100</td>
                <td>${l.assignedToName}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          Apex CRM Enterprise Edition • SOC2 Security Verified • Nginx + Varnish + Redis Optimized Stack
        </div>
      </body>
      </html>
    `;
    const blob = new Blob([reportHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `executive_sales_report_${dateRange}.html`;
    a.click();
    setShowExportModal(false);
  };

  if (!canViewFinancials) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center max-w-lg mx-auto my-12 shadow-sm">
        <Lock className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Access Restricted: Financial Reporting
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Your active security role ({currentRole.name}) does not hold permission <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-indigo-600">reports:view_financials</code>. Switch user to Super Admin or Sales Manager to inspect executive financial analytics.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Sales Performance Analytics & Reporting
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time conversion funnels, deal velocity, sales leaderboard, and ROI by lead source.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
            className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 font-medium"
          >
            <option value="this_month">This Month (July 2026)</option>
            <option value="q3_2026">Q3 2026 Forecast</option>
            <option value="ytd_2026">Year to Date (YTD)</option>
          </select>

          {canExport && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportCSV}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all cursor-pointer"
                title="Export current lead conversion data as CSV"
                id="analytics-download-report-btn"
              >
                <Download className="w-4 h-4" />
                <span>Download Report (CSV)</span>
              </button>

              <button
                onClick={() => setShowExportModal(true)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                title="More report export formats"
              >
                <FileText className="w-4 h-4 text-indigo-500" />
                <span>Formats</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Top Key Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Closed Revenue</div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            ${totalWon.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">118% of monthly quota target</div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Avg Sales Cycle Time</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            {avgCycleDays} Days
          </div>
          <div className="text-[11px] text-emerald-600 mt-0.5">3.2 days faster than industry benchmark</div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Pipeline Win Rate</div>
          <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
            34.2%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">High-intent qualified leads</div>
        </div>
      </div>

      {/* Charts Row 1: Conversion Funnel & Team Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Conversion Funnel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Pipeline Stage Conversion Funnel
            </h2>
            {canExport && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-2.5 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-800 rounded-lg flex items-center gap-1 transition-colors"
                title="Download conversion funnel data as CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Volume of leads advancing through each sales stage
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conversionFunnelData} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis dataKey="stage" type="category" tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {conversionFunnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales Team Leaderboard */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
            Sales Rep Revenue & Quota Attainment
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Closed revenue vs quota target per account executive
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamPerformanceData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" tickFormatter={v => `$${v / 1000}k`} />
                <Tooltip formatter={(val: any) => [`$${Number(val).toLocaleString()}`]} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="revenue" name="Closed Revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="target" name="Quota Target" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Lead Source ROI Pie Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
          Lead Source Distribution & Channel ROI
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Breakdown of closed enterprise deals by initial acquisition channel
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={leadSourceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {leadSourceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => [`${val}%`, 'Share']} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            {leadSourceData.map(src => (
              <div key={src.name} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: src.color }} />
                  <span className="font-bold text-slate-900 dark:text-slate-100">{src.name}</span>
                </div>
                <div className="font-bold text-slate-800 dark:text-slate-200">
                  {src.value}% Share
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* EXPORT REPORT MODAL */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Export Sales Performance Summary
              </h3>
              <button onClick={() => setShowExportModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="space-y-4 mt-4 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Choose your export format. CSV exports raw pipeline entries, while PDF generates an executive presentation summary.
              </p>

              <div className="space-y-2.5">
                <button
                  onClick={handleExportCSV}
                  className="w-full p-3 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-xl flex items-center justify-between hover:bg-indigo-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <div className="text-left">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Download Raw CSV Dataset</div>
                      <div className="text-[10px] text-slate-500">Includes all lead scores, stages, values, and reps</div>
                    </div>
                  </div>
                  <Download className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                </button>

                <button
                  onClick={handleDownloadPDFDocument}
                  className="w-full p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between hover:bg-emerald-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <div className="text-left">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Download Executive Report Document</div>
                      <div className="text-[10px] text-slate-500">Formatted summary with KPI breakdown</div>
                    </div>
                  </div>
                  <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </button>

                <button
                  onClick={() => {
                    addAuditLog('PRINT_EXECUTIVE_PDF', 'Analytics & Reports', 'success', 'Generated print-ready executive sales performance PDF.');
                    window.print();
                    setShowExportModal(false);
                  }}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Printer className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                    <div className="text-left">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Print / Save as PDF via Browser</div>
                      <div className="text-[10px] text-slate-500">Opens browser print preview window</div>
                    </div>
                  </div>
                  <Printer className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
