@echo off
setlocal
pushd "%~dp0" || exit /b 1
if exist "company-ca.pem" set "NODE_EXTRA_CA_CERTS=%CD%\company-ca.pem"
if exist node.exe (
  ".\node.exe" --use-system-ca start.js
) else (
  node --use-system-ca start.js
)
pause
popd
