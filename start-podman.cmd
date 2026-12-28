@echo off
setlocal
pushd "%~dp0" || exit /b 1
podman info >nul 2>&1
if errorlevel 1 (
  echo Start the Podman machine in Podman Desktop, then retry.
  goto fail
)
podman image exists localhost/cube-lab:demo
if errorlevel 1 (
  podman build -t localhost/cube-lab:demo -f Containerfile . || goto fail
)
podman run -d --rm --name cube-lab-demo -p 127.0.0.1:4107:4107 localhost/cube-lab:demo || goto fail
powershell.exe -NoProfile -Command "for ($i=0; $i -lt 30; $i++) {try {Invoke-WebRequest -UseBasicParsing http://127.0.0.1:4107/ -TimeoutSec 2 -ErrorAction Stop | Out-Null; exit 0} catch {Start-Sleep 1}}; exit 1"
if errorlevel 1 goto failedStart
podman exec cube-lab-demo node launch.js --test || goto failedStart
start "" "http://127.0.0.1:4107/"
echo Stop with: podman stop cube-lab-demo
popd
exit /b 0
:failedStart
podman logs cube-lab-demo
podman stop cube-lab-demo
:fail
echo Check Podman Desktop and port 4107.
pause
popd
exit /b 1
