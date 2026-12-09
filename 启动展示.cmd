@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to start the presentation.
  pause
  exit /b 1
)
node scripts\serve.mjs --open %*
if errorlevel 1 pause
