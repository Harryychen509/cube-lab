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
const routes = new Set(['/api/lab-data','/cubejs-api/v1/load','/cubejs-api/v1/sql','/cubejs-api/v1/meta']);
const planner = require('./planner');
const prompt = planner.prompts.join('\n');
function modelURL(base) {
  const url = new URL(base);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw Error('Invalid model base URL');
  url.pathname = url.pathname.replace(/\/+$/, '');
  if (!url.pathname.endsWith('/chat/completions')) url.pathname += '/chat/completions';
  return url;
}
let endpoint = config.baseURL && config.model ? modelURL(config.baseURL) : null;
const envKey = process.env.LAB_API_KEY;
function settings() {
  return {baseURL:config.baseURL || '',model:config.model || '',
    keySource:envKey ? 'env' : config.apiKey ? 'file' : 'none'};
}
async function configure(req,res) {
  if (req.socket.remoteAddress !== ip) return json(res,403,{error:'仅部署电脑可配置模型。'});
  if (req.method === 'GET') return json(res,200,settings());
  if (req.method !== 'POST' || req.headers.origin !== origin || req.headers['content-type'] !== 'application/json')
    return json(res,403,{error:'请从本机页面保存。'});
  let data;
  try {
    let raw = '';
    req.setEncoding('utf8');
    for await (const part of req) {
      raw += part;
      if (raw.length > 8192) return json(res,413,{error:'配置过长。'});
    }
    data = JSON.parse(raw);
  } catch { return json(res,400,{error:'无法读取配置。'}); }
  if (![data?.baseURL,data?.model,data?.apiKey].every(v=>typeof v==='string'))
    return json(res,400,{error:'配置格式错误。'});
  const baseURL = data.baseURL.trim(), model = data.model.trim();
  if (!model || !baseURL || /\s/.test(baseURL) || !/^https?:\/\//i.test(baseURL))
    return json(res,400,{error:'请填写完整的 HTTP 或 HTTPS 地址及模型 ID。'});
  let next;
  try { next = modelURL(baseURL); }
  catch { return json(res,400,{error:'请检查地址，不要包含用户名、密码或查询参数。'}); }
  const apiKey = data.clearKey === true ? '' : data.apiKey.trim() || config.apiKey || '';
  if (envKey && (data.apiKey || data.clearKey || (endpoint && next.href !== endpoint.href)))
    return json(res,400,{error:'使用环境变量密钥时，请在本地配置文件中修改接口地址后重启。'});
  if (!envKey && apiKey && !data.apiKey.trim() && next.href !== endpoint?.href)
    return json(res,400,{error:'更改接口地址时，请重新填写密钥或勾选清除密钥。'});
  if ((envKey || apiKey) && next.protocol !== 'https:')
    return json(res,400,{error:'使用 API Key 时请填写 HTTPS 地址。'});
  if (apiKey && !/^[!-~]+$/.test(apiKey)) return json(res,400,{error:'密钥含有无效字符。'});
  const updated = {...config, baseURL, model, apiKey};
  const tmp = 'config.json.' + require('node:crypto').randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp,JSON.stringify(updated,null,2)+'\n',{flag:'wx',mode:0o600});
    fs.renameSync(tmp,'config.json');
  } catch {
    try { fs.unlinkSync(tmp); } catch {}
    return json(res,500,{error:'保存失败，请检查入口目录的写入权限。'});
  }
  Object.assign(config,updated);
  endpoint = next;
  return json(res,200,settings());
}
function json(res, status, obj) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(obj));
}
let busy = false;
async function generate(req,res) {
  if (!endpoint) return json(res,503,{error:'请在部署电脑的网页上打开「AI 模型配置」并保存设置。'});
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
    const key = envKey || config.apiKey;
    if (key) headers.Authorization = 'Bearer ' + key;
    const response = await fetch(endpoint, {
      method:'POST', headers, redirect:'error', signal:AbortSignal.timeout(120000),
      body:JSON.stringify({model:config.model, stream:false, messages:[
        {role:'system',content:prompt},{role:'user',content:question}
      ]})
    });
    if (!response.ok) return json(res,502,{error:'模型接口返回 HTTP ' + response.status});
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); }
    catch {
      const kind = /^\s*</.test(text) ? 'HTML，可能跳转到了登录页面' :
        /^\s*data:/.test(text) ? '流式数据，请确认支持 stream=false' : '非 JSON 或空响应';
      return json(res,502,{error:'HTTP '+response.status+'，接口返回'+kind+'。'});
    }
    const choice = data?.choices?.[0];
    if (choice?.finish_reason === 'length') return json(res,502,{error:'模型输出被截断，请检查推理与输出长度限制。'});
    const msg = choice?.message;
    let content = msg?.content;
    if(Array.isArray(content)) content=content.map(x=>x?.text || '').join('');
    if(typeof content!=='string'||!content.trim()) return json(res,502,{error:msg?.reasoning_content?
      '响应只有推理内容，没有最终答案。':'响应缺少 choices[0].message.content，请核对接口格式。'});
    content=content.trim().replace(/^<think>[\s\S]*?<\/think>/i,'').trim();
    const block=content.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    let query;
    try { query=JSON.parse(block?block[1]:content); }
    catch {return json(res,422,{error:'模型已连接，但最终答案不是有效的查询 JSON。'});}
    if(typeof query?.error==='string')return json(res,422,{error:query.error.slice(0,250)});
    try {
      planner.compile(query);
      if (/占比|份额|占.*比例/.test(question) && query.operation!=='share')throw Error('模型遗漏占比，请明确分子和分母。');
      if (/增减|增长率|变化量|CTC/i.test(question) && query.operation!=='compare')throw Error('请明确目标版和基准版。');
    } catch(err){return json(res,422,{error:err.message});}
    return json(res,200,{query});
  } catch(err) {
    const code=err.cause?.code || err.name;
    const hint=err.name==='TimeoutError'?'模型等待超过 120 秒':
      /CERT|TLS|SSL|ISSUER|SELF_SIGNED|UNABLE_TO_VERIFY_LEAF_SIGNATURE/.test(code)?'证书验证失败，请联系 IT 核对受信任证书':
      /ENOTFOUND|EAI_AGAIN/.test(code)?'域名解析失败，请检查公司网络或 VPN':
      /redirect/i.test(err.cause?.message||'')?'接口返回重定向，请确认 API 入口和登录要求':
      /TIMEOUT|ETIMEDOUT/.test(code)?'网络连接或读取超时':
      '模型连接或读取失败，请检查代理和网络';
    return json(res,502,{error:hint+' ('+code+')'});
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
  if (req.url === '/model-settings') return configure(req,res);
  if (req.method === 'POST' && req.url === '/ask' && req.headers.origin === origin &&
      req.headers['content-type'] === 'application/json') return generate(req,res);
  if (req.method !== 'GET' && !(req.method === 'HEAD' && req.url === '/')) return json(res,405,{error:'Method not allowed'});
  if (req.url === '/planner.js') {
    res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'});
    return res.end(fs.readFileSync('planner.js'));
  }
  if (req.url === '/database') {
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(fs.readFileSync(fs.existsSync('database.html') ? 'database.html' : '../database.html'));
  }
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
