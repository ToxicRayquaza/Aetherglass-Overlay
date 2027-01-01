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
echo Get your client ID and secret at https://www.fflogs.com/api/clients/
powershell.exe -NoLogo -NoProfile -Command "if (!$env:FFLOGS_CLIENT_ID) { $env:FFLOGS_CLIENT_ID = Read-Host 'Client ID' }; if (!$env:FFLOGS_CLIENT_SECRET) { $secret = Read-Host 'Client secret' -AsSecureString; $env:FFLOGS_CLIENT_SECRET = [System.Net.NetworkCredential]::new('', $secret).Password }; node.exe .\fflogs.js; exit $LASTEXITCODE"
if errorlevel 1 pause
endlocal
