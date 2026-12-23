// Where a playing story stands: which step, what the buyer answered, which way is shown on the globe.
// Pure: every function takes a place in the story and gives the next one, so any button may be pressed at any time.

export const start = (story) => ({ story, step: 0, answer: null, way: null, seconds: 0 });

export const steps = ({ story }) => Object.keys(story.titles);
export const stepName = (place) => steps(place)[place.step];
export const atEnd = (place) => place.step === steps(place).length - 1;

// The story waits here until the buyer orders or rejects.
export const asking = (place) => place.story.outcome === 'ask' && stepName(place) === 'notice';

// To any step. Going back to the notification or before it takes the buyer's answer back; nobody gets past it without one.
export function go(place, step, answer = place.answer) {
  const notice = steps(place).indexOf('notice');
  const past = notice >= 0 && step > notice;
  if (past && place.story.outcome === 'ask' && !answer) step = notice;
  return { ...place, step, answer: past ? answer : null, way: null, seconds: 0 };
}

export const next = (place) => (atEnd(place) ? place : go(place, place.step + 1));
export const back = (place) => go(place, Math.max(0, place.step - 1));
