const fs = require('node:fs');
const tls = require('node:tls');
const config=JSON.parse(fs.readFileSync('config.json','utf8').replace(/^\uFEFF/,''));
const url=new URL(config.baseURL);
if(url.protocol!=='https:') throw Error('Expected an HTTPS Base URL');
const s=tls.connect({host:url.hostname,servername:url.hostname,port:Number(url.port)||443,rejectUnauthorized:true});
s.setTimeout(12000,()=>s.destroy(Error('TLS timeout')));
s.on('secureConnect',()=>{console.log('TLS OK - certificate verified. No model request sent.');s.end()});
s.on('error',e=>{console.error('TLS failed:',e.code||e.message);process.exitCode=1});
