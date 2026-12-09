@echo off
setlocal EnableExtensions EnableDelayedExpansion

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

echo ============================================================
echo   AeroPulse Weather - One-Click Setup ^& Launcher (Windows)
echo ============================================================
echo.

REM --- 1. Check Python 3.10+ ---
where python >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Python is not installed or not on PATH.
    echo Please install Python 3.10 or newer from: https://www.python.org/downloads/
    echo Make sure to check "Add Python to PATH" during installation.
    pause
    exit /b 1
)

python -c "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)" >nul 2>nul
if errorlevel 1 (
    for /f "delims=" %%v in ('python --version 2^>^&1') do set "PY_VER=%%v"
    echo [ERROR] Python 3.10+ is required. Found: !PY_VER!
    echo Download Python 3.10+ from: https://www.python.org/downloads/
    pause
    exit /b 1
)

for /f "delims=" %%v in ('python --version 2^>^&1') do echo [OK] %%v

REM --- 2. Check Node.js 18+ and npm ---
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not on PATH.
    echo Please install Node.js 18 LTS or newer from: https://nodejs.org/
    pause
    exit /b 1
)

node -e "const major = parseInt(process.versions.node.split('.')[0], 10); process.exit(major >= 18 ? 0 : 1);" >nul 2>nul
if errorlevel 1 (
    for /f "delims=" %%v in ('node -v 2^>^&1') do set "NODE_VER=%%v"
    echo [ERROR] Node.js 18+ is required. Found: !NODE_VER!
    echo Download Node.js 18+ from: https://nodejs.org/
    pause
    exit /b 1
)

for /f "delims=" %%v in ('node -v 2^>^&1') do echo [OK] Node.js %%v

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm was not found on PATH. Please reinstall Node.js from: https://nodejs.org/
    pause
    exit /b 1
)

echo.
echo --- Setting up Backend ---
pushd "%ROOT_DIR%\backend"
if errorlevel 1 (
    echo [ERROR] Could not find backend directory at "%ROOT_DIR%\backend".
    pause
    exit /b 1
)

if not exist "venv\Scripts\python.exe" (
    echo Creating Python virtual environment in backend\venv...
    python -m venv venv
    if errorlevel 1 (
        echo [ERROR] Failed to create Python virtual environment.
        popd
        pause
        exit /b 1
    )
)

call "venv\Scripts\activate.bat"
if errorlevel 1 (
    echo [ERROR] Failed to activate backend\venv.
    popd
    pause
    exit /b 1
)

echo Installing backend Python dependencies...
python -m pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] Failed to install backend dependencies. Check your internet connection and try again.
    popd
    pause
    exit /b 1
)

if not exist ".env" (
    if exist ".env.example" (
        copy /Y ".env.example" ".env" >nul
        echo [OK] Created backend\.env from .env.example
    ) else (
        echo [ERROR] backend\.env.example is missing.
        popd
        pause
        exit /b 1
    )
) else (
    echo [OK] backend\.env already exists.
)
popd

echo.
echo --- Setting up Frontend ---
pushd "%ROOT_DIR%\frontend"
if errorlevel 1 (
    echo [ERROR] Could not find frontend directory at "%ROOT_DIR%\frontend".
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Installing frontend npm packages...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Failed to install frontend dependencies. Check your internet connection and try again.
        popd
        pause
        exit /b 1
    )
) else (
    echo [OK] frontend\node_modules already exists.
)

if not exist ".env" (
    if exist ".env.example" (
        copy /Y ".env.example" ".env" >nul
    ) else (
        > ".env" echo VITE_API_BASE_URL=http://localhost:8000
    )
    echo [OK] Created frontend\.env with VITE_API_BASE_URL=http://localhost:8000
) else (
    echo [OK] frontend\.env already exists.
)
popd

echo.
echo --- Starting Backend and Frontend Servers ---
start "AeroPulse Weather Backend" /D "%ROOT_DIR%\backend" cmd /k "call venv\Scripts\activate.bat && python -m uvicorn app.main:app --reload --port 8000"
start "AeroPulse Weather Frontend" /D "%ROOT_DIR%\frontend" cmd /k "npm run dev -- --port 5173"

echo Waiting for backend health check at http://localhost:8000/api/health ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ready = $false; for ($i = 0; $i -lt 60; $i++) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/health' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch {}; Start-Sleep -Seconds 1 }; if (-not $ready) { exit 1 }"
if errorlevel 1 (
    echo [ERROR] Backend did not respond at http://localhost:8000/api/health within 60 seconds.
    echo Check the "AeroPulse Weather Backend" window for details.
    pause
    exit /b 1
)

echo [OK] Backend is healthy!
echo Waiting briefly for Vite frontend at http://localhost:5173 ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "for ($i = 0; $i -lt 25; $i++) { try { $r = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { break } } catch {}; Start-Sleep -Seconds 1 }"

echo Opening http://localhost:5173 in your default browser...
start "" "http://localhost:5173"

echo.
echo ============================================================
echo   Both servers are running!
echo   - Frontend: http://localhost:5173
echo   - Backend:  http://localhost:8000/docs
echo   Run stop.bat to stop both servers.
echo ============================================================
pause
