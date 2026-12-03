@echo off
title RetailMan ERP & POS - Windows Launcher
echo ============================================================
echo   RetailMan ERP & POS System - Windows Edition
echo ============================================================
echo.

cd /d "%~dp0\.."

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Node.js 22+ is required on Windows. Download from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
)

if not exist "dist" (
  echo Building production bundle...
  call npm run build
)

set NODE_ENV=production
set PORT=3000

echo Starting RetailMan ERP Server on http://localhost:3000 ...
start "" http://localhost:3000
node server.ts
pause
