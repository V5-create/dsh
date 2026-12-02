(async () => {
  // Navigate to search results for a finance keyword and count note volume by month.
  // This is the "扒指数" approach: use XHS search result counts + note timestamps as a proxy index.
  // Step 1: open search page for keyword via location change, done outside; here assume we're on search page.
  // Try calling the local-search API used by the web app (it sets x-s headers via a hook we can try without signature first)
  const r = await fetch('https://edith.xiaohongshu.com/api/sns/web/v1/search/notes?keyword=' + encodeURIComponent('炒股') + '&page=1&page_size=20&search_id=&sort=general&note_type=0', { credentials: 'include' });
  const t = await r.text();
  return JSON.stringify({ status: r.status, head: t.slice(0, 400) });
})()
