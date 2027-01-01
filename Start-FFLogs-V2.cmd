@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
echo Aetherglass - FFLogs V2 - https://www.fflogs.com/api/clients/
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; try {" ^
  "$folder=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Aetherglass';" ^
  "$file=Join-Path $folder 'fflogs-v2.dpapi';" ^
  "$node=Join-Path $env:ProgramFiles 'nodejs\node.exe'; if (!(Test-Path -LiteralPath $node)) { $node=(Get-Command node.exe -CommandType Application | Select-Object -First 1).Source };" ^
  "if ([int](& $node -p 'process.versions.node.split(String.fromCharCode(46))[0]') -lt 22) { throw 'Node version' };" ^
  "if (Test-Path -LiteralPath $file) {" ^
  "$data=[IO.File]::ReadAllLines($file);" ^
  "if ($data.Count -ne 2) { throw 'Invalid file' };" ^
  "$id=ConvertTo-SecureString -String $data[0];" ^
  "$secret=ConvertTo-SecureString -String $data[1];" ^
  "Write-Host 'Using saved credentials. Close this window and run Forget-FFLogs-V2.cmd to reset.';" ^
  "} elseif ($env:FFLOGS_CLIENT_ID -and $env:FFLOGS_CLIENT_SECRET) {" ^
  "Write-Host 'Using existing environment credentials for this session.';" ^
  "} else {" ^
  "$id=Read-Host 'Client ID (masked)' -AsSecureString;" ^
  "$secret=Read-Host 'Client secret (masked)' -AsSecureString;" ^
  "if (!$id.Length -or !$secret.Length) { throw 'Missing credentials' };" ^
  "if ((Read-Host 'Save both with Windows DPAPI for this account on this PC? [y/N]') -eq 'y') {" ^
  "[void][IO.Directory]::CreateDirectory($folder);" ^
  "$lines=@((ConvertFrom-SecureString -SecureString $id),(ConvertFrom-SecureString -SecureString $secret));" ^
  "[IO.File]::WriteAllLines($file,[string[]]$lines);" ^
  "Write-Host 'Saved. Use Test connection in the meter to verify.';" ^
  "} };" ^
  "if ($id) {" ^
  "$env:FFLOGS_CLIENT_ID=[Net.NetworkCredential]::new('', $id).Password;" ^
  "$env:FFLOGS_CLIENT_SECRET=[Net.NetworkCredential]::new('', $secret).Password;" ^
  "};" ^
  "try { & $node .\fflogs.js; exit $LASTEXITCODE }" ^
  "finally { $env:FFLOGS_CLIENT_ID=$null; $env:FFLOGS_CLIENT_SECRET=$null }" ^
  "} catch { Write-Host 'Start failed. Check Node.js 22+, both fields and Windows access. To reset saved sign-in run Forget-FFLogs-V2.cmd.'; exit 1 }"
if errorlevel 1 pause
endlocal
