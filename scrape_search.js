(() => {
  // Scrape rendered search result cards: title + author + time + likes
  const cards = [...document.querySelectorAll('section.note-item, .note-item')];
  const items = cards.slice(0, 30).map(c => {
    const t = c.querySelector('.title, [class*="title"]')?.innerText?.trim();
    const author = c.querySelector('.author .name, .name, [class*="author"]')?.innerText?.trim();
    const like = c.querySelector('.like-wrapper .count, [class*="like"] .count, .count')?.innerText?.trim();
    return { t: t?.slice(0, 50), a: author?.slice(0, 20), like };
  }).filter(x => x.t);
  return JSON.stringify({ n: cards.length, items, sample: document.body.innerText.slice(0, 400) });
})()
