@echo off
setlocal
cd /d "%~dp0"
echo Aetherglass updater - requires Node.js 22 or later.
node.exe .\installer.js
pause
