// Cards stop the game to tell you something or ask you to choose. They queue up, one at a time.
import { CHAPTERS } from '../core/chapters.js';
import { showing } from '../core/badges.js';
import { deed, story as told } from '../core/diary.js';
import { photo } from './album.js';
import { MONEY, WORDS } from '../core/words.js';
import { FINDS } from '../core/finds.js';
import { speak, stopVoice } from './sound.js';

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
      if (!['KeyE', 'Escape'].includes(e.code) || e.repeat || this.fresh) return;
      if (this.now.buttons.length === 1) { e.preventDefault(); this.press(0); }
    });
  }
  // { kind, title, text, more, source, year, list, recording, buttons: [[label, action, { note, off }]] }
  show(card) {
    this.queue.push({ buttons: [['Carry on']], ...card });
    if (!this.now) this.next();
  }
  next() {
    globalThis.speechSynthesis?.cancel();
    const c = (this.now = this.queue.shift() ?? null);
    stopVoice();
    if (c?.recording) speak(c.recording);
    $('card').hidden = !c;
    this.since = performance.now();
    if (c) {
      const box = el('div', { className: c.kind ?? '' });
      if (c.year) box.append(timeline(c.year), el('p', { className: 'bigyear', textContent: c.year }));
      if (c.art) box.append(picture(c.art));
      box.append(el('h2', { id: 'cardTitle', textContent: c.title }));
      for (const text of [c.text, c.more].filter(Boolean)) box.append(el('p', { textContent: text }));
      for (const s of c.sources ?? (c.source ? [c.source] : [])) box.append(link(s), ' ');
      if (c.voice) box.append(quote(c.voice));
      if (c.list) box.append(...[c.list].flat());
      box.append(el('footer', {}, ...c.buttons.map(([label, , { note, off } = {}], i) => { const b = el('button', { textContent: label, disabled: !!off }); if (note) b.append(el('small', { textContent: note })); b.addEventListener('click', (e) => { if (e.detail || !this.fresh) this.press(i); }); return b; })));
      if (globalThis.speechSynthesis && c.text && !c.kind?.startsWith('menu')) box.append(readAloud([c.year, c.title, c.text, c.more, c.voice && `${c.voice.who}: ${c.voice.words}`].filter(Boolean).join('. ')));
      $('card').replaceChildren(box);
      box.querySelector('button:enabled').focus({ preventScroll: true });
    }
    this.onChange(!!c);
  }
  get fresh() { return performance.now() - this.since < 500; } // so a key you were already pressing doesn't choose for you
  press(i) {
    const go = this.now.buttons[i][1];
    this.next();
    go?.();
  }
}

// For anyone who would rather listen. Uses the voice built into the computer.
function readAloud(words) {
  const b = el('button', { className: 'aloud', textContent: 'Read aloud' });
  b.addEventListener('click', () => {
    stopVoice();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(words);
    u.lang = 'en-AU';
    u.rate = 0.95;
    speechSynthesis.speak(u);
  });
  return b;
}
// The real words of someone who was there
function quote({ words, who, source }) {
  return el('blockquote', {}, el('q', { textContent: words }), el('cite', { textContent: who }), link(source));
}
function timeline(year) {
  return el('ol', { className: 'years', ariaHidden: 'true' }, ...CHAPTERS.map((c) => el('li', { className: c.year < year ? 'past' : c.year === year ? 'now' : '', textContent: c.year })));
}
const snapshot = (year, note = '') => (photo(year) ? el('figure', {}, el('img', { src: photo(year), alt: `The valley in ${year}` }), el('figcaption', { textContent: note || `The valley in ${year}` })) : '');
// The first and last pictures of the valley, side by side
export function thenAndNow() {
  return el('div', { className: 'thennow' }, snapshot(1851, '1851'), snapshot(1858, '1858'), el('p', { textContent: 'What has changed? What did it cost?' }));
}
// The story so far: every year you have reached, with what really happened.
const picture = (art) => { const d = el('div', { className: 'art' }); d.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg>`; return d; };
// Everything you have dug up, with gaps for what is still out there. `open` shows one again.
export function shelf(have, open) {
  return el('div', { className: 'shelf' }, ...FINDS.map((f) => {
    if (!have.includes(f.id)) return el('span', { textContent: '?', title: `Buried in ${f.year}` });
    const b = el('button', { title: f.name, ariaLabel: f.name });
    b.append(picture(f.art));
    b.addEventListener('click', () => open(f));
    return b;
  }));
}
// Things to try, with a hint for each one you have not done yet
export function badgeList(all, year) {
  const seen = showing(all, year), more = all.length - seen.length;
  return el('ul', { className: 'badges' }, ...seen.map((b) => el('li', { className: b.won ? 'won' : '' }, el('b', { textContent: b.name }), b.won ? '' : el('small', { textContent: b.hint }))), more ? el('li', {}, el('small', { textContent: `${more} more to discover in later years` })) : '');
}
export function starList(stars) {
  return el('ul', { className: 'stars' }, ...stars.map((s) => el('li', { className: s.won ? 'won' : '', textContent: s.text })));
}
export function recordList(all) {
  if (!all.length) return '';
  return el('section', { className: 'words records' }, el('h3', { textContent: 'Your records. Can a friend beat them?' }), el('dl', {}, ...all.flatMap(([name, best]) => [el('dt', { textContent: name }), el('dd', { textContent: best })])));
}
export function wordList() {
  return el('details', { className: 'words' }, el('summary', { textContent: 'Words to know' }), el('p', { textContent: MONEY.text }), el('dl', {}, ...Object.entries(WORDS).flatMap(([w, is]) => [el('dt', { textContent: w }), el('dd', { textContent: is })])));
}
// Copies the whole story, to paste into school work.
export function copyStory(s) {
  const b = el('button', { className: 'copy', textContent: 'Copy my story' });
  b.addEventListener('click', async () => {
    const text = told(s);
    try { await navigator.clipboard.writeText(text); } catch { // some schools block the clipboard, so use the old way
      const t = el('textarea', { value: text });
      b.after(t);
      t.select();
      if (!document.execCommand('copy')) { b.textContent = 'Press Ctrl + C to copy'; return; }
      t.remove();
      b.focus();
    }
    b.textContent = 'Copied! Paste it into your work';
  });
  return b;
}
export function storyList(chapter, diary = []) {
  return el('ol', { className: 'story' }, ...CHAPTERS.map((c, i) => (i <= chapter
    ? el('li', {}, el('b', { textContent: `${c.year}: ${c.real.headline}` }), snapshot(c.year), el('p', { textContent: c.real.text }), link(c.real.source), quote(c.real.voice), ...(diary.some((d) => d.year === c.year) ? [el('p', { className: 'mine' }, el('b', { textContent: 'You: ' }), diary.filter((d) => d.year === c.year).map((d) => deed(d.id)).join(' '))] : []))
    : el('li', { className: 'later' }, el('b', { textContent: `${c.year}: still to come` })))));
}
