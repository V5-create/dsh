(() => {
  // Probe performance resource entries for API endpoints that look like trend/search data
  const entries = performance.getEntriesByType('resource')
    .map(e => e.name)
    .filter(u => /api|edith|sns|trend|search|hot|rank/i.test(u));
  return JSON.stringify([...new Set(entries)].slice(0, 60));
})()
