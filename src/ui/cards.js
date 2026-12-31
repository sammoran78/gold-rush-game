// Cards stop the game to tell you something or ask you to choose. They queue up, one at a time.
import { CHAPTERS } from '../core/chapters.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const link = ([name, href]) => el('a', { textContent: `Source: ${name}`, href, target: '_blank', rel: 'noopener' });

export class Cards {
  constructor(onChange) {
    this.queue = [];
    this.now = null;
    this.onChange = onChange;
    addEventListener('keydown', (e) => {
      if (!this.now) return;
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; // arrows move between buttons
      if (step) {
        const all = [...$('card').querySelectorAll('button:enabled')];
        all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus();
        return e.preventDefault();
      }
      if (!['KeyE', 'Escape'].includes(e.code) || e.repeat) return;
      if (this.now.buttons.length === 1) { e.preventDefault(); this.press(0); }
    });
  }
  // { kind, title, text, more, source, year, list, buttons: [[label, action, { note, off }]] }
  show(card) {
    this.queue.push({ buttons: [['Carry on']], ...card });
    if (!this.now) this.next();
  }
  next() {
    const c = (this.now = this.queue.shift() ?? null);
    $('card').hidden = !c;
    if (c) {
      const box = el('div', { className: c.kind ?? '' });
      if (c.year) box.append(timeline(c.year), el('p', { className: 'bigyear', textContent: c.year }));
      box.append(el('h2', { id: 'cardTitle', textContent: c.title }));
      for (const text of [c.text, c.more].filter(Boolean)) box.append(el('p', { textContent: text }));
      if (c.source) box.append(link(c.source));
      if (c.list) box.append(c.list);
      box.append(el('footer', {}, ...c.buttons.map(([label, , { note, off } = {}], i) => { const b = el('button', { textContent: label, disabled: !!off }); if (note) b.append(el('small', { textContent: note })); b.addEventListener('click', () => this.press(i)); return b; })));
      $('card').replaceChildren(box);
      box.querySelector('button:enabled').focus({ preventScroll: true });
    }
    this.onChange(!!c);
  }
  press(i) {
    const go = this.now.buttons[i][1];
    this.next();
    go?.();
  }
}

function timeline(year) {
  return el('ol', { className: 'years', ariaHidden: 'true' }, ...CHAPTERS.map((c) => el('li', { className: c.year < year ? 'past' : c.year === year ? 'now' : '', textContent: c.year })));
}
// The story so far: every year you have reached, with what really happened.
export function storyList(chapter) {
  return el('ol', { className: 'story' }, ...CHAPTERS.map((c, i) => (i <= chapter
    ? el('li', {}, el('b', { textContent: `${c.year}: ${c.real.headline}` }), el('p', { textContent: c.real.text }), link(c.real.source))
    : el('li', { className: 'later' }, el('b', { textContent: `${c.year}: still to come` })))));
}
