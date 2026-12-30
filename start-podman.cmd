@echo off
setlocal
pushd "%~dp0" || exit /b 1
podman info >nul 2>&1
if errorlevel 1 (
  echo Check podman machine list and run podman machine start.
  goto fail
)
if not defined NODE_REPOSITORY set "NODE_REPOSITORY=public.ecr.aws/docker/library/node"
podman image exists localhost/cube-lab:node-797b6501
if errorlevel 1 set "LAB_BUILD=1"
if /i "%~1"=="--build" set "LAB_BUILD=1"
if defined LAB_BUILD (
  podman build --build-arg "NODE_REPOSITORY=%NODE_REPOSITORY%" -t localhost/cube-lab:node-797b6501 -f Containerfile . || goto fail
)
podman run --pull=never -d --rm --name cube-lab-demo -p 127.0.0.1:4107:4107 localhost/cube-lab:node-797b6501 || goto fail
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
echo Check podman info and port 4107.
pause
popd
exit /b 1
