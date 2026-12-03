import React, { useState } from 'react';
import { Lead } from '../types/crm';
import { useCRM } from '../context/CRMContext';
import {
  Sparkles,
  Send,
  Copy,
  Check,
  RefreshCw,
  FileText,
  MessageSquare,
  Zap,
  Info,
  CheckCircle2,
  ChevronDown,
  Sliders,
  Mail,
  ShieldCheck,
  Building2,
  User,
  DollarSign,
  AlertCircle,
} from 'lucide-react';

interface AIEmailDrafterProps {
  lead: Lead;
  onEmailLogged?: () => void;
}

export const AIEmailDrafter: React.FC<AIEmailDrafterProps> = ({ lead, onEmailLogged }) => {
  const { addLeadNote, addAuditLog, sendRealEmail } = useCRM();

  // Generator Options
  const [goal, setGoal] = useState<string>('Follow-up & Next Steps');
  const [tone, setTone] = useState<string>('Professional & Consultative');
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [preferLocalOllama, setPreferLocalOllama] = useState<boolean>(false);

  // Generation State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Generated Result
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [personalizedKeyPoints, setPersonalizedKeyPoints] = useState<string[]>([]);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>('Gemini Free Tier / Local Ollama');

  // Action states
  const [copiedSubject, setCopiedSubject] = useState<boolean>(false);
  const [copiedBody, setCopiedBody] = useState<boolean>(false);
  const [isSavedToNotes, setIsSavedToNotes] = useState<boolean>(false);
  const [isSendingSmtp, setIsSendingSmtp] = useState<boolean>(false);
  const [actionSuccessToast, setActionSuccessToast] = useState<string | null>(null);

  const goalOptions = [
    { value: 'Follow-up & Next Steps', label: 'Follow-up & Next Steps' },
    { value: 'Initial Introduction & Value Prop', label: 'Initial Intro & Value Prop' },
    { value: 'Proposal Review & Pricing Discussion', label: 'Proposal Review & Pricing' },
    { value: 'Closing & Contract Signature', label: 'Closing & Contract Reminder' },
    { value: 'Re-engagement & Checking In', label: 'Re-engagement (Cold Lead)' },
  ];

  const toneOptions = [
    { value: 'Professional & Consultative', label: 'Professional & Consultative' },
    { value: 'Executive & Direct', label: 'Executive & Direct' },
    { value: 'Warm & Friendly', label: 'Warm & Friendly' },
    { value: 'Urgent & High Value', label: 'Urgent & High Value' },
    { value: 'Short & Concise', label: 'Short & Concise' },
  ];

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setNoticeMessage(null);
    setIsSavedToNotes(false);

    try {
      const response = await fetch('/api/generate-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lead,
          goal,
          tone,
          customInstructions,
          preferLocalOllama,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.message || data.error);
      }

      setSubject(data.subject || `Follow-up regarding ${lead.companyName}`);
      setBody(data.body || '');
      setPersonalizedKeyPoints(data.personalizedKeyPoints || []);
      if (data.engine) {
        setEngineLabel(data.engine);
      }
      if (data.notice) {
        setNoticeMessage(data.notice);
      }

      addAuditLog(
        'GENERATE_AI_EMAIL',
        'Leads & Deals',
        'success',
        `Generated AI personalized email draft for ${lead.companyName} (${goal})`
      );

    } catch (err: any) {
      console.error('Error generating AI email:', err);
      setError(err.message || 'Failed to communicate with AI generation engine');
    } finally {
      setIsGenerating(false);
    }
  };

  const showToast = (msg: string) => {
    setActionSuccessToast(msg);
    setTimeout(() => setActionSuccessToast(null), 3000);
  };

  const handleCopySubject = () => {
    navigator.clipboard.writeText(subject);
    setCopiedSubject(true);
    setTimeout(() => setCopiedSubject(false), 2000);
    showToast('Subject line copied to clipboard!');
  };

  const handleCopyBody = () => {
    navigator.clipboard.writeText(body);
    setCopiedBody(true);
    setTimeout(() => setCopiedBody(false), 2000);
    showToast('Email content copied to clipboard!');
  };

  const handleCopyFullEmail = () => {
    const full = `Subject: ${subject}\n\n${body}`;
    navigator.clipboard.writeText(full);
    showToast('Full email (subject + body) copied to clipboard!');
  };

  const handleSaveAsNote = () => {
    if (!subject && !body) return;

    const noteContent = `📧 [AI Drafted Email - ${goal}]\nSubject: ${subject}\n\n${body}`;
    addLeadNote(lead.id, noteContent);
    setIsSavedToNotes(true);
    showToast(`Saved email draft to ${lead.companyName} notes history!`);
    if (onEmailLogged) onEmailLogged();
  };

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const charCount = body.length;

  return (
    <div className="bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-2xl p-5 space-y-5 shadow-lg relative overflow-hidden">
      {/* Toast Alert */}
      {actionSuccessToast && (
        <div className="absolute top-3 right-3 z-30 bg-indigo-600 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-xl border border-indigo-400/40 flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{actionSuccessToast}</span>
        </div>
      )}

      {/* Header & CRM Context Badges */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#2A2D35] pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-indigo-500/15 to-purple-500/15 dark:from-indigo-500/20 dark:to-purple-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 dark:border-indigo-500/30 rounded-xl">
            <Sparkles className="w-5 h-5 animate-pulse text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#E0E0E6] flex items-center gap-2 flex-wrap">
              <span>AI Personalized Email Copilot</span>
              <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold rounded-full border border-indigo-200 dark:border-indigo-500/30 font-mono">
                {engineLabel}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#8E9299]">
              Zero-cost drafting via local Ollama, Gemini free tier, or built-in context templates.
            </p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-[#E0E0E6] bg-slate-50 dark:bg-[#1A1D24] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#2A2D35] cursor-pointer">
          <input
            type="checkbox"
            checked={preferLocalOllama}
            onChange={e => setPreferLocalOllama(e.target.checked)}
            className="rounded text-indigo-500"
          />
          <span>Prefer Local Ollama (Offline)</span>
        </label>
      </div>

      {/* CRM Context Feed Overview */}
      <div className="p-3 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-xs space-y-2">
        <div className="flex items-center justify-between text-slate-500 dark:text-[#8E9299]">
          <span className="font-bold flex items-center gap-1.5 text-[11px] text-slate-800 dark:text-[#E0E0E6]">
            <Info className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            CRM Lead Context Injected:
          </span>
          <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">Context Ready</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-800 dark:text-[#E0E0E6] flex items-center gap-1.5 font-medium">
            <Building2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
            {lead.companyName}
          </span>
          <span className="px-2.5 py-1 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-800 dark:text-[#E0E0E6] flex items-center gap-1.5 font-medium">
            <User className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
            {lead.contactName}
          </span>
          <span className="px-2.5 py-1 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-800 dark:text-[#E0E0E6] flex items-center gap-1.5 font-medium">
            <DollarSign className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            ${(lead.dealValue || 0).toLocaleString()}
          </span>
          <span className="px-2.5 py-1 bg-white dark:bg-[#14161C] border border-slate-200 dark:border-[#2A2D35] rounded-lg text-slate-800 dark:text-[#E0E0E6] flex items-center gap-1.5 font-medium uppercase text-[10px] font-bold">
            Stage: {lead.stage.replace('_', ' ')}
          </span>
          {lead.notes.length > 0 && (
            <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20 rounded-md text-[10px]">
              {lead.notes.length} Notes Injected
            </span>
          )}
          {lead.tasks.length > 0 && (
            <span className="px-2 py-0.5 bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20 rounded-md text-[10px]">
              {lead.tasks.length} Tasks Injected
            </span>
          )}
        </div>
      </div>

      {/* Control Configuration Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-bold text-slate-600 dark:text-[#8E9299] mb-1">Email Goal & Purpose</label>
          <select
            value={goal}
            onChange={e => setGoal(e.target.value)}
            className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] font-semibold focus:outline-none focus:border-indigo-500"
          >
            {goalOptions.map(g => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-slate-600 dark:text-[#8E9299] mb-1">Desired Communication Tone</label>
          <select
            value={tone}
            onChange={e => setTone(e.target.value)}
            className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] font-semibold focus:outline-none focus:border-indigo-500"
          >
            {toneOptions.map(t => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block font-bold text-slate-600 dark:text-[#8E9299] mb-1">
            Custom Instructions / Key Offer Points (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Highlight our Cloudways Lightning 99.99% SLA, offer 10% discount if signed this Friday..."
            value={customInstructions}
            onChange={e => setCustomInstructions(e.target.value)}
            className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-slate-900 dark:text-[#E0E0E6] placeholder-slate-400 dark:placeholder-[#8E9299] focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Generate Action Button */}
      <div className="flex items-center justify-between">
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
            isGenerating
              ? 'bg-indigo-600/50 text-white cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
          }`}
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing CRM context & drafting personalized email...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{subject ? 'Regenerate Email Draft' : 'Generate Personalized Email'}</span>
            </>
          )}
        </button>
      </div>

      {/* Error Message Display */}
      {error && (
        <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Generation Failed: </span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Notice Message (if fallback used) */}
      {noticeMessage && (
        <div className="p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
          <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>{noticeMessage}</span>
        </div>
      )}

      {/* Generated Output Preview Section */}
      {(subject || body) && (
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-[#2A2D35] animate-fadeIn">
          {/* Personalized Insights Callout */}
          {personalizedKeyPoints.length > 0 && (
            <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 rounded-xl space-y-1.5 text-xs">
              <div className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5 text-[11px]">
                <Zap className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>AI Personalization Angle Applied:</span>
              </div>
              <ul className="space-y-1 text-slate-700 dark:text-[#E0E0E6] text-[11px] list-disc list-inside">
                {personalizedKeyPoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Subject Line Editor */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-600 dark:text-[#8E9299]">Generated Subject Line</label>
              <button
                onClick={handleCopySubject}
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 flex items-center gap-1"
              >
                {copiedSubject ? <Check className="w-3 h-3 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSubject ? 'Copied' : 'Copy Subject'}</span>
              </button>
            </div>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-xs text-slate-900 dark:text-[#E0E0E6] font-bold focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Email Body Editor */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-600 dark:text-[#8E9299]">Email Body Draft</label>
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-slate-500 dark:text-[#8E9299] font-mono">
                  {wordCount} words • {charCount} chars
                </span>
                <button
                  onClick={handleCopyBody}
                  className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 flex items-center gap-1"
                >
                  {copiedBody ? <Check className="w-3 h-3 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedBody ? 'Copied Body' : 'Copy Body'}</span>
                </button>
              </div>
            </div>
            <textarea
              rows={8}
              value={body}
              onChange={e => setBody(e.target.value)}
              className="w-full p-3 bg-slate-50 dark:bg-[#1A1D24] border border-slate-200 dark:border-[#2A2D35] rounded-xl text-xs text-slate-900 dark:text-[#E0E0E6] leading-relaxed focus:outline-none focus:border-indigo-500 font-sans"
            />
          </div>

          {/* Output Toolbar Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              onClick={handleCopyFullEmail}
              className="px-3.5 py-2 bg-slate-100 dark:bg-[#1A1D24] hover:bg-slate-200 dark:hover:bg-[#2A2D35] border border-slate-200 dark:border-[#2A2D35] text-slate-800 dark:text-[#E0E0E6] text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Copy Full Message</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={async () => {
                  if (!lead.email || !subject || !body) return;
                  setIsSendingSmtp(true);
                  setError(null);
                  const res = await sendRealEmail({ to: lead.email, subject, text: body });
                  setIsSendingSmtp(false);
                  if (res.sent) {
                    handleSaveAsNote();
                    showToast(`Email sent to ${lead.email} via free SMTP!`);
                  } else {
                    setError(res.error || 'Configure free SMTP in Integrations Hub to send emails directly.');
                  }
                }}
                disabled={isSendingSmtp || !lead.email}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingSmtp ? 'Sending SMTP...' : `Send to ${lead.email}`}</span>
              </button>

              <button
                onClick={handleSaveAsNote}
                disabled={isSavedToNotes}
                className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-sm ${
                  isSavedToNotes
                    ? 'bg-emerald-500/15 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                }`}
              >
                {isSavedToNotes ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                    <span>Logged to Lead Notes</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-3.5 h-3.5" />
                    <span>Log Draft to Lead Notes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
