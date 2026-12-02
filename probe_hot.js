(async () => {
  // XHS hot list endpoint used by the web app: /api/sns/web/v1/search/hotlist on edith needs signature headers.
  // But the www.xiaohongshu.com bound version works via same-origin with x-s from page. Try the actual UI search page.
  // First: check the hot topics sidebar rendered on explore page (搜索发现 section)
  const els = [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && /搜索发现|热搜|热点/.test(e.innerText || ''));
  return JSON.stringify({
    found: els.map(e => e.className).slice(0, 5),
    text: els.length ? els[0].closest('section,div')?.innerText?.slice(0, 600) : null
  });
})()
