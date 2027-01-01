@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer from https://nodejs.org/ and reopen this launcher.
  pause
  exit /b 1
)
echo Aetherglass - public FFLogs rankings
node.exe .\fflogs.js
if errorlevel 1 pause
endlocal
