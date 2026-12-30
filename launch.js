const { fork, spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:4107';
const test = process.argv.includes('--test');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function ready() {
  try {
    const page = await fetch(base, { signal: AbortSignal.timeout(1500) });
    return page.ok && (await page.text()).includes('Cube Lab');
  } catch {
    return false;
  }
}

async function verify() {
  const browser = await fetch(base + '/database');
  assert.ok(browser.ok && (await browser.text()).includes('数据库浏览'));
  const snapshot = await (await fetch(base + '/api/lab-data')).json();
  assert.equal(snapshot.products.length, 6);
  assert.equal(snapshot.records.length, 144);
  const query = {
    measures: ['prg.total'],
    dimensions: ['product.brand', 'prg.geo'],
    filters: [
      { member: 'prg.version', operator: 'equals', values: ['203502'] },
      { member: 'prg.total', operator: 'gt', values: ['25000'] }
    ],
    order: { 'prg.total': 'desc' }
  };
  const response = await fetch(base + '/cubejs-api/v1/load?query=' +
    encodeURIComponent(JSON.stringify(query)), { signal: AbortSignal.timeout(30000) });
  const result = await response.json();
  if (result.error) throw Error(result.error);
  assert.deepEqual(result.data.map(row => Number(row['prg.total'])),
    [43100, 34300, 33600, 31350, 29050, 28750]);
  assert.equal(result.data[4]['product.brand'], 'Orbito');
  assert.equal(result.data[4]['prg.geo'], 'East');
  console.log('Cube Query OK: 6 rows, Orbito East = 29050');
}

async function main() {
  let server;
  try {
    if (!(await ready())) {
      server = fork('./server.js');
      for (let attempt = 0; !(await ready()); attempt++) {
        if (server.exitCode !== null || attempt >= 120) throw Error('Server unavailable on ' + base);
        await sleep(500);
      }
    }
    await verify();
    if (test) {
      server?.kill();
      return;
    }
    console.log(base + '  |  Ctrl+C to stop');
    if (process.platform === 'win32') spawn('explorer.exe', [base], {stdio:'ignore'}).unref();
    if (server) process.on('SIGINT', () => server.kill());
  } catch (error) {
    server?.kill();
    console.error(error);
    process.exitCode = 1;
  }
}
main();
