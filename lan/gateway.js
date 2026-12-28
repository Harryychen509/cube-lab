const http = require('node:http');
const fs = require('node:fs');
const {isIPv4, BlockList} = require('node:net');
const config = JSON.parse(fs.readFileSync('config.json','utf8').replace(/^\uFEFF/,''));
const ip = config.listenIP;
if (!isIPv4(ip) || ip === '0.0.0.0' || !Array.isArray(config.allowedIPs)) {
  throw Error('Check listenIP and allowedIPs in config.json');
}
const allowed = new BlockList();
allowed.addAddress(ip);
allowed.addAddress('127.0.0.1');
for (const entry of config.allowedIPs) {
  if (typeof entry !== 'string') throw Error('Expected an IPv4 address or CIDR');
  const parts = entry.split('/');
  const [address, prefix] = parts;
  if (!isIPv4(address) || parts.length > 2 ||
      (parts.length === 2 && !/^(?:[1-9]|[12][0-9]|3[0-2])$/.test(prefix))) {
    throw Error('Invalid IPv4 address or CIDR in allowedIPs');
  }
  if (prefix) {
    const numeric = address.split('.').reduce((total, part) => total * 256 + Number(part), 0);
    if (numeric % (2 ** (32 - Number(prefix))) !== 0) throw Error('Use the network address for CIDR');
    allowed.addSubnet(address, Number(prefix));
  } else {
    allowed.addAddress(address);
  }
}
const origin = 'http://' + ip + ':4108';
const backend = 'http://127.0.0.1:4107';
const page = fs.readFileSync('index.html');
const routes = new Set(['/cubejs-api/v1/load','/cubejs-api/v1/sql','/cubejs-api/v1/meta']);
const prompt = [
  'Generate only a valid Cube REST query JSON object, no SQL or explanation.',
  'Use measures ["prg.total"] for volume or ["prg.records"] for record count.',
  'Dimensions: product.brand (Orbito,Lunexa,Fablo,Piko), product.family, prg.geo (East,West,North,South), prg.version (203501,203502), prg.month (2035-01 through 2035-03).',
  'Default to latest version 203502 unless comparing versions or explicitly requested otherwise.',
  'Example filter: {"member":"prg.version","operator":"equals","values":["203502"]}. Use filters array. Use order object and numeric limit if requested.',
  'For unsupported requests return {"error":"unsupported"}.'
].join('\n');
const key = process.env.LAB_API_KEY || config.apiKey;
let endpoint;
if (config.baseURL && config.model) {
  endpoint = new URL(config.baseURL);
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.search || endpoint.hash)
    throw Error('Invalid model base URL');
  endpoint.pathname = endpoint.pathname.replace(/\/+$/, '');
  if (!endpoint.pathname.endsWith('/chat/completions'))
    endpoint.pathname = endpoint.pathname.replace(/\/$/,'') + '/chat/completions';
}
function json(res, status, obj) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(obj));
}
let busy = false;
async function generate(req,res) {
  if (!endpoint) return json(res,503,{error:'请在工作电脑配置 baseURL 和 model 后重启入口。'});
  if (busy) return json(res,429,{error:'模型正在处理另一个问题，请稍后再试。'});
  busy = true;
  try {
    let raw = '';
    req.setEncoding('utf8');
    for await (const part of req) {
      raw += part;
      if (raw.length > 4096) return json(res,413,{error:'问题过长'});
    }
    const question = JSON.parse(raw).question;
    if (typeof question !== 'string' || !question.trim() || question.length > 1000)
      return json(res,400,{error:'请输入 1 至 1000 字的问题。'});
    const headers = {'Content-Type':'application/json'};
    if (key) headers.Authorization = 'Bearer ' + key;
    const response = await fetch(endpoint, {
      method:'POST', headers, redirect:'error', signal:AbortSignal.timeout(60000),
      body:JSON.stringify({model:config.model, stream:false, messages:[
        {role:'system',content:prompt},{role:'user',content:question}
      ]})
    });
    if (!response.ok) return json(res,502,{error:'模型接口返回 HTTP ' + response.status});
    const content = (await response.json()).choices[0].message.content;
    const query = JSON.parse(content.trim().replace(/^```(?:json)?/i,'').replace(/```$/,''));
    if (!Array.isArray(query?.measures) || !query.measures.length ||
        !query.measures.every(m=>['prg.total','prg.records'].includes(m)))
      return json(res,422,{error:'模型未返回支持的指标，请换个问题。'});
    return json(res,200,{query});
  } catch {
    return json(res,502,{error:'请检查模型地址、连接和返回的 JSON 格式。'});
  } finally {
    busy = false;
  }
}
const server = http.createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Frame-Options','DENY');
  if (!allowed.check(req.socket.remoteAddress) || 'http://'+req.headers.host !== origin ||
      (req.headers.origin && req.headers.origin !== origin))
    return json(res,403,{error:'访问受限'});
  if (req.method === 'POST' && req.url === '/ask' && req.headers.origin === origin &&
      req.headers['content-type'] === 'application/json') return generate(req,res);
  if (req.method !== 'GET') return json(res,405,{error:'Method not allowed'});
  if (req.url === '/') {
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(page);
  }
  if (!routes.has(req.url.split('?')[0])) return json(res,404,{error:'Unknown route'});
  try {
    const response = await fetch(backend+req.url,{redirect:'error',signal:AbortSignal.timeout(35000)});
    json(res,response.status,await response.json());
  } catch {
    json(res,502,{error:'请先在本机启动 Cube Lab 4107 服务。'});
  }
});
server.on('error',err=>{console.error(err.code, 'Check listenIP and port 4108');process.exitCode=1;});
server.listen(4108,ip,()=>console.log(origin, endpoint ? 'AI enabled' : 'AI not configured'));
