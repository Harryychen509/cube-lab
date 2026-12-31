@echo off
cd /d "%~dp0"
node.exe -e "const c=JSON.parse(require('fs').readFileSync('config.json','utf8').replace(/^\uFEFF/,''));const origin='http://'+c.listenIP+':4108';fetch(origin+'/ask',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({question:'Total PRG in version 203502'})}).then(r=>r.json()).then(x=>console.log(x.error||'OK: Cube Query generated')).catch(()=>console.log('Check start.cmd and port 4108'))"
pause
