const fs = require('node:fs');
const os = require('node:os');
const readline = require('node:readline/promises');

function networks() {
  const choices = [];
  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    for (const {family, internal, address, netmask, cidr} of addresses) {
      if (internal || family !== 'IPv4' || !cidr) continue;
      if (!/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(address)) continue;
      const mask = netmask.split('.');
      const network = address.split('.').map((part, i) => Number(part) & Number(mask[i])).join('.');
      const prefix = Number(cidr.split('/')[1]);
      if (prefix < 8) continue;
      choices.push({name, address, subnet: network + '/' + prefix});
    }
  }
  return choices;
}

async function setup() {
  const choices = networks();
  if (!choices.length) throw Error('未发现私有 IPv4 网卡，请按 README.md 手动创建 config.json。');
  console.log('请选择办公网卡。该网段内的设备将有权访问练习页面和已配置的 AI 功能。');
  choices.forEach(({name, address, subnet}, i) => console.log(i+1, name, address, subnet));
  const terminal = readline.createInterface({input:process.stdin, output:process.stdout});
  try {
    const selection = await terminal.question('输入网卡序号，直接回车取消：');
    const choice = choices[Number(selection)-1];
    if (!choice) throw Error('已取消，未创建配置。');
    const config = JSON.parse(fs.readFileSync('config.example.json', 'utf8'));
    config.listenIP = choice.address;
    config.allowedIPs = [choice.subnet];
    fs.writeFileSync('config.json', JSON.stringify(config, null, 2)+'\n', {flag:'wx', mode:0o600});
  } finally {
    terminal.close();
  }
}

async function start() {
  process.chdir(__dirname);
  if (!fs.existsSync('config.json')) await setup();
  console.log('正在等待本机 Cube Lab 4107 服务…');
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    const ready = await fetch('http://127.0.0.1:4107/', {signal:AbortSignal.timeout(2000)})
      .then(async res => res.ok && (await res.text()).includes('Cube Lab')).catch(() => false);
    if (ready) { require('./gateway.js'); return; }
    await new Promise(resolve => setTimeout(resolve,1000));
  }
  throw Error('本机 4107 服务未就绪。请检查 Debian 中的 sh run-offline.sh 和 Windows 本机访问。');
}
start().catch(error => {
  console.error(error instanceof SyntaxError ? '请检查本地 JSON 配置格式。' : error.message);
  process.exitCode = 1;
});
