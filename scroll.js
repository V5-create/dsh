(() => {
  // Scroll down to trigger loading more search results through the hooked fetch
  window.scrollTo(0, document.body.scrollHeight);
  return 'scrolled, h=' + document.body.scrollHeight;
})()
