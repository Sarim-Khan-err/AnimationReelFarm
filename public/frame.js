// Draws the frame around the page as it was on the page before, so that it stands still while the rest changes: the
// side open or closed, the place that is chosen, and the categories. It runs before the browser draws anything, because
// of rel="expect" in the head of each page. src/ui/shell.js writes down what it needs and brings it up to date.
(() => {
  const side = document.querySelector('#side');
  try {
    if (sessionStorage.getItem('cfp-side') === 'open') document.documentElement.dataset.side = 'open';
    sessionStorage.removeItem('cfp-side');
    const { shelf = [], saved = '' } = JSON.parse(localStorage.getItem('cfp-frame')) ?? {};
    side.querySelector('#saved-count').textContent = saved;
    for (const { id, name, picture } of shelf) {
      const link = document.createElement('a');
      link.href = `./category.html?id=${encodeURIComponent(id)}`;
      const thumb = document.createElement('span');
      thumb.className = 'thumb';
      if (picture) {
        const image = new Image();
        Object.assign(image, { src: picture, alt: '', decoding: 'sync' });
        thumb.append(image);
      }
      const words = document.createElement('span');
      words.textContent = name;
      link.append(thumb, words);
      const item = document.createElement('li');
      item.append(link);
      side.querySelector('#side-categories').append(item);
    }
  } catch {
    // Storage is off or holds something else. The frame then fills in a moment later.
  }
  const { place } = document.body.dataset;
  const query = new URLSearchParams(location.search);
  const show =
    place === 'categories' && /^(creators|saved|results)$/.test(query.get('show')) ? query.get('show') : place;
  for (const link of side.querySelectorAll('a')) {
    const id = new URL(link.href).searchParams.get('id');
    if (id ? id === query.get('id') : link.dataset.place === show) link.setAttribute('aria-current', 'page');
  }
  document.querySelector('#hot').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '\u2318K' : 'Ctrl K';
})();
