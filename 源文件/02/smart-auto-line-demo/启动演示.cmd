@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js to run the offline demo.
  pause
  exit /b 1
)
node "smart-auto-line\scripts\serve.mjs" %*
if errorlevel 1 pause
