// CDP helper: evaluate JS in a page tab
// usage: node cdp_eval.js <tabIdOrUrlSubstring> <jsExpressionFile>
const WebSocket = require('C:/Users/Administrator/AppData/Roaming/npm/node_modules/openclaw/node_modules/ws');
const http = require('http');

async function getTabs() {
  return new Promise((res, rej) => {
    http.get('http://127.0.0.1:9222/json', r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d)));
    }).on('error', rej);
  });
}

async function main() {
  const [, , match, exprFile] = process.argv;
  const expr = require('fs').readFileSync(exprFile, 'utf8');
  const tabs = await getTabs();
  const tab = tabs.find(t => t.type === 'page' && (t.url.includes(match) || t.title.includes(match)));
  if (!tab) { console.error('NO_TAB: ' + match); process.exit(2); }
  const ws = new WebSocket(tab.webSocketDebuggerUrl, { perMessageDeflate: false });
  const res = await new Promise((resolve, reject) => {
    ws.on('open', () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } }));
    });
    ws.on('message', d => {
      const msg = JSON.parse(d);
      if (msg.id === 1) resolve(msg);
    });
    ws.on('error', reject);
    setTimeout(() => reject(new Error('timeout')), 20000);
  });
  console.log(JSON.stringify(res.result, null, 1).slice(0, 100000));
  ws.close();
}
main().catch(e => { console.error(e.message); process.exit(1); });
