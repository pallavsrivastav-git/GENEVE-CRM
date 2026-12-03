# Final Click-by-Click Deployment Document
*(Written for a non-technical secretary working under supervisor guidance. Every step tells you **which window or program** you are in and **which exact button or tab** to click.)*

---

## Phase 1: Install Free Prerequisites on Windows 11
**Where you are:** Windows 11 Desktop & Web Browser (Chrome or Edge)

1. **Install Node.js 22+ LTS (Required):**
   * Open **Chrome** or **Edge** -> go to `https://nodejs.org` -> click **Download Node.js (LTS)** (ensure version **v22.x** or higher).
   * Click the downloaded `.msi` installer -> click **Next** -> check **I accept** -> click **Next** through all screens -> **Install** -> **Yes** -> **Finish**.
2. **Install PostgreSQL 16/17 Community Edition (Optional — if requested by supervisor):**
   * Go to `https://www.postgresql.org/download/windows/` -> click **Download the installer** -> download Windows x86-64 **PostgreSQL 16/17**.
   * Run the `.exe` -> click **Next** -> enter a database **Password** (write it down for your supervisor) -> keep Port **`5432`** -> **Next** -> uncheck **Stack Builder** -> **Finish**.
   * Open **pgAdmin 4** from Start Menu -> right-click **Databases** -> **Create** -> **Database** (name it `crm_db`) -> right-click `crm_db` -> **Query Tool** -> click the **Open File** folder icon -> pick `db\postgres-schema.sql` inside your CRM folder -> click the **Play (Execute)** icon.
3. **Install Ollama Local AI (Optional — for offline free AI email drafting):**
   * Go to `https://ollama.com/download/windows` -> click **Download for Windows** -> run `OllamaSetup.exe` -> **Install**.
   * Open **Command Prompt** (Windows key -> type `cmd` -> press **Enter**), type `ollama pull llama3.2`, and press **Enter**.

---

## Phase 2: Extract Code & Configure `.env`
**Where you are:** Windows File Explorer & Notepad

1. Extract your downloaded deployment `.zip` into an easy folder, for example: `C:\CRM-App`.
2. Open **File Explorer** and open `C:\CRM-App`.
3. Click **View** at the top -> **Show** -> ensure **File name extensions** is checked.
4. Right-click `.env.example` -> **Copy** -> right-click empty space -> **Paste**.
5. Right-click the copied file -> **Rename** -> type `.env` -> press **Enter** -> click **Yes** on the warning popup.
6. Right-click `.env` -> **Open with** -> **Notepad**, then fill in:
   * `CRM_ENCRYPTION_KEY=YourLongSecretPassphrase2026` *(16+ characters, keeps email passwords encrypted)*
   * `APP_URL=http://localhost:3000` *(or your domain if using remote access)*
   * *(Optional AI)* Either `OLLAMA_URL=http://127.0.0.1:11434` and `OLLAMA_MODEL=llama3.2`, **OR** `GEMINI_API_KEY=<free-tier-key>`
7. Click **File** -> **Save**, then close Notepad.

---

## Phase 3: Build, Start & Keep Online 24/7
**Where you are:** Windows Command Prompt -> Windows Firewall -> Web Browser

1. Inside `C:\CRM-App` in **File Explorer**, click the top address bar, type `cmd`, and press **Enter**.
2. *(Easy Option)* You can double-click `deploy\start-windows.bat` inside `C:\CRM-App\deploy\` for a quick foreground launch, **OR** follow Steps 2–3 below to run 24/7 in the background:
3. Run the install and production build commands one by one in Command Prompt:
   ```bat
   npm install
   npm run build
   ```
4. Install the free **PM2** background service manager and launch the CRM 24/7:
   ```bat
   npm install -g pm2
   pm2 start deploy/ecosystem.config.cjs
   pm2 save
   ```
5. **Verify in Browser:** Open Chrome/Edge -> go to `http://localhost:3000/api/health` (must show `{"status":"ok","db":"sqlite"}`) -> then open `http://localhost:3000`.
6. **Open Office LAN Access (Windows Firewall):**
   * Press **Windows key** -> type `Windows Defender Firewall with Advanced Security` -> press **Enter**.
   * Left panel: click **Inbound Rules** -> Right panel: click **New Rule...**.
   * Choose **Port** -> **Next** -> **TCP** + Specific local ports: `3000` -> **Next** -> **Allow the connection** -> **Next** -> **Next** -> name it `Enterprise CRM Port 3000` -> **Finish**.
   * In Command Prompt, type `ipconfig` to read the server's **IPv4 Address** (e.g., `192.168.1.50`). Office staff connect via `http://192.168.1.50:3000`.
7. *(Optional Remote Access Outside Office)* Run the commands inside `deploy\cloudflared-setup.bat` with your supervisor's free Cloudflare account.

---

## Phase 4: Click-by-Click Inside-App Configuration
**Where you are:** Web Browser at `http://localhost:3000`

1. **Check System Health (`Left Sidebar` -> `Self-Hosted Stack`):**
   * Click **`Refresh Host Metrics`** at top-right -> verify **SQLite Local Persistence** shows **`Active`** and **OpenStreetMap Prospect Sync** shows **`Daily Cron Active`**.
2. **Set Theme & Colors (`Left Sidebar` -> `Settings & Theme`):**
   * In **Appearance & Color Atmosphere**, click **`Clean Light`** or **`Sophisticated Dark`** (or toggle anytime via the **Sun/Moon icon** in the top header).
   * Scroll down on the same page to **Brand Primary Accent Palette** and click your preferred color (`Indigo Accent`, `Emerald Green`, `Royal Violet`, `Electric Blue`, or `Rose Red`).
3. **Set Up Users, Security & Audit Trail (`Left Sidebar` -> `RBAC & Security`):**
   * **Top Banner:** Click **`Enable`** on **2FA / MFA Policy** so it turns **`Active`**.
   * **Top-Right:** Click **`Invite Team Member`** -> fill in Name, Email, Department, and Role -> send invite.
   * **Same-Page Horizontal Tabs (left to right):**
     1. **`User Accounts & Role Controls`** — manage staff roles and pending invites.
     2. **`Roles & Permission Matrix`** — inspect/edit role permissions (or click **`New Custom Role`** at top-right).
     3. **`App Component, Column & Content Customizer`** — update company App Name, Subtitle, System Notice, Footer Text, and visible table columns.
     4. **`IP Whitelisting & 2FA`** — add allowed office IP addresses.
     5. **`Audit Logs`** — verify action tracking and export CSV compliance logs.
4. **Connect Free Email (`Left Sidebar` -> `Integrations Hub`):**
   * Click **`Configure Free IMAP / SMTP`** -> choose **`Gmail (App Password)`**, **`Outlook / M365`**, or **`Custom IMAP / SMTP`** -> enter Email and 16-character App Password -> Save.
   * Back on the same page, click **`Sync Email Now`**, then switch on **`Auto-Sync Background Daemon Active`** and choose your polling interval (`30s`, `2m`, `5m`, or `15m`).
5. **Configure & Share Dashboard (`Left Sidebar` -> `Dashboard Overview`):**
   * Click **`Drag & Drop Grid`** to reorder or resize cards, or **`Customize Metrics & Widgets`** to toggle KPIs/widgets.
   * In the **Saved Layouts** bar below the banner: click **`Save As Custom Layout`** to save, **`Export JSON`** to download a shareable `.json` file, and **`Import JSON`** on teammates' browsers to apply the exact same layout.
6. **Verify Daily Operations (`Left Sidebar` -> `Leads & Pipeline` / `Calendar & Tasks` / `Prospect Finder`):**
   * **`Leads & Pipeline`:** Drag cards between Kanban columns (**New**, **Contacted**, **Negotiating**, **Won**); click a lead card -> scroll to **`Documents & Images`** -> upload a PDF or image (saved in `C:\CRM-App\data\attachments`).
   * **`Calendar & Tasks`:** Confirm **High** (rose/red), **Medium** (amber), and **Low** (emerald) priority badges appear.
   * **`Prospect Finder`:** Select a country/city and run a search to verify OpenStreetMap records pull into local SQLite.

---

## Phase 5: Routine Backup & Recovery (Daily Secretary Checklist)
* **Daily Backup:** Copy `C:\CRM-App\data\` (database + uploaded lead attachments) and `C:\CRM-App\.env` to your office NAS or external drive once per day.
* **After Windows Server Restart:** Open Command Prompt in `C:\CRM-App` and run `pm2 resurrect` (or `pm2 start deploy/ecosystem.config.cjs`), then refresh `http://localhost:3000`.
