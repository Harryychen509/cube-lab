@echo off
setlocal
pushd "%~dp0" || exit /b 1
if exist node.exe (
  ".\node.exe" start.js
) else (
  node start.js
)
pause
popd
