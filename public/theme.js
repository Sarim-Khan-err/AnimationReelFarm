// Chooses light or dark before the page is drawn, so that it never flashes in the wrong one. Light until somebody
// presses the switch. It stands after the stylesheets, so the browser waits for them before it draws anything. Without
// that wait there is no animation from one page to the next.
(() => {
  let theme = 'light';
  try {
    if (localStorage.getItem('cfp-theme') === 'dark') theme = 'dark';
  } catch {
    // Storage is off, so it stays light.
  }
  document.documentElement.dataset.theme = theme;
})();
