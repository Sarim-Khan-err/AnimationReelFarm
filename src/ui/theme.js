// The switch between the light and the dark design. public/theme.js reads the choice before the next page is drawn.
import { $ } from './page.js';

const KEY = 'cfp-theme';
const root = document.documentElement;

export function startTheme() {
  const button = $('#theme');
  function wear(theme) {
    root.dataset.theme = theme;
    const next = theme === 'dark' ? 'light' : 'dark';
    button.setAttribute('aria-label', `Switch to the ${next} design`);
    button.title = next === 'dark' ? 'Dark' : 'Light';
    $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  }
  button.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, theme); // before the page changes, because the change can come a moment later
    } catch {
      // Storage is off, so the choice holds for this page only.
    }
    if (document.startViewTransition) document.startViewTransition(() => wear(theme));
    else wear(theme);
  });
  // The Back button can bring a page back as it was, and another tab can change the choice.
  const follow = () => {
    try {
      const theme = localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
      if (theme !== root.dataset.theme) wear(theme);
    } catch {
      // Storage is off.
    }
  };
  addEventListener('pageshow', (e) => e.persisted && follow());
  addEventListener('storage', (e) => e.key === KEY && follow());
  wear(root.dataset.theme);
}
