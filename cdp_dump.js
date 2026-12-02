// One keyword cycle: install hook, scroll, dump captured JSON to file
// usage: node cdp_dump.js xiaohongshu out.json
const WebSocket = require('C:/Users/Administrator/AppData/Roaming/npm/node_modules/openclaw/node_modules/ws');
const http = require('http');
const fs = require('fs');

async function getTabs() {
  return new Promise((res, rej) => {
    http.get('http://127.0.0.1:9222/json', r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d)));
    }).on('error', rej);
  });
}
function evalIn(tab, expr) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(tab.webSocketDebuggerUrl, { perMessageDeflate: false });
    let done = false;
    ws.on('open', () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } })));
    ws.on('message', d => { const m = JSON.parse(d); if (m.id === 1) { done = true; resolve(m.result); ws.close(); } });
    ws.on('error', reject);
    setTimeout(() => { if (!done) { ws.close(); reject(new Error('eval timeout')); } }, 25000);
  });
}

async function main() {
  const [, , match, outFile] = process.argv;
  const tabs = await getTabs();
  const tab = tabs.find(t => t.type === 'page' && t.url.includes(match));
  if (!tab) { console.error('NO_TAB'); process.exit(2); }

  // 1. install hook
  await evalIn(tab, `(() => {
    if (!window.__xhsCaptured) {
      window.__xhsCaptured = [];
      const of = window.fetch;
      window.fetch = async function (...args) {
        const r = await of.apply(this, args);
        try {
          const u = typeof args[0] === 'string' ? args[0] : args[0].url;
          if (/search\\/notes/.test(u)) {
            const c = r.clone();
            c.text().then(t => window.__xhsCaptured.push({ url: u, body: t }));
          }
        } catch (e) {}
        return r;
      };
    }
    window.__xhsCaptured = [];
    return 'hooked';
  })()`);

  // 2. scroll a few times to trigger API calls
  for (let i = 0; i < 3; i++) {
    await evalIn(tab, `window.scrollTo(0, document.body.scrollHeight); 'ok'`);
    await new Promise(r => setTimeout(r, 2500));
  }

  // 3. dump
  const res = await evalIn(tab, `JSON.stringify((window.__xhsCaptured||[]).map(c=>c.body))`);
  const val = res.result && res.result.value;
  fs.writeFileSync(outFile, val || '[]');
  console.log('captured responses:', JSON.parse(val || '[]').length, '->', outFile);
  process.exit(0);
}
main().catch(e => { console.error('ERR', e.message); process.exit(1); });
