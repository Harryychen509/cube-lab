process.env.CUBEJS_DB_TYPE = 'sqlite';
// Use the JS planner so the SQLite filter override below applies.
process.env.CUBEJS_TESSERACT_SQL_PLANNER = 'false';
const express = require('express');
const crypto = require('node:crypto');
process.env.CUBEJS_DB_NAME = __dirname + '/demo.sqlite';
process.env.CUBEJS_TELEMETRY = 'false';
process.env.CUBEJS_CACHE_AND_QUEUE_DRIVER = 'memory';
const CubeCore = require('@cubejs-backend/server-core');
const { SqliteQuery } = require('@cubejs-backend/schema-compiler/dist/src/adapter/SqliteQuery');

// SQLite aggregate expressions have no column affinity. Cube binds filter values as text.
class LabQuery extends SqliteQuery {
  newFilter(filter) {
    const condition = super.newFilter(filter);
    if (['prg.total', 'prg.records'].includes(condition.measure)) {
      condition.castParameter = () => 'CAST(? AS NUMERIC)';
    }
    return condition;
  }
}

const cube = new CubeCore({
  dialectFactory: () => LabQuery,
  schemaPath: 'model',
  apiSecret: crypto.randomBytes(32).toString('hex'),
  devServer: false,
  scheduledRefreshTimer: false,
  checkAuth: async req => { req.securityContext = {}; }
});
const app = express();
app.use((req, res, next) => {
  if (req.headers.host !== '127.0.0.1:4107' ||
      (req.headers.origin && req.headers.origin !== 'http://127.0.0.1:4107')) {
    return res.sendStatus(403);
  }
  const homeHead = req.method === 'HEAD' && req.path === '/';
  if ((!homeHead && req.method !== 'GET') || !['/', '/database', '/api/lab-data', '/cubejs-api/v1/load', '/cubejs-api/v1/sql', '/cubejs-api/v1/meta'].includes(req.path)) {
    return res.sendStatus(404);
  }
  next();
});
app.get('/', (req, res) => res.sendFile(__dirname + '/index.html'));
app.get('/database', (req,res)=>res.sendFile(__dirname + '/database.html'));
app.get('/api/lab-data', (req,res)=>{
  res.set('Cache-Control','no-store');
  const sqlite = require('sqlite3');
  const db = new sqlite.Database(process.env.CUBEJS_DB_NAME,sqlite.OPEN_READONLY,err=>{
    if(err) return res.status(503).json({error:'无法打开模拟数据库'});
    db.all('SELECT id,brand,family FROM product ORDER BY id', (err,products)=>{
      if(err){ db.close(); return res.status(503).json({error:'无法读取产品目录'}); }
      db.all('SELECT id,product_id,version,geo,month,volume FROM prg ORDER BY id',(err,records)=>{
        db.close();
        if(err) return res.status(503).json({error:'无法读取预测明细'});
        res.json({products,records});
      });
    });
  });
});
cube.initApp(app).then(() => app.listen(4107, process.env.LAB_CONTAINER === '1' ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('Cube Lab http://127.0.0.1:4107');
}));
if (process.env.LAB_CONTAINER === '1') {
  process.once('SIGTERM', () => process.exit(0));
}
