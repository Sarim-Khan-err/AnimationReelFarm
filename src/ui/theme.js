// The switch between the light and the dark design. public/theme.js reads the choice before the next page is drawn.
import { $ } from './page.js';

const KEY = 'cfp-theme';
const root = document.documentElement;

export function startTheme() {
  const button = $('#theme');
  let worn = 'light'; // the last choice. The page itself follows a moment later
  function wear(theme) {
    root.dataset.theme = worn = theme;
    const next = theme === 'dark' ? 'light' : 'dark';
    button.setAttribute('aria-label', `Switch to the ${next} design`);
    button.title = next === 'dark' ? 'Dark' : 'Light';
    $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  }
  button.addEventListener('click', () => {
    const theme = worn === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, theme); // before the page changes, because the change can come a moment later
    } catch {
      // Storage is off, so the choice holds for this page only.
    }
    if (!document.startViewTransition) return wear(theme);
    worn = theme;
    // A newer change takes over from one that still moves. The browser reports that as an error, but nothing is wrong.
    document.startViewTransition(() => wear(worn)).ready.catch(() => {});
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
