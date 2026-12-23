// Reads a message with plain rules: which part, from which factory, what happened, how long, how many.
// The rules know the words that the messages here use, and take only what is written.
import { FACTORIES, PARTS } from './world.js';

const oneOf = (words) => new RegExp(`\\b(${words.join('|')})\\b`, 'i');

const PART = oneOf(Object.values(PARTS).flatMap(({ one, many }) => [many, one]));
const FACTORY = oneOf(Object.keys(FACTORIES));
// The first kind that fits counts: goods on hold may also be cracked, but it is the hold that matters.
const WHAT = {
  held: /\b(quality|on) hold\b/i,
  lost: /\b(lost|stolen|destroyed)\b/i,
  damaged: /\b(damaged|broken|cracked)\b/i,
  late: /\b(late|later|delayed|stuck|closed|broke down)\b/i,
};
const DURATION = /\b(\d+) (hour|day|week)s?\b/i;
const HOURS = { hour: 1, day: 24, week: 168 };
const SHARE = /\b(\d+) of (\d+)\b/;
const SHARE_WORDS = /\b(a quarter|half|all|the whole) (of them|load)\b/i;
const SHARES = { 'a quarter': 0.25, half: 0.5, all: 1, 'the whole': 1 };
const COUNT = new RegExp(`\\b(\\d[\\d,]*) ${PART.source}`, 'i');

// The facts, and the marks: where in the text they stand, as [start, end].
export function read(text) {
  const facts = { part: null, from: null, what: null, late: null, share: null, count: null };
  const marks = [];
  const take = (pattern, name, value) => {
    const match = pattern.exec(text);
    if (!match) return;
    facts[name] = value(...match);
    marks.push([match.index, match.index + match[0].length]);
  };

  take(PART, 'part', (word) => Object.keys(PARTS).find((part) => [PARTS[part].one, PARTS[part].many].includes(word.toLowerCase())));
  take(FACTORY, 'from', (city) => city);
  const what = Object.keys(WHAT).find((kind) => WHAT[kind].test(text));
  if (what) take(WHAT[what], 'what', () => what);
  take(DURATION, 'late', (_, number, unit) => number * HOURS[unit.toLowerCase()]);
  take(SHARE, 'share', (_, some, all) => some / all);
  take(SHARE_WORDS, 'share', (_, words) => SHARES[words.toLowerCase()]);
  take(COUNT, 'count', (_, number) => Number(number.replaceAll(',', '')));
  return { facts, marks: joined(marks) };
}

// Marks in order, with those that touch made into one.
function joined(marks) {
  const out = [];
  for (const [start, end] of marks.sort((a, b) => a[0] - b[0])) {
    if (out.length && start <= out.at(-1)[1] + 1) out.at(-1)[1] = Math.max(out.at(-1)[1], end);
    else out.push([start, end]);
  }
  return out;
}
