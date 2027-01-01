@echo off
setlocal DisableDelayedExpansion
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; try {" ^
  "$folder=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Aetherglass';" ^
  "$file=Join-Path $folder 'fflogs-v2.dpapi';" ^
  "if (!(Test-Path -LiteralPath $file)) { Write-Host 'No saved Aetherglass credentials.' }" ^
  "elseif ((Read-Host 'Close the helper first. Forget saved FFLogs credentials for this Windows user? [y/N]') -eq 'y') {" ^
  "[IO.File]::Delete($file); Write-Host 'Saved credentials removed. Running helpers remain signed in until closed.';" ^
  "} else { Write-Host 'No change.' }" ^
  "} catch { Write-Host 'Could not remove saved credentials.'; exit 1 }"
pause
endlocal
