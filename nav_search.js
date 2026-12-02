(async () => {
  // edith API is cross-origin; the site calls it with signed headers via its own XHR.
  // Easiest: navigate the actual tab to the search results page and scrape rendered results.
  location.href = 'https://www.xiaohongshu.com/search_result?keyword=' + encodeURIComponent('炒股') + '&source=web_explore_feed';
  return 'navigating';
})()
