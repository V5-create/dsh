// Scrape keyword index: for each keyword, navigate to search page, scroll, capture API responses, extract notes
// usage: node scrape_keywords.js <keyword1> <keyword2> ...
const WebSocket = require('C:/Users/Administrator/AppData/Roaming/npm/node_modules/openclaw/node_modules/ws');
const http = require('http');
const fs = require('fs');

const WS_MOD = 'C:/Users/Administrator/AppData/Roaming/npm/node_modules/openclaw/node_modules/ws';

async function getTabs() {
  return new Promise((res, rej) => {
    http.get('http://127.0.0.1:9222/json', r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d)));
    }).on('error', rej);
  });
}
function evalIn(tab, expr, timeout = 25000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(tab.webSocketDebuggerUrl, { perMessageDeflate: false });
    let done = false;
    ws.on('open', () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } })));
    ws.on('message', d => { const m = JSON.parse(d); if (m.id === 1) { done = true; resolve(m.result); ws.close(); } });
    ws.on('error', reject);
    setTimeout(() => { if (!done) { try { ws.close(); } catch (e) {} reject(new Error('eval timeout')); } }, timeout);
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const HOOK = `(() => {
  if (!window.__xhsHookInstalled) {
    window.__xhsHookInstalled = true;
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
    const oo = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u, ...rest) { this.__u = u; return oo.call(this, m, u, ...rest); };
    const os = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (...a) {
      this.addEventListener('load', () => {
        try { if (/search\\/notes/.test(this.__u || '')) window.__xhsCaptured.push({ url: this.__u, body: this.responseText }); } catch (e) {}
      });
      return os.apply(this, a);
    };
  }
  window.__xhsCaptured = [];
  return 'ok';
})()`;

function extractNotes(bodies) {
  const seen = new Set(); const notes = [];
  for (const b of bodies) {
    let j; try { j = JSON.parse(b); } catch (e) { continue; }
    for (const it of (j.data && j.data.items) || []) {
      if (!it.note_card || seen.has(it.id)) continue;
      seen.add(it.id);
      const nc = it.note_card;
      const ii = nc.interact_info || {};
      const timeStr = (nc.corner_tag_info || []).find(t => t.type === 'publish_time');
      notes.push({
        id: it.id,
        title: nc.display_title || '',
        likes: ii.liked_count || '0',
        collects: ii.collected_count || '0',
        comments: ii.comment_count || '0',
        timeText: timeStr ? timeStr.text : '',
        time: nc.time || null
      });
    }
  }
  return notes;
}

async function main() {
  const keywords = process.argv.slice(2);
  const all = {};
  for (const kw of keywords) {
    const tabs = await getTabs();
    const tab = tabs.find(t => t.type === 'page' && t.url.includes('xiaohongshu'));
    if (!tab) { console.error('no tab'); process.exit(2); }
    // navigate
    await evalIn(tab, `location.href='https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(kw)}&source=web_explore_feed'; 'nav'`);
    await sleep(7000);
    // install hook
    await evalIn(tab, HOOK);
    // scroll to trigger loads
    for (let i = 0; i < 3; i++) {
      await evalIn(tab, `window.scrollTo(0, document.body.scrollHeight); 'ok'`).catch(() => {});
      await sleep(2500);
    }
    const res = await evalIn(tab, `JSON.stringify((window.__xhsCaptured||[]).map(c=>c.body))`).catch(() => null);
    let bodies = [];
    try { bodies = JSON.parse(res.result.value); } catch (e) {}
    const notes = extractNotes(bodies);
    all[kw] = { count: notes.length, notes };
    console.log(kw, '->', notes.length, 'notes');
    await sleep(1500);
  }
  fs.writeFileSync('xhs_keywords_data.json', JSON.stringify(all, null, 1));
  console.log('saved xhs_keywords_data.json');
  process.exit(0);
}
main().catch(e => { console.error('ERR', e.message); process.exit(1); });
