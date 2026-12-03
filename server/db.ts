import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const attachmentsDir = path.resolve(dataDir, 'attachments');
if (!fs.existsSync(attachmentsDir)) {
  fs.mkdirSync(attachmentsDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'crm.sqlite');
export const db = new DatabaseSync(dbPath);

// Enable WAL mode for safe concurrent reads/writes
db.exec('PRAGMA journal_mode = WAL;');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS crm_state (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS prospects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    domain TEXT NOT NULL,
    industry TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    country TEXT NOT NULL,
    employee_count INTEGER NOT NULL,
    revenue TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    contact_title TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    estimated_lead_score INTEGER NOT NULL,
    opened_post_launch INTEGER NOT NULL DEFAULT 0,
    refreshed_from_web INTEGER NOT NULL DEFAULT 0,
    last_web_indexed_at TEXT NOT NULL,
    location_type TEXT NOT NULL,
    osm_id TEXT,
    source TEXT NOT NULL DEFAULT 'directory',
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_prospects_country_city ON prospects(country, city);
  CREATE INDEX IF NOT EXISTS idx_prospects_osm_id ON prospects(osm_id);

  CREATE TABLE IF NOT EXISTS email_config (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    email TEXT NOT NULL,
    imap_host TEXT NOT NULL,
    imap_port INTEGER NOT NULL,
    imap_secure INTEGER NOT NULL DEFAULT 1,
    smtp_host TEXT NOT NULL,
    smtp_port INTEGER NOT NULL,
    smtp_secure INTEGER NOT NULL DEFAULT 0,
    encrypted_secret TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lead_attachments (
    id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    category TEXT NOT NULL,
    uploaded_by TEXT NOT NULL,
    uploaded_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_lead_attachments_lead_id ON lead_attachments(lead_id);
`);

export interface PersistedProspect {
  id: string;
  name: string;
  domain: string;
  industry: string;
  city: string;
  state: string;
  country: string;
  employeeCount: number;
  revenue: string;
  contactName: string;
  contactTitle: string;
  contactEmail: string;
  contactPhone: string;
  estimatedLeadScore: number;
  openedPostLaunch?: boolean;
  refreshedFromWeb?: boolean;
  lastWebIndexedAt?: string;
  locationType?: 'Metropolis' | 'City' | 'Town' | 'Village' | 'Industrial Freezone';
  osmId?: string;
  source?: string;
}

const ALLOWED_STATE_KEYS = new Set([
  'leads',
  'users',
  'roles',
  'notifications',
  'workflows',
  'workflowLogs',
  'integrations',
  'auditLogs',
  'automatedRules',
  'leadAssignmentRules',
  'syncedEmails',
  'ipWhitelist',
  'mfaEnforced',
  'autoEmailSyncEnabled',
  'tableColumns',
  'systemContent',
  'componentsConfig',
  'sequences',
  'prospectAutoRefresh',
  'dashboardLayouts',
  'activeDashboardLayoutId',
]);

export function isValidStateKey(key: string): boolean {
  return ALLOWED_STATE_KEYS.has(key);
}

export function getAllCrmState(): Record<string, unknown> {
  const stmt = db.prepare('SELECT key, value FROM crm_state');
  const rows = stmt.all() as Array<{ key: string; value: string }>;
  const result: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      result[row.key] = JSON.parse(row.value);
    } catch {
      // Ignore malformed rows
    }
  }
  return result;
}

export function setCrmState(key: string, value: unknown): void {
  if (!isValidStateKey(key)) {
    throw new Error(`Invalid CRM state key: ${key}`);
  }
  const stmt = db.prepare(`
    INSERT INTO crm_state (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
  `);
  stmt.run(key, JSON.stringify(value), new Date().toISOString());
}

export function getCrmStateByKey<T>(key: string): T | null {
  if (!isValidStateKey(key)) return null;
  const stmt = db.prepare('SELECT value FROM crm_state WHERE key = ?');
  const row = stmt.get(key) as { value: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export function upsertProspects(items: PersistedProspect[]): number {
  const insertStmt = db.prepare(`
    INSERT INTO prospects (
      id, name, domain, industry, city, state, country,
      employee_count, revenue, contact_name, contact_title,
      contact_email, contact_phone, estimated_lead_score,
      opened_post_launch, refreshed_from_web, last_web_indexed_at,
      location_type, osm_id, source, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      domain = excluded.domain,
      industry = excluded.industry,
      last_web_indexed_at = excluded.last_web_indexed_at,
      refreshed_from_web = excluded.refreshed_from_web
  `);

  let count = 0;
  const now = new Date().toISOString();
  for (const p of items) {
    insertStmt.run(
      p.id,
      p.name,
      p.domain,
      p.industry,
      p.city,
      p.state,
      p.country,
      p.employeeCount,
      p.revenue,
      p.contactName,
      p.contactTitle,
      p.contactEmail,
      p.contactPhone,
      p.estimatedLeadScore,
      p.openedPostLaunch ? 1 : 0,
      p.refreshedFromWeb ? 1 : 0,
      p.lastWebIndexedAt || now,
      p.locationType || 'City',
      p.osmId || null,
      p.source || 'OpenStreetMap',
      now
    );
    count++;
  }
  return count;
}

export function listPersistedProspects(limit = 500): PersistedProspect[] {
  const stmt = db.prepare(`
    SELECT * FROM prospects
    ORDER BY created_at DESC
    LIMIT ?
  `);
  const rows = stmt.all(Math.min(Math.max(1, limit), 2000)) as Array<Record<string, any>>;
  return rows.map(r => ({
    id: r.id,
    name: r.name,
    domain: r.domain,
    industry: r.industry,
    city: r.city,
    state: r.state,
    country: r.country,
    employeeCount: Number(r.employee_count) || 25,
    revenue: r.revenue,
    contactName: r.contact_name,
    contactTitle: r.contact_title,
    contactEmail: r.contact_email,
    contactPhone: r.contact_phone,
    estimatedLeadScore: Number(r.estimated_lead_score) || 75,
    openedPostLaunch: Boolean(r.opened_post_launch),
    refreshedFromWeb: Boolean(r.refreshed_from_web),
    lastWebIndexedAt: r.last_web_indexed_at,
    locationType: r.location_type,
    osmId: r.osm_id || undefined,
    source: r.source || 'OpenStreetMap',
  }));
}

export function getProspectStats(): { total: number; osmCount: number } {
  const totalRow = db.prepare('SELECT COUNT(*) as cnt FROM prospects').get() as { cnt: number };
  const osmRow = db.prepare("SELECT COUNT(*) as cnt FROM prospects WHERE source = 'OpenStreetMap'").get() as { cnt: number };
  return {
    total: Number(totalRow?.cnt || 0),
    osmCount: Number(osmRow?.cnt || 0),
  };
}

export function getDbFileSizeMB(): number {
  try {
    const stats = fs.statSync(dbPath);
    return Number((stats.size / (1024 * 1024)).toFixed(2));
  } catch {
    return 0;
  }
}

// Optional AES-256-GCM encryption for server-side IMAP/SMTP secrets when CRM_ENCRYPTION_KEY is set
export interface EmailAccountConfig {
  provider: 'Gmail (App Password)' | 'Outlook / M365' | 'Custom IMAP / SMTP';
  email: string;
  imapHost: string;
  imapPort: number;
  imapSecure: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  password?: string;
}

// In-memory runtime fallback for passwords when CRM_ENCRYPTION_KEY is not configured in .env
let runtimeEmailPassword: string | null = null;

function deriveEncryptionKey(): Buffer | null {
  const secret = process.env.CRM_ENCRYPTION_KEY;
  if (!secret || secret.trim().length < 8) return null;
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptSecret(plaintext: string, key: Buffer): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload: string, key: Buffer): string | null {
  try {
    const [ivHex, tagHex, encHex] = payload.split(':');
    if (!ivHex || !tagHex || !encHex) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function saveEmailConfig(config: EmailAccountConfig): { persistedSecret: boolean } {
  const key = deriveEncryptionKey();
  let encryptedSecret: string | null = null;
  let persistedSecret = false;

  if (config.password) {
    runtimeEmailPassword = config.password;
    if (key) {
      encryptedSecret = encryptSecret(config.password, key);
      persistedSecret = true;
    }
  } else {
    // Preserve existing encrypted secret if password wasn't updated
    const existing = db.prepare("SELECT encrypted_secret FROM email_config WHERE id = 'default'").get() as { encrypted_secret?: string } | undefined;
    encryptedSecret = existing?.encrypted_secret || null;
    persistedSecret = Boolean(encryptedSecret);
  }

  const stmt = db.prepare(`
    INSERT INTO email_config (
      id, provider, email, imap_host, imap_port, imap_secure,
      smtp_host, smtp_port, smtp_secure, encrypted_secret, updated_at
    ) VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      provider = excluded.provider,
      email = excluded.email,
      imap_host = excluded.imap_host,
      imap_port = excluded.imap_port,
      imap_secure = excluded.imap_secure,
      smtp_host = excluded.smtp_host,
      smtp_port = excluded.smtp_port,
      smtp_secure = excluded.smtp_secure,
      encrypted_secret = excluded.encrypted_secret,
      updated_at = excluded.updated_at
  `);

  stmt.run(
    config.provider,
    config.email,
    config.imapHost,
    config.imapPort,
    config.imapSecure ? 1 : 0,
    config.smtpHost,
    config.smtpPort,
    config.smtpSecure ? 1 : 0,
    encryptedSecret,
    new Date().toISOString()
  );

  return { persistedSecret };
}

export function getEmailConfigPublic(): {
  configured: boolean;
  source: 'env' | 'runtime' | 'none';
  provider: string;
  email: string;
  imapHost: string;
  imapPort: number;
  imapSecure: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  hasPassword: boolean;
} {
  if (process.env.IMAP_USER && process.env.IMAP_PASS && process.env.IMAP_HOST) {
    return {
      configured: true,
      source: 'env',
      provider: 'Environment (.env)',
      email: process.env.IMAP_USER,
      imapHost: process.env.IMAP_HOST,
      imapPort: Number(process.env.IMAP_PORT || 993),
      imapSecure: process.env.IMAP_SECURE !== 'false',
      smtpHost: process.env.SMTP_HOST || process.env.IMAP_HOST.replace('imap.', 'smtp.'),
      smtpPort: Number(process.env.SMTP_PORT || 587),
      smtpSecure: process.env.SMTP_SECURE === 'true',
      hasPassword: true,
    };
  }

  const row = db.prepare("SELECT * FROM email_config WHERE id = 'default'").get() as Record<string, any> | undefined;
  if (row) {
    const key = deriveEncryptionKey();
    const hasDecrypted = Boolean(runtimeEmailPassword) || Boolean(key && row.encrypted_secret && decryptSecret(row.encrypted_secret, key));
    return {
      configured: hasDecrypted,
      source: hasDecrypted ? 'runtime' : 'none',
      provider: row.provider,
      email: row.email,
      imapHost: row.imap_host,
      imapPort: Number(row.imap_port),
      imapSecure: Boolean(row.imap_secure),
      smtpHost: row.smtp_host,
      smtpPort: Number(row.smtp_port),
      smtpSecure: Boolean(row.smtp_secure),
      hasPassword: hasDecrypted,
    };
  }

  return {
    configured: false,
    source: 'none',
    provider: 'Gmail (App Password)',
    email: '',
    imapHost: 'imap.gmail.com',
    imapPort: 993,
    imapSecure: true,
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    smtpSecure: false,
    hasPassword: false,
  };
}

export function getResolvedEmailCredentials(): EmailAccountConfig | null {
  if (process.env.IMAP_USER && process.env.IMAP_PASS && process.env.IMAP_HOST) {
    return {
      provider: 'Custom IMAP / SMTP',
      email: process.env.IMAP_USER,
      imapHost: process.env.IMAP_HOST,
      imapPort: Number(process.env.IMAP_PORT || 993),
      imapSecure: process.env.IMAP_SECURE !== 'false',
      smtpHost: process.env.SMTP_HOST || process.env.IMAP_HOST.replace('imap.', 'smtp.'),
      smtpPort: Number(process.env.SMTP_PORT || 587),
      smtpSecure: process.env.SMTP_SECURE === 'true',
      password: process.env.IMAP_PASS,
    };
  }

  const row = db.prepare("SELECT * FROM email_config WHERE id = 'default'").get() as Record<string, any> | undefined;
  if (!row) return null;

  let pass = runtimeEmailPassword;
  if (!pass && row.encrypted_secret) {
    const key = deriveEncryptionKey();
    if (key) {
      pass = decryptSecret(row.encrypted_secret, key);
    }
  }

  if (!pass) return null;

  return {
    provider: row.provider,
    email: row.email,
    imapHost: row.imap_host,
    imapPort: Number(row.imap_port),
    imapSecure: Boolean(row.imap_secure),
    smtpHost: row.smtp_host,
    smtpPort: Number(row.smtp_port),
    smtpSecure: Boolean(row.smtp_secure),
    password: pass,
  };
}

// --- LEAD ATTACHMENTS (Local File Storage + SQLite Metadata) ---
export interface PersistedLeadAttachment {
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

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);
const DOCUMENT_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
  '.txt',
  '.md',
  '.ppt',
  '.pptx',
]);

const EXTENSION_MIME_FALLBACK: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export function isValidLeadId(leadId: string): boolean {
  return /^[a-zA-Z0-9_-]{1,100}$/.test(leadId);
}

export function resolveAttachmentPath(storedName: string): string {
  const safeBase = path.basename(storedName);
  const resolved = path.resolve(attachmentsDir, safeBase);
  if (!resolved.startsWith(attachmentsDir + path.sep)) {
    throw new Error('Invalid attachment path');
  }
  return resolved;
}

export function listLeadAttachments(leadId: string): PersistedLeadAttachment[] {
  if (!isValidLeadId(leadId)) return [];
  const stmt = db.prepare(`
    SELECT id, lead_id, file_name, mime_type, size_bytes, category, uploaded_by, uploaded_at
    FROM lead_attachments
    WHERE lead_id = ?
    ORDER BY uploaded_at DESC
  `);
  const rows = stmt.all(leadId) as Array<Record<string, any>>;
  return rows.map(r => ({
    id: r.id,
    leadId: r.lead_id,
    fileName: r.file_name,
    mimeType: r.mime_type,
    sizeBytes: Number(r.size_bytes) || 0,
    category: r.category === 'image' ? 'image' : 'document',
    uploadedBy: r.uploaded_by,
    uploadedAt: r.uploaded_at,
    url: `/api/attachments/${encodeURIComponent(r.id)}/file`,
  }));
}

export function saveLeadAttachment(input: {
  leadId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  uploadedBy: string;
}): PersistedLeadAttachment {
  if (!isValidLeadId(input.leadId)) {
    throw new Error('Invalid lead ID');
  }

  const rawBase = path.basename(input.fileName || 'attachment').replace(/[\x00-\x1f<>:"/\\|?*]/g, '_').trim();
  const safeFileName = (rawBase || 'attachment').slice(0, 180);
  const ext = path.extname(safeFileName).toLowerCase();

  if (!IMAGE_EXTENSIONS.has(ext) && !DOCUMENT_EXTENSIONS.has(ext)) {
    throw new Error('Unsupported file type. Allowed: PNG, JPG, GIF, WEBP, PDF, DOC/DOCX, XLS/XLSX, CSV, TXT, MD, PPT/PPTX');
  }

  if (!input.buffer || input.buffer.length === 0) {
    throw new Error('File is empty');
  }
  if (input.buffer.length > 10 * 1024 * 1024) {
    throw new Error('File exceeds 10 MB limit');
  }

  const category: 'image' | 'document' = IMAGE_EXTENSIONS.has(ext) ? 'image' : 'document';
  const normalizedMime = EXTENSION_MIME_FALLBACK[ext] || (input.mimeType || 'application/octet-stream');
  const id = `att_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const storedName = `${id}${ext}`;
  const destPath = resolveAttachmentPath(storedName);

  fs.writeFileSync(destPath, input.buffer);

  const uploadedAt = new Date().toISOString();
  const uploadedBy = (input.uploadedBy || 'Team Member').slice(0, 100);

  db.prepare(`
    INSERT INTO lead_attachments (
      id, lead_id, file_name, stored_name, mime_type, size_bytes, category, uploaded_by, uploaded_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.leadId,
    safeFileName,
    storedName,
    normalizedMime,
    input.buffer.length,
    category,
    uploadedBy,
    uploadedAt
  );

  return {
    id,
    leadId: input.leadId,
    fileName: safeFileName,
    mimeType: normalizedMime,
    sizeBytes: input.buffer.length,
    category,
    uploadedBy,
    uploadedAt,
    url: `/api/attachments/${encodeURIComponent(id)}/file`,
  };
}

export function getLeadAttachmentFileRecord(attachmentId: string): {
  id: string;
  leadId: string;
  fileName: string;
  storedName: string;
  mimeType: string;
  category: 'image' | 'document';
  filePath: string;
} | null {
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(attachmentId)) return null;
  const row = db.prepare(`
    SELECT id, lead_id, file_name, stored_name, mime_type, category
    FROM lead_attachments
    WHERE id = ?
  `).get(attachmentId) as Record<string, any> | undefined;

  if (!row) return null;
  const filePath = resolveAttachmentPath(row.stored_name);
  if (!fs.existsSync(filePath)) return null;

  return {
    id: row.id,
    leadId: row.lead_id,
    fileName: row.file_name,
    storedName: row.stored_name,
    mimeType: row.mime_type,
    category: row.category === 'image' ? 'image' : 'document',
    filePath,
  };
}

export function deleteLeadAttachment(attachmentId: string): { deleted: boolean; fileName?: string; leadId?: string } {
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(attachmentId)) return { deleted: false };
  const row = db.prepare(`
    SELECT id, lead_id, file_name, stored_name
    FROM lead_attachments
    WHERE id = ?
  `).get(attachmentId) as Record<string, any> | undefined;

  if (!row) return { deleted: false };

  try {
    const filePath = resolveAttachmentPath(row.stored_name);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error('Failed to unlink attachment file:', err);
  }

  db.prepare('DELETE FROM lead_attachments WHERE id = ?').run(attachmentId);
  return { deleted: true, fileName: row.file_name, leadId: row.lead_id };
}

