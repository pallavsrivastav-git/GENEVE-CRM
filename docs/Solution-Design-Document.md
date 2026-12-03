# Final Solution Design Document (SDD)
**System:** Enterprise CRM & Access Control Platform (Zero-Subscription Self-Hosted Edition)  
**Target Environment:** On-Premise Windows 11 Server (`$0/month` recurring software cost)  
**Document Version:** Final 1.0  

---

## 1. Executive Summary & Hosting Architecture Decision
* **Selected Hosting Target:** **On-Premise Windows 11 Server** (zero recurring cloud or SaaS fees, **$0/month** software licensing cost).
* **Zero-Cost Stack Highlights:**
  * **Frontend Application:** React 19 + TypeScript + Tailwind CSS v4 + Vite 6 (`dist/`). Includes Clean Light & Sophisticated Dark themes, 5 accent palettes, drag-and-drop Dashboard Grid with JSON Export/Import, Kanban/Table/Heatmap pipeline views, High/Medium/Low task priorities, and lead attachments.
  * **Backend Application Server:** Express on Node.js 22+ LTS (`server.ts` compiled to `dist/server.cjs`, listening on port `3000`).
  * **Primary Built-in Persistence:** Node.js 22 native SQLite in Write-Ahead Logging (`WAL`) mode (`data/crm.sqlite`), plus local disk attachment storage (`data/attachments/`).
  * **Optional Enterprise Database:** **PostgreSQL 16/17 Community Edition** ($0 license) using `db/postgres-schema.sql` (Cloud SQL disabled).
  * **Prospect Discovery:** Free OpenStreetMap Nominatim + Overpass API + daily 02:00 AM background sync (`node-cron`).
  * **Email Sync & Sending:** Direct IMAP (`imapflow` + `mailparser`) and SMTP (`nodemailer`) using Gmail App Passwords, Outlook/M365, or custom mail servers.
  * **AI Email Drafting (3-Tier $0 Fallback):** Local **Ollama** (`OLLAMA_URL`) -> **Gemini API Free Tier** (`GEMINI_API_KEY`) -> Built-in Zero-Cost Template Engine.
  * **24/7 Daemon & Remote Access:** **PM2** process manager + **Caddy** (automatic Let's Encrypt HTTPS) + **Cloudflare Tunnel (`cloudflared`)** for zero-port-forwarding remote access.

---

## 2. System Architecture & Workflow Diagram

```text
+----------------------------------------------------------------------------------+
|                       CLIENT BROWSERS (Office LAN & Remote)                      |
|   LAN: http://<Windows-11-IP>:3000     |     Remote: https://crm.yourdomain.com  |
+-----------------------------------+-----------------------------------+----------+
                                    |                                   |
                                    v                                   v
                      +-------------+-------------+      +--------------+----------+
                      | Windows Defender Firewall |      | Cloudflare Tunnel ($0)  |
                      | Inbound TCP Port 3000     |      | + Caddy Proxy (SSL)     |
                      +-------------+-------------+      +--------------+----------+
                                    +-----------------+-----------------+
                                                      |
                                                      v
+----------------------------------------------------------------------------------+
|                  WINDOWS 11 SERVER (Managed 24/7 via PM2 Daemon)                 |
|                                                                                  |
|  +----------------------------------------------------------------------------+  |
|  | Express + Vite Production Server (node dist/server.cjs on Port 3000)       |  |
|  |                                                                            |  |
|  |  UI Modules                         Backend API Endpoints (/api/*)         |  |
|  |  - Dashboard (Grid + JSON I/O)      - /api/crm/state/:key                  |  |
|  |  - Leads (Kanban + Attachments)     - /api/leads/:id/attachments           |  |
|  |  - Calendar & Task Priorities       - /api/attachments/:id/file            |  |
|  |  - Prospect Finder (OSM Live)       - /api/prospects & /api/prospects/search| |
|  |  - Integrations (IMAP/SMTP + AI)    - /api/email/config, /sync, /send      |  |
|  |  - RBAC, IP Whitelist & Audit Logs  - /api/generate-email & /api/health    |  |
|  +----------------------------------+------------------------+----------------+  |
|                                     |                        |                   |
|                                     v                        v                   |
|  +----------------------------------+------+   +-------------+----------------+  |
|  | Local Storage Folder (./data/)          |   | Optional Local Engines ($0)  |  |
|  |  - data/crm.sqlite (SQLite WAL DB)      |   |  - PostgreSQL 16/17 CE       |  |
|  |  - data/attachments/ (Files <= 10 MB)   |   |    (db/postgres-schema.sql)  |  |
|  +-----------------------------------------+   |  - Ollama Local LLM (:11434) |  |
|                                                +------------------------------+  |
+----------------------------------------------------------------------------------+
                                      |
                                      v
+----------------------------------------------------------------------------------+
|                        WORKFLOW & GOVERNANCE LIFECYCLE                           |
|  [1] Prospect Pull (OSM) / Quick Action --> [2] Lead Kanban & File Attachments   |
|  --> [3] High/Med/Low Tasks (Calendar & Dashboard) --> [4] IMAP Sync & AI Email  |
|  --> [5] Dashboard Layout Export/Import --> [6] RBAC Enforcement & Audit Logs    |
+----------------------------------------------------------------------------------+
```

---

## 3. Data Model & Storage Layout

| Table / Store | Engine | Purpose |
| :--- | :--- | :--- |
| `crm_state` | SQLite WAL (`data/crm.sqlite`) / PostgreSQL (`JSONB`) | Persists leads, users, roles, notifications, workflows, audit logs, table columns, system branding, and custom dashboard layouts (`dashboardLayouts`, `activeDashboardLayoutId`). |
| `prospects` | SQLite WAL / PostgreSQL | Stores OpenStreetMap-discovered B2B prospects with city, industry, contact info, and lead score. |
| `email_config` | SQLite WAL / PostgreSQL | Stores IMAP/SMTP server settings with AES-256-GCM encrypted password (`encrypted_secret`). |
| `lead_attachments` | SQLite WAL + `data/attachments/` | Stores attachment metadata in SQLite and binary files on disk inside `data/attachments/`. |

---

## 4. Security & Reliability Controls
* **Attachment Safety:** Uploads are restricted to an approved extension allowlist (`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.csv`, `.txt`, `.md`, `.ppt`, `.pptx`), capped at **10 MB**, stored with randomized IDs strictly confined inside `data/attachments/`, and served with `X-Content-Type-Options: nosniff` and sanitized `Content-Disposition` headers.
* **Credential Protection:** IMAP/SMTP passwords configured in the UI are encrypted at rest with **AES-256-GCM** using `CRM_ENCRYPTION_KEY` from `.env`.
* **Access & Accountability:** Public sign-ups are disabled (Superadmin invite-only), enforced via role-permission checks, IP whitelisting, 2FA/MFA policy toggle, and searchable CSV-exportable **Audit Logs**.
* **Deployment Bundle Safety:** The built-in deployment bundle exporter excludes `.env`, `data/`, `node_modules/`, `dist/`, and `.git/` so local database records and credentials never leak into shared deployment archives.
