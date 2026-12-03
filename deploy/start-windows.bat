@echo off
REM Zero-Cost Windows 11 On-Premise CRM Launcher
REM Move up to repository root if launched from inside deploy\
if exist "%~dp0..\package.json" cd /d "%~dp0.."

echo ========================================================
echo  Enterprise CRM - Zero-Cost Windows 11 Server Launcher
echo ========================================================

if not exist ".env" (
  echo [INFO] Creating .env from .env.example...
  copy ".env.example" ".env" >nul
  echo [ACTION REQUIRED] Please review .env and set CRM_ENCRYPTION_KEY!
)

echo [1/3] Installing Node.js dependencies...
call npm install
if errorlevel 1 (
  echo [ERROR] npm install failed. Ensure Node.js 22+ LTS is installed.
  pause
  exit /b 1
)

echo [2/3] Building production frontend and server bundle...
call npm run build
if errorlevel 1 (
  echo [ERROR] npm run build failed.
  pause
  exit /b 1
)

echo [3/3] Starting Enterprise CRM on http://localhost:3000 ...
set NODE_ENV=production
set PORT=3000
node dist\server.cjs
pause
