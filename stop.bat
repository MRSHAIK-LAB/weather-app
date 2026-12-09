@echo off
setlocal

echo Stopping AeroPulse Weather Backend and Frontend servers...

taskkill /FI "WINDOWTITLE eq AeroPulse Weather Backend*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq AeroPulse Weather Frontend*" /T /F >nul 2>nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'uvicorn\s+app\.main:app|vite.*5173|AeroPulse Weather' } | ForEach-Object { taskkill /PID $_.ProcessId /T /F 2>$null | Out-Null }; foreach ($p in @(8000,5173)) { Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | ForEach-Object { if ($_.OwningProcess -gt 0) { taskkill /PID $_.OwningProcess /T /F 2>$null | Out-Null } } }" >nul 2>nul

echo [OK] Backend (port 8000) and Frontend (port 5173) have been stopped.
pause
