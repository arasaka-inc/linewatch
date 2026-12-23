// "How it works": the rules as a flow chart, with the way the last story took through it lit up.
// The numbers come from the engine, so the chart cannot say something else than the code does.
import { RULES } from '../engine/decide.js';
import { capital, euros, percent, transport } from '../engine/words.js';

// The boxes a story went through.
export function path({ outcome }) {
  if (outcome === 'wait') return ['message', 'read', 'stock', 'nothing'];
  const alone = outcome === 'book' || outcome === 'cancelled';
  return ['message', 'read', 'stock', 'compare', 'pick', 'checks', alone ? 'order' : 'buyer'];
}

export function chart(story) {
  const lit = story ? path(story) : [];
  const { titles, subject, ways, chosen, checks, part, outcome } = story ?? {};
  // `value`: what it was in the last story, only shown when the story came here.
  const box = (id, title, text, value) => {
    const on = lit.includes(id);
    return `<div class="box${on ? ' lit' : ''}"><b>${title}</b>${text ? `<span>${text}</span>` : ''}${on && value ? `<em>${value}</em>` : ''}</div>`;
  };
  const check = (key, question, value) => {
    const ok = checks?.[key];
    return `<div class="check${ok === undefined ? '' : ok ? ' yes' : ' no'}"><span>${question}</span>${ok === undefined ? '' : `<b>${value}</b>`}</div>`;
  };
  const row = (main, exit = '') => `<li>${main}${exit}</li>`;
  const said = { approved: 'You ordered it.', refused: 'You rejected it.', cancelled: 'You cancelled it.' }[outcome];

  return `<ol class="flow${story ? ' played' : ''}">
    ${row(box('message', 'A message comes in', '', subject))}
    ${row(box('read', 'Read it', 'Which part, what happened, how long, how many', titles?.meaning))}
    ${row(box('stock', 'Does the stock last?', `With at least ${RULES.minStockHours} hours to spare`, titles?.line), box('nothing', 'Yes', 'Do nothing'))}
    ${row(box('compare', 'Compare every factory that can deliver', 'By truck, express truck and plane', ways && `${ways.length} for ${part.many}.`))}
    ${row(box('pick', `Take the cheapest that is at least ${percent(RULES.minOnTime)} sure`, 'None that sure? The one with the best chance', chosen && `${capital(transport(chosen))} from ${chosen.city}.`))}
    ${row(`<div class="box${lit.includes('checks') ? ' lit' : ''}"><b>Three checks</b><div class="checks-row">
      ${check('cost', `At most ${euros(RULES.maxCost)}?`, chosen && euros(chosen.cost))}
      ${check('onTime', `At least ${percent(RULES.minOnTime)} sure?`, chosen && percent(chosen.onTime))}
      ${check('safe', 'No dangerous goods?', checks?.safe ? 'None' : 'Dangerous')}
    </div></div>`)}
    <li class="ends">${box('order', 'All yes', 'Linewatch orders it and tells the buyer', said)}${box('buyer', 'Any no', 'The buyer decides: Order or Reject', said)}</li>
  </ol>`;
}
