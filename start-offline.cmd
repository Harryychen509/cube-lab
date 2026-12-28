@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "PATH=%CD%;%PATH%"
".\node.exe" launch.js %1
if errorlevel 1 (
  if /i not "%~1"=="--test" pause
  popd
  exit /b 1
)
popd
