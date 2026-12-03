import express from "express";
import fs from "fs";
import path from "path";
import cron from "node-cron";
import { createServer as createViteServer } from "vite";
import {
  getAllCrmState,
  setCrmState,
  getCrmStateByKey,
  isValidStateKey,
  listPersistedProspects,
  saveEmailConfig,
  getEmailConfigPublic,
  listLeadAttachments,
  saveLeadAttachment,
  getLeadAttachmentFileRecord,
  deleteLeadAttachment,
  isValidLeadId,
} from "./server/db.ts";
import {
  searchOpenStreetMapProspects,
  syncImapMailbox,
  sendSmtpEmail,
  generateZeroCostEmail,
  getSystemDiagnostics,
} from "./server/services.ts";
import { buildDeploymentBundleZip } from "./server/zip.ts";

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: "15mb" }));

  // --- CRM PERSISTENCE API (Built-in SQLite, $0 cost) ---
  app.get("/api/crm/state", (_req, res) => {
    try {
      const state = getAllCrmState();
      return res.json({ state });
    } catch (err: any) {
      console.error("Failed to load CRM state:", err);
      return res.status(500).json({ error: "Failed to load CRM state" });
    }
  });

  app.put("/api/crm/state/:key", (req, res) => {
    try {
      const { key } = req.params;
      if (!isValidStateKey(key)) {
        return res.status(400).json({ error: "Unsupported CRM state key" });
      }
      if (req.body === undefined || !("value" in req.body)) {
        return res.status(400).json({ error: "Request body must include value" });
      }
      setCrmState(key, req.body.value);
      return res.json({ ok: true, key });
    } catch (err: any) {
      console.error("Failed to persist CRM state:", err);
      return res.status(500).json({ error: "Failed to persist CRM state" });
    }
  });

  // --- LEAD ATTACHMENTS (Local File Storage: data/attachments + SQLite) ---
  app.get("/api/leads/:leadId/attachments", (req, res) => {
    try {
      const { leadId } = req.params;
      if (!isValidLeadId(leadId)) {
        return res.status(400).json({ error: "Invalid lead ID" });
      }
      const attachments = listLeadAttachments(leadId);
      return res.json({ attachments });
    } catch (err: any) {
      console.error("Failed to list lead attachments:", err);
      return res.status(500).json({ error: "Failed to list attachments" });
    }
  });

  app.post("/api/leads/:leadId/attachments", (req, res) => {
    try {
      const { leadId } = req.params;
      if (!isValidLeadId(leadId)) {
        return res.status(400).json({ error: "Invalid lead ID" });
      }
      const fileName = typeof req.body?.fileName === "string" ? req.body.fileName : "";
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "application/octet-stream";
      const base64Data = typeof req.body?.base64Data === "string" ? req.body.base64Data : "";
      const uploadedBy = typeof req.body?.uploadedBy === "string" ? req.body.uploadedBy : "Team Member";

      if (!fileName || !base64Data) {
        return res.status(400).json({ error: "fileName and base64Data are required" });
      }

      const cleanedBase64 = base64Data.includes(",") ? base64Data.split(",").pop() || "" : base64Data;
      const buffer = Buffer.from(cleanedBase64, "base64");
      const attachment = saveLeadAttachment({
        leadId,
        fileName,
        mimeType,
        buffer,
        uploadedBy,
      });

      return res.status(201).json({ attachment });
    } catch (err: any) {
      return res.status(400).json({ error: err?.message || "Failed to save attachment" });
    }
  });

  app.get("/api/attachments/:attachmentId/file", (req, res) => {
    try {
      const record = getLeadAttachmentFileRecord(req.params.attachmentId);
      if (!record) {
        return res.status(404).json({ error: "Attachment not found" });
      }

      const allowInline = req.query.inline === "1" && (record.category === "image" || record.mimeType === "application/pdf");
      const safeDownloadName = record.fileName.replace(/["\\\r\n]/g, "_");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Type", record.mimeType);
      res.setHeader(
        "Content-Disposition",
        `${allowInline ? "inline" : "attachment"}; filename="${safeDownloadName}"`
      );
      return fs.createReadStream(record.filePath).pipe(res);
    } catch (err: any) {
      console.error("Attachment read failed:", err);
      return res.status(500).json({ error: "Failed to read attachment" });
    }
  });

  app.delete("/api/attachments/:attachmentId", (req, res) => {
    try {
      const result = deleteLeadAttachment(req.params.attachmentId);
      if (!result.deleted) {
        return res.status(404).json({ error: "Attachment not found" });
      }
      return res.json({ ok: true, ...result });
    } catch (err: any) {
      console.error("Failed to delete attachment:", err);
      return res.status(500).json({ error: "Failed to delete attachment" });
    }
  });

  // --- FREE PROSPECT FINDER API (OpenStreetMap Nominatim + Overpass + SQLite) ---
  app.get("/api/prospects", (_req, res) => {
    try {
      const prospects = listPersistedProspects(1000);
      return res.json({ prospects });
    } catch (err: any) {
      console.error("Failed to list prospects:", err);
      return res.status(500).json({ error: "Failed to list persisted prospects" });
    }
  });

  app.post("/api/prospects/search", async (req, res) => {
    try {
      const country = typeof req.body?.country === "string" ? req.body.country : "India";
      const city = typeof req.body?.city === "string" ? req.body.city : "Bengaluru";
      const industry = typeof req.body?.industry === "string" ? req.body.industry : "All Industries";
      const query = typeof req.body?.query === "string" ? req.body.query : "";

      const result = await searchOpenStreetMapProspects({
        country,
        city,
        industry,
        query,
      });

      return res.json(result);
    } catch (err: any) {
      console.error("Prospect search failed:", err);
      return res.status(500).json({ error: "Prospect search failed" });
    }
  });

  app.post("/api/prospects/schedule", (req, res) => {
    try {
      const enabled = Boolean(req.body?.enabled);
      setCrmState("prospectAutoRefresh", enabled);
      return res.json({ ok: true, enabled });
    } catch (err: any) {
      return res.status(500).json({ error: "Failed to update refresh schedule" });
    }
  });

  // --- FREE IMAP / SMTP EMAIL SYNC & SENDING API ---
  app.get("/api/email/config", (_req, res) => {
    try {
      return res.json(getEmailConfigPublic());
    } catch {
      return res.status(500).json({ error: "Failed to read email configuration" });
    }
  });

  app.post("/api/email/config", (req, res) => {
    try {
      const provider = typeof req.body?.provider === "string" ? req.body.provider : "Custom IMAP / SMTP";
      const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const imapHost = typeof req.body?.imapHost === "string" ? req.body.imapHost.trim() : "";
      const imapPort = Number(req.body?.imapPort || 993);
      const imapSecure = req.body?.imapSecure !== false;
      const smtpHost = typeof req.body?.smtpHost === "string" ? req.body.smtpHost.trim() : "";
      const smtpPort = Number(req.body?.smtpPort || 587);
      const smtpSecure = Boolean(req.body?.smtpSecure);
      const password = typeof req.body?.password === "string" ? req.body.password : undefined;

      if (!email || !email.includes("@") || !imapHost || !smtpHost) {
        return res.status(400).json({ error: "Valid email, IMAP host, and SMTP host are required" });
      }
      if (!Number.isInteger(imapPort) || imapPort < 1 || imapPort > 65535 || !Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
        return res.status(400).json({ error: "Invalid IMAP or SMTP port" });
      }

      const { persistedSecret } = saveEmailConfig({
        provider: provider as any,
        email,
        imapHost,
        imapPort,
        imapSecure,
        smtpHost,
        smtpPort,
        smtpSecure,
        password,
      });

      return res.json({
        ok: true,
        persistedSecret,
        config: getEmailConfigPublic(),
      });
    } catch (err: any) {
      console.error("Email config save failed:", err);
      return res.status(500).json({ error: "Failed to save email configuration" });
    }
  });

  app.post("/api/email/sync", async (_req, res) => {
    try {
      const result = await syncImapMailbox();
      if (result.configured && result.emails.length > 0) {
        const existing = getCrmStateByKey<any[]>("syncedEmails") || [];
        const existingSignatures = new Set(existing.map(e => `${e.senderEmail}|${e.subject}|${e.timestamp}`));
        const fresh = result.emails.filter(e => !existingSignatures.has(`${e.senderEmail}|${e.subject}|${e.timestamp}`));
        const merged = [...fresh, ...existing].slice(0, 100);
        setCrmState("syncedEmails", merged);
        return res.json({
          ...result,
          pulledCount: fresh.length,
          emails: merged,
        });
      }
      return res.json(result);
    } catch (err: any) {
      console.error("IMAP email sync error:", err);
      return res.status(502).json({
        configured: true,
        pulledCount: 0,
        error: err?.message || "Failed to connect to IMAP server",
      });
    }
  });

  app.post("/api/email/send", async (req, res) => {
    try {
      const to = typeof req.body?.to === "string" ? req.body.to.trim() : "";
      const subject = typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
      const text = typeof req.body?.text === "string" ? req.body.text : "";

      if (!to || !to.includes("@") || !subject || !text) {
        return res.status(400).json({ error: "Recipient email, subject, and body are required" });
      }

      const result = await sendSmtpEmail({ to, subject, text });
      if (!result.sent) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (err: any) {
      console.error("SMTP send error:", err);
      return res.status(502).json({ sent: false, error: err?.message || "SMTP send failed" });
    }
  });

  // --- ZERO-COST AI EMAIL DRAFTER (Ollama -> Gemini Free Tier -> Built-in Template) ---
  app.post("/api/generate-email", async (req, res) => {
    try {
      const { lead, goal, tone, customInstructions, preferLocalOllama } = req.body || {};
      if (!lead || !lead.companyName) {
        return res.status(400).json({ error: "Lead information is required" });
      }

      const result = await generateZeroCostEmail({
        lead,
        goal,
        tone,
        customInstructions,
        preferLocalOllama: Boolean(preferLocalOllama),
      });
      return res.json(result);
    } catch (err: any) {
      console.error("AI Email Generation Error:", err);
      return res.status(500).json({
        error: "Failed to generate email",
        message: err?.message || String(err),
      });
    }
  });

  // --- SELF-HOSTED SERVER DIAGNOSTICS ---
  app.get("/api/system/status", (_req, res) => {
    try {
      const autoRefresh = getCrmStateByKey<boolean>("prospectAutoRefresh");
      return res.json(getSystemDiagnostics(autoRefresh !== false));
    } catch {
      return res.status(500).json({ error: "Failed to read system diagnostics" });
    }
  });

  // --- DEPLOYMENT BUNDLE & DOCUMENTATION DOWNLOADS ---
  const DEPLOYMENT_DOCS: Record<string, { fileName: string; relPath: string }> = {
    sdd: {
      fileName: "Solution-Design-Document.md",
      relPath: path.join("docs", "Solution-Design-Document.md"),
    },
    guide: {
      fileName: "Deployment-Guide-Step-by-Step.md",
      relPath: path.join("docs", "Deployment-Guide-Step-by-Step.md"),
    },
  };

  app.get("/api/deployment/docs/:docId", (req, res) => {
    try {
      const entry = DEPLOYMENT_DOCS[req.params.docId];
      if (!entry) {
        return res.status(404).json({ error: "Document not found" });
      }
      const rootDir = path.resolve(process.cwd());
      const resolvedPath = path.resolve(rootDir, entry.relPath);
      if (!resolvedPath.startsWith(rootDir + path.sep) || !fs.existsSync(resolvedPath)) {
        return res.status(404).json({ error: "Document file unavailable" });
      }
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${entry.fileName}"`);
      return res.sendFile(resolvedPath);
    } catch (err: any) {
      console.error("Failed to download deployment doc:", err);
      return res.status(500).json({ error: "Failed to read document" });
    }
  });

  app.get("/api/deployment/bundle.zip", (_req, res) => {
    try {
      const { buffer } = buildDeploymentBundleZip(process.cwd());
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", 'attachment; filename="enterprise-crm-deployment-bundle.zip"');
      res.setHeader("Content-Length", String(buffer.length));
      return res.send(buffer);
    } catch (err: any) {
      console.error("Failed to build deployment ZIP bundle:", err);
      return res.status(500).json({ error: "Failed to package deployment bundle" });
    }
  });

  // Health check API
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", db: "sqlite" });
  });

  // Scheduled daily background refresh (02:00 AM server time) for mandatory India & UAE hubs
  const rotatingHubs = [
    { country: "India", city: "Bengaluru" },
    { country: "UAE", city: "Dubai" },
    { country: "India", city: "Mumbai" },
    { country: "UAE", city: "Abu Dhabi" },
    { country: "India", city: "Chennai" },
    { country: "India", city: "Pune" },
  ];
  let hubIndex = 0;

  cron.schedule("0 2 * * *", async () => {
    try {
      const enabled = getCrmStateByKey<boolean>("prospectAutoRefresh");
      if (enabled === false) return;
      const target = rotatingHubs[hubIndex % rotatingHubs.length];
      hubIndex++;
      await searchOpenStreetMapProspects({
        country: target.country,
        city: target.city,
      });
    } catch (err) {
      console.error("Scheduled prospect refresh failed:", err);
    }
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Zero-Cost CRM Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
