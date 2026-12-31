@echo off
setlocal
pushd "%~dp0" || exit /b 1
if exist "company-ca.pem" set "NODE_EXTRA_CA_CERTS=%CD%\company-ca.pem"
".\node.exe" --use-system-ca check-tls.js
pause
popd
