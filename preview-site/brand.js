/* Display names only. Existing saved filters, tiers and rankings retain their keys. */
(function () {
  'use strict';
  const pages = { catalog: 'Card Explorer', breakpoints: 'One-shot Explorer', history: 'Timeline' };
  function updateTitle() {
    const page = document.querySelector('[data-page][aria-selected="true"]')?.dataset.page;
    if (pages[page]) document.title = 'NOT ENOUGH ELIXIR · ' + pages[page];
  }
  document.addEventListener('click', event => {
    if (event.target.closest('.nee-brand') && document.getElementById('catalog-tab') && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0) {
      event.preventDefault();
      document.getElementById('catalog-tab').click();
      history.replaceState(history.state, '', '#catalog');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (event.target.closest('[data-page]')) queueMicrotask(updateTitle);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', updateTitle, { once: true });
  else updateTitle();
})();
