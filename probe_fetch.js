(async () => {
  // Try XHS search suggest / hot list endpoints from within page context (cookies apply automatically)
  const tryFetch = async (url) => {
    try {
      const r = await fetch(url, { credentials: 'include' });
      const t = await r.text();
      return { url, status: r.status, len: t.length, head: t.slice(0, 200) };
    } catch (e) { return { url, err: String(e).slice(0, 100) }; }
  };
  const urls = [
    'https://edith.xiaohongshu.com/api/sns/web/v1/search/hotlist?gid=',
    'https://www.xiaohongshu.com/web_api/sns/v1/search/hotlist',
    'https://edith.xiaohongshu.com/api/sns/web/v1/homefeed',
  ];
  const out = [];
  for (const u of urls) out.push(await tryFetch(u));
  return JSON.stringify(out);
})()
