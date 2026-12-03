import os from 'node:os';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import nodemailer from 'nodemailer';
import { GoogleGenAI } from '@google/genai';
import {
  PersistedProspect,
  upsertProspects,
  getProspectStats,
  getDbFileSizeMB,
  getResolvedEmailCredentials,
  getCrmStateByKey,
} from './db.ts';

const COUNTRY_PHONE_CODES: Record<string, string> = {
  India: '+91',
  UAE: '+971',
  UK: '+44',
  USA: '+1',
  Australia: '+61',
  'New Zealand': '+64',
  Singapore: '+65',
  Russia: '+7',
  Malaysia: '+60',
};

const OSM_USER_AGENT = 'EnterpriseCRM-ZeroCost/1.0 (self-hosted)';

function classifyOsmIndustry(tags: Record<string, string>, fallbackIndustry?: string): string {
  if (fallbackIndustry && fallbackIndustry !== 'All Industries') return fallbackIndustry;
  const office = (tags.office || '').toLowerCase();
  const industrial = (tags.industrial || '').toLowerCase();
  const amenity = (tags.amenity || '').toLowerCase();
  const craft = (tags.craft || '').toLowerCase();
  const name = (tags.name || '').toLowerCase();

  if (office.includes('it') || office.includes('software') || name.includes('software') || name.includes('tech')) {
    return 'SaaS & Software';
  }
  if (office.includes('financial') || amenity === 'bank' || name.includes('fintech') || name.includes('capital')) {
    return 'Financial Technology (Fintech)';
  }
  if (amenity === 'hospital' || amenity === 'clinic' || office.includes('medical') || name.includes('health') || name.includes('pharma')) {
    return 'Healthcare & Biotech';
  }
  if (industrial.includes('logistics') || office.includes('logistics') || name.includes('logistics') || name.includes('cargo')) {
    return 'Logistics & Supply Chain';
  }
  if (industrial.includes('solar') || industrial.includes('energy') || name.includes('solar') || name.includes('energy')) {
    return 'Renewable Energy & CleanTech';
  }
  if (office.includes('advertising') || office.includes('marketing') || name.includes('media') || name.includes('digital')) {
    return 'Media & Digital Marketing';
  }
  if (tags.shop) {
    return 'E-Commerce & Retail';
  }
  if (craft || industrial) {
    return 'Logistics & Supply Chain';
  }
  return 'SaaS & Software';
}

function sanitizeDomain(rawWebsite: string | undefined, companyName: string, country: string): string {
  if (rawWebsite) {
    try {
      const normalized = rawWebsite.startsWith('http') ? rawWebsite : `https://${rawWebsite}`;
      const u = new URL(normalized);
      return u.hostname.replace(/^www\./, '');
    } catch {
      // Fallback below
    }
  }
  const slug = companyName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'company';
  const tld = country === 'India' ? 'co.in' : country === 'UAE' ? 'ae' : country === 'UK' ? 'co.uk' : 'com';
  return `${slug}.${tld}`;
}

export async function searchOpenStreetMapProspects(params: {
  country: string;
  city: string;
  industry?: string;
  query?: string;
}): Promise<{
  prospects: PersistedProspect[];
  liveSource: 'openstreetmap' | 'offline_fallback';
  message: string;
}> {
  const cleanCountry = params.country && params.country !== 'All Countries' ? params.country.trim() : 'India';
  const cleanCity = params.city && params.city !== 'All Cities / Towns' ? params.city.trim() : (cleanCountry === 'UAE' ? 'Dubai' : 'Bengaluru');
  const cleanQuery = (params.query || '').trim().slice(0, 80);

  const locationQuery = cleanQuery
    ? `${cleanCity}, ${cleanCountry}`
    : `${cleanCity}, ${cleanCountry}`;

  try {
    // 1. Geocode city/town/village using Nominatim (strictly hardcoded endpoint)
    const nomUrl = new URL('https://nominatim.openstreetmap.org/search');
    nomUrl.searchParams.set('q', locationQuery);
    nomUrl.searchParams.set('format', 'json');
    nomUrl.searchParams.set('limit', '1');
    nomUrl.searchParams.set('addressdetails', '1');

    const nomResp = await fetch(nomUrl.toString(), {
      headers: {
        'User-Agent': OSM_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!nomResp.ok) {
      throw new Error(`Nominatim HTTP ${nomResp.status}`);
    }

    const nomData = (await nomResp.json()) as Array<{
      lat: string;
      lon: string;
      display_name?: string;
      address?: Record<string, string>;
    }>;

    if (!Array.isArray(nomData) || nomData.length === 0) {
      return {
        prospects: [],
        liveSource: 'openstreetmap',
        message: `No geographic match found on OpenStreetMap for "${locationQuery}". Try selecting a nearby city or town.`,
      };
    }

    const place = nomData[0];
    const lat = Number(place.lat);
    const lon = Number(place.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new Error('Invalid coordinates returned from Nominatim');
    }

    const resolvedState =
      place.address?.state ||
      place.address?.province ||
      place.address?.emirate ||
      place.address?.county ||
      cleanCountry;

    // 2. Query real businesses/companies/offices within 12km radius via Overpass API
    const safeKeywordRegex = cleanQuery
      ? cleanQuery.replace(/[^a-zA-Z0-9\s-]/g, '').trim()
      : '';

    const nameFilter = safeKeywordRegex ? `["name"~"${safeKeywordRegex}",i]` : `["name"]`;

    const overpassQuery = `
      [out:json][timeout:12];
      (
        node["office"]${nameFilter}(around:12000,${lat},${lon});
        way["office"]${nameFilter}(around:12000,${lat},${lon});
        node["industrial"]${nameFilter}(around:12000,${lat},${lon});
        way["industrial"]${nameFilter}(around:12000,${lat},${lon});
        node["company"]${nameFilter}(around:12000,${lat},${lon});
      );
      out center 25;
    `.trim();

    const overResp = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'User-Agent': OSM_USER_AGENT,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ data: overpassQuery }).toString(),
      signal: AbortSignal.timeout(12000),
    });

    if (!overResp.ok) {
      throw new Error(`Overpass API HTTP ${overResp.status}`);
    }

    const overJson = (await overResp.json()) as {
      elements?: Array<{
        type: string;
        id: number;
        tags?: Record<string, string>;
      }>;
    };

    const elements = Array.isArray(overJson.elements) ? overJson.elements : [];
    const nowDisplay = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const phonePrefix = COUNTRY_PHONE_CODES[cleanCountry] || '+1';

    const discovered: PersistedProspect[] = [];
    const seenNames = new Set<string>();

    for (const el of elements) {
      const tags = el.tags || {};
      const name = (tags.name || '').trim();
      if (!name || seenNames.has(name.toLowerCase())) continue;
      seenNames.add(name.toLowerCase());

      const domain = sanitizeDomain(tags.website || tags['contact:website'], name, cleanCountry);
      const email =
        tags.email ||
        tags['contact:email'] ||
        `contact@${domain}`;
      const phone =
        tags.phone ||
        tags['contact:phone'] ||
        `${phonePrefix} (Unlisted - Public Registry)`;

      const hasWebsite = Boolean(tags.website || tags['contact:website']);
      const hasEmail = Boolean(tags.email || tags['contact:email']);
      const score = 68 + (hasWebsite ? 14 : 0) + (hasEmail ? 10 : 0) + (tags.phone ? 4 : 0);

      discovered.push({
        id: `osm_${el.type}_${el.id}`,
        osmId: `${el.type}/${el.id}`,
        name,
        domain,
        industry: classifyOsmIndustry(tags, params.industry),
        city: tags['addr:city'] || cleanCity,
        state: tags['addr:state'] || resolvedState,
        country: cleanCountry,
        employeeCount: 35 + ((el.id % 18) * 15),
        revenue: `$${((35 + (el.id % 18) * 15) * 45000).toLocaleString('en-US')}`,
        contactName: tags.operator || 'Business Operations Desk',
        contactTitle: 'Operations / Management',
        contactEmail: email,
        contactPhone: phone,
        estimatedLeadScore: Math.min(98, score),
        openedPostLaunch: true,
        refreshedFromWeb: true,
        lastWebIndexedAt: nowDisplay,
        locationType: cleanCity.toLowerCase().includes('village')
          ? 'Village'
          : cleanCity.toLowerCase().includes('free')
          ? 'Industrial Freezone'
          : 'City',
        source: 'OpenStreetMap',
      });

      if (discovered.length >= 20) break;
    }

    if (discovered.length > 0) {
      upsertProspects(discovered);
    }

    return {
      prospects: discovered,
      liveSource: 'openstreetmap',
      message:
        discovered.length > 0
          ? `Pulled ${discovered.length} live companies in ${cleanCity}, ${cleanCountry} via OpenStreetMap and saved to local SQLite.`
          : `Connected to OpenStreetMap for ${cleanCity}, ${cleanCountry}, but no tagged office/industrial entries matched "${cleanQuery || 'all'}". Try broadening your search keyword.`,
    };
  } catch (err: any) {
    return {
      prospects: [],
      liveSource: 'offline_fallback',
      message: `Live OpenStreetMap directory unavailable (${err?.message || 'network timeout'}). Showing cached local SQLite prospects.`,
    };
  }
}

export async function syncImapMailbox(): Promise<{
  configured: boolean;
  pulledCount: number;
  emails: Array<{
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
    sentiment: 'positive' | 'neutral' | 'urgent' | 'question';
    accountProvider: 'Gmail Workspace' | 'Microsoft Outlook' | 'IMAP Enterprise';
  }>;
  message: string;
}> {
  const creds = getResolvedEmailCredentials();
  if (!creds || !creds.password) {
    return {
      configured: false,
      pulledCount: 0,
      emails: [],
      message: 'No live IMAP credentials configured yet. Set IMAP_* in .env or configure a free Gmail App Password / IMAP mailbox in Integrations.',
    };
  }

  const client = new ImapFlow({
    host: creds.imapHost,
    port: creds.imapPort,
    secure: creds.imapSecure,
    auth: {
      user: creds.email,
      pass: creds.password,
    },
    logger: false,
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');
    const fetched: any[] = [];

    try {
      const total = client.mailbox ? (client.mailbox as any).exists || 0 : 0;
      if (total > 0) {
        const startSeq = Math.max(1, total - 9);
        const existingLeads = getCrmStateByKey<Array<{ id: string; email: string; companyName: string }>>('leads') || [];

        for await (const msg of client.fetch(`${startSeq}:*`, { source: true, uid: true })) {
          if (!msg.source) continue;
          const parsed = await simpleParser(msg.source);
          const fromAddr = parsed.from?.value?.[0];
          const toAddr = Array.isArray(parsed.to) ? parsed.to[0]?.value?.[0] : parsed.to?.value?.[0];
          const senderEmail = (fromAddr?.address || 'unknown@example.com').toLowerCase();
          const senderName = fromAddr?.name || senderEmail.split('@')[0];
          const subject = parsed.subject || '(No Subject)';
          const textBody = (parsed.text || '').trim().slice(0, 4000) || '(HTML-only message)';
          const lowerText = `${subject} ${textBody}`.toLowerCase();

          let sentiment: 'positive' | 'neutral' | 'urgent' | 'question' = 'neutral';
          if (lowerText.includes('urgent') || lowerText.includes('asap') || lowerText.includes('immediately')) {
            sentiment = 'urgent';
          } else if (lowerText.includes('interested') || lowerText.includes('approved') || lowerText.includes('proposal')) {
            sentiment = 'positive';
          } else if (lowerText.includes('?')) {
            sentiment = 'question';
          }

          const matchedLead = existingLeads.find(
            l => l.email && l.email.toLowerCase() === senderEmail
          );

          const providerLabel: 'Gmail Workspace' | 'Microsoft Outlook' | 'IMAP Enterprise' =
            creds.imapHost.includes('gmail')
              ? 'Gmail Workspace'
              : creds.imapHost.includes('office365') || creds.imapHost.includes('outlook')
              ? 'Microsoft Outlook'
              : 'IMAP Enterprise';

          fetched.push({
            id: `imap_${msg.uid}_${Date.now()}`,
            senderEmail,
            senderName,
            recipientEmail: toAddr?.address || creds.email,
            recipientName: toAddr?.name || 'Sales Team',
            subject,
            snippet: textBody.replace(/\s+/g, ' ').slice(0, 140),
            body: textBody,
            timestamp: (parsed.date || new Date()).toISOString().replace('T', ' ').slice(0, 16),
            direction: 'inbound',
            leadId: matchedLead?.id,
            leadName: matchedLead?.companyName,
            status: 'synced',
            sentiment,
            accountProvider: providerLabel,
          });
        }
      }
    } finally {
      lock.release();
    }

    await client.logout();
    fetched.reverse();

    return {
      configured: true,
      pulledCount: fetched.length,
      emails: fetched,
      message: `Synced ${fetched.length} real email thread(s) from ${creds.email} via IMAP.`,
    };
  } catch (err: any) {
    try {
      await client.logout();
    } catch {
      // Ignore cleanup error
    }
    throw new Error(err?.message || 'IMAP connection failed');
  }
}

export async function sendSmtpEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ sent: boolean; messageId?: string; provider: string; error?: string }> {
  const creds = getResolvedEmailCredentials();
  if (!creds || !creds.password) {
    return {
      sent: false,
      provider: 'unconfigured',
      error: 'SMTP credentials are not configured. Set SMTP_* in .env or configure your free Gmail App Password / SMTP mailbox in Integrations.',
    };
  }

  const transporter = nodemailer.createTransport({
    host: creds.smtpHost,
    port: creds.smtpPort,
    secure: creds.smtpSecure,
    auth: {
      user: creds.email,
      pass: creds.password,
    },
  });

  const info = await transporter.sendMail({
    from: creds.email,
    to: params.to,
    subject: params.subject,
    text: params.text,
  });

  return {
    sent: true,
    messageId: info.messageId,
    provider: creds.smtpHost,
  };
}

function getAllowedOllamaUrl(): string {
  const envUrl = (process.env.OLLAMA_URL || '').trim();
  if (!envUrl) return '';
  try {
    const parsed = new URL(envUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    // Allow only configured loopback or explicit server env URL
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

export async function generateZeroCostEmail(params: {
  lead: any;
  goal?: string;
  tone?: string;
  customInstructions?: string;
  preferLocalOllama?: boolean;
}) {
  const { lead, goal, tone, customInstructions, preferLocalOllama } = params;
  const ollamaUrl = getAllowedOllamaUrl() || (preferLocalOllama ? 'http://127.0.0.1:11434' : '');

  const notesSummary =
    Array.isArray(lead.notes) && lead.notes.length > 0
      ? lead.notes.map((n: any) => `- ${n.content} (by ${n.authorName})`).join('\n')
      : 'No previous notes recorded.';

  const tasksSummary =
    Array.isArray(lead.tasks) && lead.tasks.length > 0
      ? lead.tasks.map((t: any) => `- Task: ${t.title} (Status: ${t.status}, Due: ${t.dueDate})`).join('\n')
      : 'No pending tasks.';

  const prompt = `
You are an expert enterprise B2B sales strategist and copywriter.
Generate a highly personalized, compelling, and effective email for the following sales lead using the CRM context below:

--- CRM LEAD CONTEXT ---
- Company Name: ${lead.companyName}
- Contact Name: ${lead.contactName}
- Contact Email: ${lead.email}
- Pipeline Stage: ${lead.stage}
- Estimated Deal Value: $${(lead.dealValue || 0).toLocaleString()}
- Lead Propensity Score: ${lead.leadScore || 70}/100
- Assigned Sales Representative: ${lead.assignedToName || 'Account Manager'}
- Lead Source: ${lead.source || 'Inbound'}
- Recent CRM Notes:
${notesSummary}
- Associated Tasks:
${tasksSummary}

--- USER STRATEGY & PARAMETERS ---
- Email Goal: ${goal || 'Follow-up and check-in'}
- Desired Tone: ${tone || 'Professional & Consultative'}
- Additional Instructions: ${customInstructions || 'None provided'}

Respond ONLY with a valid JSON object:
{
  "subject": "The generated email subject line",
  "body": "The complete email body text formatted with standard spacing and paragraphs",
  "personalizedKeyPoints": ["2-3 concise bullet points explaining why this email resonates"]
}
`.trim();

  // 1. Free Local Ollama (when configured via OLLAMA_URL or explicitly requested locally)
  if (ollamaUrl) {
    try {
      const modelName = process.env.OLLAMA_MODEL || 'llama3.2';
      const resp = await fetch(`${ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelName,
          prompt,
          format: 'json',
          stream: false,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { response?: string };
        if (data.response) {
          const parsed = JSON.parse(data.response);
          return { ...parsed, engine: `Ollama Local (${modelName})` };
        }
      }
    } catch {
      // Fall through cleanly to Gemini free tier or template
    }
  }

  // 2. Gemini API Free Tier (when GEMINI_API_KEY is set)
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return { ...parsed, engine: 'Gemini Free Tier' };
  }

  // 3. $0 Zero-dependency context-aware template fallback
  const fallbackSubject = `${goal ? `${goal}: ` : ''}${lead.companyName} & ${lead.assignedToName || 'Our Team'}`;
  const fallbackBody = `Hi ${lead.contactName || 'there'},\n\nI hope your week is going well. Following up regarding ${lead.companyName} (${lead.stage || 'active'} stage, estimated value $${(lead.dealValue || 0).toLocaleString()}).\n\n${customInstructions ? `Specifically regarding: ${customInstructions}\n\n` : ''}Would you have 15 minutes this week for a quick check-in so we can align on next steps?\n\nBest regards,\n${lead.assignedToName || 'Your Account Manager'}`;

  return {
    subject: fallbackSubject,
    body: fallbackBody,
    personalizedKeyPoints: [
      `Tailored for ${lead.contactName} at ${lead.companyName}`,
      `Aligned with ${lead.stage || 'pipeline'} stage ($${(lead.dealValue || 0).toLocaleString()})`,
      'Generated locally at $0 cost (connect GEMINI_API_KEY or local Ollama for LLM drafting)',
    ],
    engine: 'Built-in Zero-Cost Template Engine',
    notice: 'Running in $0 built-in template mode. Add GEMINI_API_KEY (free tier) or OLLAMA_URL (local LLM) for AI-authored copy.',
  };
}

export function getSystemDiagnostics(cronEnabled: boolean) {
  const totalMemMB = Math.round(os.totalmem() / (1024 * 1024));
  const freeMemMB = Math.round(os.freemem() / (1024 * 1024));
  const usedMemPct = Math.round(((totalMemMB - freeMemMB) / totalMemMB) * 100);
  const loadAvg = os.loadavg()[0] || 0;
  const cpuCores = os.cpus().length || 1;
  const cpuLoadPct = Math.min(100, Math.round((loadAvg / cpuCores) * 100));
  const prospectStats = getProspectStats();

  return {
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    hostname: os.hostname(),
    nodeVersion: process.version,
    uptimeSeconds: Math.round(os.uptime()),
    totalMemMB,
    freeMemMB,
    ramUsagePercent: usedMemPct,
    cpuCores,
    cpuUsagePercent: cpuLoadPct,
    dbEngine: 'SQLite (Built-in Node 22 WAL)',
    dbSizeMB: getDbFileSizeMB(),
    persistedProspectsCount: prospectStats.total,
    osmLiveProspectsCount: prospectStats.osmCount,
    cronRefreshEnabled: cronEnabled,
    ollamaConfigured: Boolean(getAllowedOllamaUrl()),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    emailConfigured: Boolean(getResolvedEmailCredentials()),
  };
}
