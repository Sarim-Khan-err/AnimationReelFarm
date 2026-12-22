const labels = ['Script', 'Style', 'Voice', 'Music', 'Create', 'Watch', 'Edit', 'Export'];
const ids = labels.map((label) => label.toLowerCase());

// A previous step can be revisited without losing access to later work.
export function startSteps(onChoose) {
  const nav = document.querySelector('#steps');
  if (!nav.hasAttribute('aria-label')) nav.setAttribute('aria-label', 'Make a reel');
  const buttons = labels.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.step = ids[index];
    button.setAttribute('aria-label', label);
    const mark = document.createElement('span');
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = index + 1;
    button.append(mark, label);
    button.addEventListener('click', () => onChoose(ids[index]));
    return button;
  });
  nav.replaceChildren(...buttons);

  let last = 0;
  nav.addEventListener('keydown', (event) => {
    const index = buttons.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last };
    if (!Object.hasOwn(next, event.key)) return;
    event.preventDefault();
    buttons[Math.max(0, Math.min(last, next[event.key]))].focus();
  });

  function update(current, furthest = current) {
    const active = ids.indexOf(current);
    last = Math.max(active, ids.indexOf(furthest));
    buttons.forEach((button, index) => {
      const done = index < active;
      button.disabled = index > last;
      button.classList.toggle('complete', done);
      if (index === active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      button.setAttribute('aria-description', `Step ${index + 1} of ${ids.length}${done ? ', complete' : ''}`);
    });
  }

  update('script');
  return update;
}
