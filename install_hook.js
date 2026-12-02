(async () => {
  // Capture search API responses by hooking fetch/XHR before results load.
  // The search page calls /api/sns/web/v1/search/notes with signed headers via page's own fetch.
  if (!window.__xhsCaptured) {
    window.__xhsCaptured = [];
    const of = window.fetch;
    window.fetch = async function (...args) {
      const r = await of.apply(this, args);
      try {
        const u = typeof args[0] === 'string' ? args[0] : args[0].url;
        if (/search\/(notes|user)|homefeed/.test(u)) {
          const c = r.clone();
          c.text().then(t => window.__xhsCaptured.push({ url: u.slice(0, 150), body: t.slice(0, 200000), ts: Date.now() }));
        }
      } catch (e) {}
      return r;
    };
    const oo = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u, ...rest) {
      this.__url = u;
      return oo.call(this, m, u, ...rest);
    };
    const os = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (...a) {
      this.addEventListener('load', () => {
        try {
          if (/search\/(notes|user)/.test(this.__url || '')) {
            window.__xhsCaptured.push({ url: (this.__url || '').slice(0, 150), body: this.responseText.slice(0, 200000), ts: Date.now() });
          }
        } catch (e) {}
      });
      return os.apply(this, a);
    };
  }
  return 'hooks installed, captured=' + window.__xhsCaptured.length;
})()
