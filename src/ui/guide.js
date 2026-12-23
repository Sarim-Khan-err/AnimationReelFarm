// The four inputs share one set of controls. The stepper can focus on one at a time.
import { $, element, screen } from './page.js';
import { startSteps } from './steps.js';

const setup = {
  style: ['Choose whose style to copy', 'Pick a category or a creator. You can change it later.'],
  script: ['Write your script', 'Use a short sentence for each scene, or start with the example.'],
  voice: ['Choose your voice', 'Preview a free English voice, add your own recording or skip narration.'],
  music: ['Pick your soundtrack', 'Listen to a sample or turn off the backing track.'],
  create: ['Create your video', 'Check your choices. Select a row to change it.'],
};
const order = Object.keys(setup);
const title = (step) => step[0].toUpperCase() + step.slice(1);

export function startGuide({ box, music, voice, source }) {
  const body = document.body;
  const steps = $('#steps');
  const summary = $('#summary');
  const heading = $('.step-heading');
  const controls = $('#wizard-controls');
  const update = startSteps(choose);
  const busy = () => $('#save').getAttribute('aria-disabled') === 'true';
  let current;
  const chosen = () => Boolean(box.look || box.filming);
  const first = () => (chosen() ? 'script' : 'style'); // what the whole board asks for next

  function mark(step) {
    current = step;
    body.dataset.current = step;
    update(step, screen() === 'done' ? 'export' : 'create');
    $('#advance').textContent = step === 'watch' ? 'Next · Edit' : 'Next · Export';
  }

  function showSummary() {
    const rows = {
      style: box.filming ? 'AI video' : (source.name ?? 'Not chosen yet'),
      script: box.script,
      voice:
        voice.opened === true
          ? (voice.chosen?.name ?? $('#voice').selectedOptions[0].textContent)
          : 'Opening your file',
      music: $('#music').selectedOptions[0].textContent,
    };
    const focused = [...summary.children].indexOf(document.activeElement);
    summary.replaceChildren(
      ...Object.entries(rows).map(([name, value]) =>
        element(
          'button',
          { onclick: () => choose(name) },
          element('b', {}, title(name)),
          element('span', { dir: 'auto' }, value),
          element('i', { ariaHidden: 'true' }, '›'),
        ),
      ),
    );
    if (voice.chosen?.kind === 'builtin' && $('#voicenote').textContent)
      summary.append(element('p', {}, $('#voicenote').textContent));
    summary.children[focused]?.focus({ preventScroll: true });
  }

  for (const event of ['voiceopening', 'voiceopened']) {
    document.addEventListener(event, () => {
      if (!summary.hidden) showSummary();
    });
  }
  document.addEventListener('voiceerror', () => {
    if (screen() !== 'write') return;
    if (body.classList.contains('guided')) settings('voice');
    $('#voice').focus();
  });

  function settings(step) {
    music.stop();
    voice.stopSample();
    mark(step || first());
    body.classList.toggle('guided', Boolean(step));
    controls.hidden = heading.hidden = !step;
    summary.hidden = step !== 'create';
    if (!step) return;
    if (step === 'create') showSummary();
    const [name, hint] = setup[step];
    $('#step-title').textContent = name;
    $('#step-hint').textContent =
      step === 'voice' && location.protocol === 'file:' ? 'Add a recording or skip narration in this demo.' : hint;
    const next = order[order.indexOf(step) + 1];
    $('#previous').hidden = step === order[0];
    $('#next').hidden = !next;
    if (next) $('#next').textContent = 'Next · ' + title(next);
    $('#step-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function choose(step) {
    if (screen() === 'making' || busy() || body.classList.contains('guest')) return;
    if (Object.hasOwn(setup, step)) {
      if (screen() === 'done') $('#again').click();
      settings(step);
    } else if (screen() === 'done') {
      mark(step);
      $('#export-info').hidden = step !== 'export';
      const editor = body.classList.contains('film') ? '#endline' : '.right h2';
      const action = step === 'watch' ? '#pause' : step === 'edit' ? editor : '#save';
      $(action).focus({ preventScroll: true });
      if (step === 'watch' || (innerWidth > 820 && action !== '#endline')) scrollTo(0, 0);
      else $(action).scrollIntoView({ block: 'center' });
    }
  }

  $('#previous').onclick = () => choose(order[order.indexOf(current) - 1]);
  $('#next').onclick = () => {
    if (current === 'style' && !chosen()) return source.ask();
    choose(order[order.indexOf(current) + 1]);
  };
  $('#overview').onclick = () => {
    settings();
    $('#script').focus();
  };
  $('#review').onclick = () => choose('create');
  $('#advance').onclick = () => choose(current === 'watch' ? 'edit' : 'export');
  $('#return-edit').onclick = () => choose('edit');
  $('.right h2').tabIndex = -1;
  $('#export-format').textContent = 'Vertical video · 1080 × 1920 · 30 fps';
  for (const [target, step] of [
    ['.in', 'script'],
    ['.styles', 'style'],
    ['.voice', 'voice'],
    ['.music', 'music'],
  ]) {
    $(target).addEventListener('focusin', () => {
      if (screen() === 'write' && !body.classList.contains('guided')) mark(step);
      if (step !== 'music') music.stop();
      if (step !== 'voice') voice.stopSample();
    });
  }
  $('#music').addEventListener('change', () => {
    $('#voice option[value=""]').textContent = music.mood === 'none' ? 'No voice' : 'No voice, music only';
  });
  for (const selector of ['#swap', '#scenes', '#endline']) {
    $(selector).addEventListener('click', () => {
      if (!busy() && !body.classList.contains('guest') && current !== 'export') mark('edit');
    });
  }
  $('#pause').addEventListener('click', () => {
    if (current === 'edit') mark('watch');
  });

  function showScreen() {
    $('#export-info').hidden = true;
    body.classList.remove('guided');
    heading.hidden = controls.hidden = summary.hidden = true;
    steps.inert = screen() === 'making';
    mark(screen() === 'done' ? 'watch' : screen() === 'making' ? 'create' : first());
  }
  document.addEventListener('reelscreen', showScreen);
  document.addEventListener('stylechosen', () => {
    if (screen() === 'write' && !body.classList.contains('guided')) mark(first());
  });
  showScreen();
  return { choose };
}
