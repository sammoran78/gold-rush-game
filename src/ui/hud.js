// The panels round the edge of the screen.
import { money, ounces } from '../core/money.js';
import { findsIn } from '../core/finds.js';

const SHOWN = 3; // goals on screen at once
const READ = 9; // seconds a changed list stays open
let listed = '', openFor = READ;
const $ = (id) => document.getElementById(id);
export const bump = (id) => $(id).animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });

export function drawHud(game, { danger, message, stayed }) {
  const { s } = game;
  $('onward').hidden = !stayed;
  $('goals').hidden = !!stayed;
  $('tally').textContent = `★ ${game.badges.filter((b) => b.won).length}`;
  $('year').textContent = game.year;
  $('gold').textContent = ounces(s.specks);
  $('cash').textContent = money(s.pence);
  $('energy').classList.toggle('low', game.hungry);
  $('energyNow').style.width = `${s.energy}%`;
  $('energyMost').style.width = `${100 - s.health}%`;
  $('energyText').textContent = s.starving === null ? 'Energy' : `Eat! ${Math.ceil(s.starving)}`;
  $('bucket').innerHTML = Array.from({ length: game.full }, (_, i) => `<i class="${i < s.load ? 'on' : ''}"></i>`).join('');
  $('bucket').classList.toggle('big', game.full > 5);
  $('paperBox').hidden = game.year !== 1854;
  $('paper').textContent = s.licence ? `${s.licence} hunt${s.licence > 1 ? 's' : ''}` : 'none';
  $('paperBox').classList.toggle('none', !s.licence);
  const now = game.goals.find((g) => !g.done && g.open)?.id; // small screens show only this one
  const { goals } = game, from = Math.max(0, Math.min(goals.length - SHOWN, goals.findIndex((g) => !g.done))); // a few at a time
  $('goals').replaceChildren(...goals.filter((g, i) => goals.length <= SHOWN + 1 || (i >= from && i < from + SHOWN)).map((g) => {
    const li = document.createElement('li');
    li.className = g.done ? 'done' : g.id === now ? 'now' : g.open ? '' : 'later';
    li.textContent = g.text;
    if (g.need > 1 && !g.done && g.on !== 'gold') li.append(` (${g.have}/${g.need})`);
    if (g.on === 'gold' && !g.done && g.have) li.append(` (${(g.have / 100).toFixed(2)})`);
    return li;
  }), Object.assign(document.createElement('li'), { className: 'extra', textContent: `Buried finds: ${findsIn(game.year).length - game.buried.length} of ${findsIn(game.year).length}` }));
  const list = goals.map((g) => `${g.id}${g.have}${g.done}`).join();
  if (list !== listed) { listed = list; openFor = READ; }
  $('hint').textContent = message ?? game.hint;
  $('hint').classList.toggle('danger', danger);
}

/** Shows every goal after a change or while you stand still, and only the next one while you are busy, so more of the valley is in view. */
export function foldGoals(dt, still) {
  openFor -= dt;
  $('goals').classList.toggle('folded', openFor < 0 && still < 2.5);
}

export function banner(big, small) {
  const b = $('banner');
  b.replaceChildren(Object.assign(document.createElement('b'), { textContent: big }), Object.assign(document.createElement('span'), { textContent: small }));
  b.hidden = false;
  clearTimeout(banner.timer);
  banner.timer = setTimeout(() => (b.hidden = true), 3600);
}
