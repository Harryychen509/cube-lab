@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "NODE_DIR=%CD%\.runtime\node-v22.24.0-win-x64"
set "PATH=%NODE_DIR%;%PATH%"
if not exist ".runtime" mkdir .runtime
if exist "%NODE_DIR%\node.exe" if exist "%NODE_DIR%\npm.cmd" goto dependencies
echo Downloading Node.js for Windows x64...
curl.exe --fail --location --retry 3 --output .runtime\node.zip https://nodejs.org/dist/v22.24.0/node-v22.24.0-win-x64.zip || goto fail
powershell.exe -NoProfile -Command "if ((Get-FileHash .runtime\node.zip -Algorithm SHA256).Hash -ne '4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366') {throw 'Node.js checksum mismatch'}" || goto fail
tar.exe -xf .runtime\node.zip -C .runtime || goto fail
del .runtime\node.zip
:dependencies
if not exist demo.sqlite goto fail
if exist node_modules\.lab-ready if exist node_modules\sqlite3\build\Release\node_sqlite3.node (
  fc /b package-lock.json node_modules\.lab-ready >nul && goto run
)
echo Installing Cube and SQLite...
call npm.cmd ci --no-fund --no-audit || goto fail
copy /y package-lock.json node_modules\.lab-ready >nul || goto fail
:run
node launch.js %1
if errorlevel 1 goto fail
popd
exit /b 0
:fail
echo Cube Lab failed. Check the messages above.
if /i not "%~1"=="--test" pause
popd
exit /b 1
