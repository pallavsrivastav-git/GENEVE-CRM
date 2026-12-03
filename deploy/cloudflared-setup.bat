@echo off
REM Zero-Cost Remote Access Without Static IP or Port Forwarding (Cloudflare Tunnel)
REM Download cloudflared for Windows (free): https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/

echo Step 1: Authenticating with free Cloudflare account...
cloudflared tunnel login

echo Step 2: Creating tunnel crm-local...
cloudflared tunnel create crm-local

echo Step 3: Edit your domain below and run:
echo   cloudflared tunnel route dns crm-local crm.yourdomain.com
echo   cloudflared tunnel run --url http://127.0.0.1:3000 crm-local
pause
