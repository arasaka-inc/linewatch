// The page has four views: home, a story that plays step by step, how it works, and a mail with gaps to pick.
// Everything on the screen follows from `state` (flow.js says how a story moves), so any button may be pressed at any time.
import { CASES, play } from '../engine/cases.js';
import { PICKED, ownCase, pieces } from '../engine/own.js';
import { answer } from '../engine/story.js';
import { asking, atEnd, back, go, next, start, stepName, steps } from './flow.js';
import { createGlobe } from './globe.js';
import { chart } from './how.js';
import { HOME, scene } from './scenes.js';
import { form, html } from './steps.js';

const SECONDS = { message: 5, meaning: 5, line: 6, options: 8, decision: 5, notice: 9, result: 5 };

const $ = (id) => document.getElementById(id);
const globe = createGlobe($('globe'));
const state = { view: 'home', place: null, paused: false, picked: PICKED, origin: 'home' }; // origin: where Back goes from the form
let lastCase = null, lastStory = null, lastFrame = 0;

const running = () => state.view === 'story' && !state.paused && !asking(state.place) && !atEnd(state.place);

function set(change) {
  const before = { ...state };
  Object.assign(state, change);
  render(before);
  lastFrame = 0;
  if (running()) requestAnimationFrame(tick);
}

// --- What the buttons do ---

function playCase() {
  const others = CASES.filter(({ id }) => id !== lastCase);
  const next = others[Math.floor(Math.random() * others.length)];
  lastCase = next.id;
  playStory(play(next, anySeed()));
}

const anySeed = () => Math.floor(Math.random() * 2 ** 32);

const playStory = (story) => set({ view: 'story', place: start(story), paused: false });

// A click on a card stops the story only until the next step. The Pause button stops it until it is pressed again.
const move = (place) => set({ place, paused: state.paused === 'button' && 'button' });

const forward = () => move(next(state.place));

const home = () => set({ view: 'home', place: null });
const write = () => state.view !== 'write' && set({ view: 'write', origin: state.view });

$('home').onclick = home;
$('play').onclick = $('another').onclick = $('another-how').onclick = playCase;
$('write').onclick = $('write-home').onclick = $('write-end').onclick = $('write-how').onclick = write;
$('how').onclick = $('how-end').onclick = () => set({ view: 'how', paused: state.paused || 'card' });
$('how-back').onclick = () => set({ view: 'story' });
$('back').onclick = () => (state.place.step ? move(back(state.place)) : home());
$('pause').onclick = () => set({ paused: state.paused ? false : 'button' });
$('next').onclick = forward;
$('form').onsubmit = (event) => { event.preventDefault(); playStory(play(ownCase(state.picked), anySeed())); };
$('form').onchange = ({ target: { name, value } }) => {
  const gaps = pieces({ ...state.picked, [name]: value }).filter((piece) => piece.name);
  set({ picked: { ...state.picked, ...Object.fromEntries(gaps.map((gap) => [gap.name, gap.value])) } });
  $('form').elements[name].focus(); // it was drawn anew
};
$('write-back').onclick = () => set({ view: state.origin });
$('bars').onclick = ({ target }) => target.matches('button') && move(go(state.place, [...$('bars').children].indexOf(target)));
$('body').onclick = ({ target }) => {
  const { way, answer: said } = target.closest('button')?.dataset ?? {};
  if (way) set({ place: { ...state.place, way }, paused: state.paused || 'card' });
  if (said) move(go(state.place, state.place.step + 1, said));
};

// --- Time ---

function tick(time) {
  if (!running()) return;
  const { place } = state;
  if (lastFrame) place.seconds += Math.min(0.1, (time - lastFrame) / 1000); // a hidden tab gets no frames, so the story waits
  lastFrame = time;
  const length = SECONDS[stepName(place)];
  $('bars').children[place.step].style.setProperty('--done', Math.min(1, place.seconds / length));
  if (place.seconds >= length) forward(); // starts its own next frame
  else requestAnimationFrame(tick);
}

// --- Drawing ---

function render(before) {
  const { view, place, paused } = state, focused = document.activeElement;
  document.body.dataset.view = view;
  if (view === 'home') globe.show(HOME);
  if (view === 'write') {
    const own = ownCase(state.picked);
    $('mail').innerHTML = form(own, pieces(state.picked));
    globe.show(scene(play(own, 0), 'message')); // the way of these parts, as in the case that follows
  }
  if (view === 'how') {
    $('chart').innerHTML = chart(lastStory);
    $('lit').hidden = !lastStory;
    $('how-back').hidden = !place; // from the header there may be no story to go back to
  }
  if (view !== before.view) scrollTo(0, 0);
  if (view === 'story') renderStory(place, before.view === 'story' ? before.place : null, paused);
  // A button that is gone gives the focus to the title, so the keyboard and a screen reader go on from there.
  if (focused !== document.body && !focused.offsetParent) $('title').focus({ preventScroll: true });
}

function renderStory(place, before, paused) {
  const story = place.answer ? answer(place.story, place.answer) : place.story;
  const name = stepName(place), end = atEnd(place), sameStory = place.story === before?.story;
  const shown = place.way ?? story.chosen?.city;
  if (!sameStory || place.step !== before.step) {
    $('title').textContent = story.titles[name];
    // The message stays where it is while its words light up.
    if (!(name === 'meaning' && sameStory && stepName(before) === 'message')) $('body').innerHTML = html(story, name);
    $('story').dataset.step = name;
  }
  if (!sameStory || place.step !== before.step || place.way !== before.way) globe.show(scene(story, name, shown));
  for (const card of $('body').querySelectorAll('[data-way]')) card.setAttribute('aria-pressed', card.dataset.way === shown);

  const full = (i) => i < place.step || (i === place.step && (end || asking(place)));
  $('bars').innerHTML = steps(place).map((_, i) =>
    `<button aria-label="Step ${i + 1}" ${i === place.step ? 'aria-current="step"' : ''} style="--done:${full(i) ? 1 : 0}"></button>`).join('');
  $('pause').hidden = $('next').hidden = end || asking(place);
  $('how-end').hidden = $('another').hidden = $('write-end').hidden = !end;
  $('pause').textContent = paused ? 'Continue' : 'Pause';
  if (end) {
    lastStory = story;
    remember();
  }
}

// The first visit shows one button. The rest appears when a case has been played to its end.
function remember() {
  document.body.classList.add('played');
  try { localStorage.setItem('linewatch-played', 'yes'); } catch { /* storage is switched off: only for this visit */ }
}

try { if (localStorage.getItem('linewatch-played')) remember(); } catch { /* the same */ }

set({});
