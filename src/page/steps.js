// The HTML of each step of a story.
import { PLANT } from '../engine/world.js';
import { RULES } from '../engine/decide.js';
import { euros, percent, plural, span, transport, weekday, when } from '../engine/words.js';

const trip = (way) => `${transport(way)} from ${way.city}`.replace(/^./, (c) => c.toUpperCase());

// The message with the words that Linewatch understood in <mark>.
function message({ text, marks, from, subject }) {
  let html = '', end = 0;
  for (const [a, b] of marks) {
    html += `${text.slice(end, a)}<mark>${text.slice(a, b)}</mark>`;
    end = b;
  }
  return mail(from, subject, html + text.slice(end));
}

// The same mail as a form: every gap shows its choice in the sentence, with the real <select> invisible on top of it.
export const form = ({ from, subject }, pieces) => mail(from, subject, pieces.map((piece) => (!piece.name ? piece
  : `<span class="gap"><span aria-hidden="true">${piece.options.find(([value]) => value === piece.value)[1]}</span><select name="${piece.name}" aria-label="${piece.label}">${
    piece.options.map(([value, text]) => `<option value="${value}"${value === piece.value ? ' selected' : ''}>${text}</option>`).join('')}</select></span>`)).join(''));

const mail = (from, subject, html) =>
  `<article class="mail"><header><b>${from}</b><span>${subject}</span></header><p>${html}</p></article>`;

// The stock over the next days, down to the moment the plant stops; with `after`, the rescue on top.
function chart({ now, part, before, after, plan, chosen }, rescued) {
  const { curve, stopsAt } = rescued ? after : before;
  const end = Math.max((before.stopsAt ?? 0) * 1.6, plan.due + 24, rescued ? chosen.arrives * 1.2 : 0);
  const top = Math.max(...curve.filter(([at]) => at <= end).map(([, level]) => level)) * 1.08;
  const x = (at) => (Math.min(at, end) / end) * 480, y = (level) => 150 - (level / top) * 130;
  const line = (points) => points.map(([at, level]) => `${x(at).toFixed(1)},${y(level).toFixed(1)}`).join(' ');
  // The stretch of the curve on the paper, cut at the right edge.
  const inside = curve.filter(([at]) => at <= end), next = curve[inside.length], last = inside.at(-1);
  if (next) inside.push([end, last[1] + ((next[1] - last[1]) * (end - last[0])) / (next[0] - last[0])]);
  const days = [];
  for (let at = 24 - now.getUTCHours() - now.getUTCMinutes() / 60; at < end; at += 24) days.push(at);
  const every = Math.ceil(days.length / 6);
  const point = (at, level, kind, label) => {
    const left = x(at) > 330;
    return `<circle class="${kind}" cx="${x(at)}" cy="${y(level)}" r="6"/><text class="${kind}" x="${x(at) + (left ? -14 : 14)}" y="${y(level) - 12}" text-anchor="${left ? 'end' : 'start'}">${label}</text>`;
  };
  const about = `Stock of ${part.many}: ${plan.stock.toLocaleString('en')} now`;
  return `<figure class="chart"><figcaption>${about}</figcaption>
    <svg viewBox="0 0 480 176" role="img" aria-label="${about}. ${stopsAt === null ? 'It never runs out.' : `It runs out ${when(now, stopsAt)}.`}">
      <path class="floor" d="M0 150H480"/>
      <text class="day now" x="0" y="172">Now</text>
      ${days.filter((_, i) => i % every === 0 && x(days[i]) > 60).map((at) => `<text class="day" x="${x(at)}" y="172">${weekday(now, at + 12).slice(0, 3)}</text>`).join('')}
      <polygon points="0,150 ${line(inside)} ${x(inside.at(-1)[0])},150"/>
      <polyline class="${rescued && !after.stopped ? 'good' : ''}" points="${line(inside)}"/>
      ${stopsAt !== null && stopsAt <= end ? point(stopsAt, 0, 'bad', 'The plant stops') : ''}
      ${rescued ? point(chosen.arrives, curve.find(([at, level]) => at === chosen.arrives && level > 0)[1], 'good', 'New parts arrive') : ''}
    </svg></figure>`;
}

const BUTTONS = {
  ask: '<button data-answer="approved" class="main">Order</button><button data-answer="refused">Reject</button>',
  book: '<button data-answer="cancelled">Cancel order</button>',
};

const HTML = {
  message,
  meaning: message,
  line: (story) => {
    const { before, part, plan } = story;
    const note = before.stopsAt !== null ? `A stopped plant costs ${euros(PLANT.stopCostPerHour / 60)} every minute.`
      : `At the lowest point there are ${part.many} for ${span(before.lowest.level / plan.use)}.`;
    return `${chart(story)}<p>${note}</p>`;
  },
  options: ({ now, ways, chosen, quantity, part, before }) => `
    <p>${plural(quantity, part.one, part.many)}, before ${when(now, before.stopsAt ?? before.lowest.at)}.${ways.length > 1 ? ' Choose one to see it on the globe.' : ''}</p>
    <ol class="ways">${ways.map((way) => `
      <li><button data-way="${way.city}"${way === chosen ? ' class="best"' : ''}>
        <span><b>${trip(way)}</b><b>${euros(way.cost)}</b></span>
        <span>Arrive${way.vehicles === 1 ? 's' : ''} ${when(now, way.arrives)}<em>${way.verdict}</em></span>
      </button></li>`).join('')}
    </ol>`,
  decision: ({ outcome, checks, chosen, part }) => {
    if (outcome === 'wait') return `<p>New ${part.many} would cost money and save nothing. Linewatch keeps watching the stock.</p>`;
    const check = (ok, text) => `<li class="${ok ? 'yes' : 'no'}">${text}</li>`;
    return `<p>${trip(chosen)}, ${euros(chosen.cost)}.</p>
      <ul class="checks">
        ${check(checks.cost, `${checks.cost ? 'Below' : 'Above'} the limit of ${euros(RULES.maxCost)}`)}
        ${check(checks.onTime, `${percent(chosen.onTime)} chance to be in time`)}
        ${check(checks.safe, checks.safe ? 'No dangerous goods' : 'Dangerous goods')}
      </ul>`;
  },
  result: (story) => (story.outcome === 'refused' || story.outcome === 'cancelled' ? chart(story) : `${chart(story, true)}
    <p>${plural(story.quantity, story.part.one, story.part.many)} arrive ${when(story.now, story.chosen.arrives)}, for ${euros(story.chosen.cost)}.</p>`),
  notice: ({ notice: { title, text, rows, why }, outcome }) => `
    <article class="notice">
      <header><img src="assets/icon.svg" alt="" width="28" height="28"><b>Linewatch</b><span>now</span></header>
      <h2>${title}</h2>
      <p>${text}</p>
      ${rows ? `<dl>${rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>` : ''}
      ${why ? `<p class="note">${why}</p>` : ''}
      ${BUTTONS[outcome] ? `<div class="buttons">${BUTTONS[outcome]}</div>` : ''}
    </article>`,
};

export const html = (story, step) => HTML[step](story);
