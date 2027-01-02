// The panels round the edge of the screen.
import { after } from './timers.js';
import { money, ounces } from '../core/money.js';
import { findsIn } from '../core/finds.js';

const SHOWN = 3; // goals on screen at once
const $ = (id) => document.getElementById(id);
export const bump = (id) => $(id).animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });

export function drawHud(game, { danger, hint, stayed }) {
  const { s } = game;
  $('onward').hidden = !stayed;
  $('onwardText').textContent = game.year === 1858 ? 'Finish the story' : 'Next year';
  $('goals').hidden = !!stayed;
  // Panels arrive when you first need them
  $('cash').parentElement.hidden = !s.pence && !game.reached('first-sale');
  $('energy').hidden = !game.reached('meal') && !game.hungry && s.energy > 60;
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
  $('paperBox').hidden = !s.licence && !game.needsLicence;
  $('paper').textContent = !s.licence ? 'none' : game.year < 1854 ? 'paid' : `${s.licence} hunt${s.licence > 1 ? 's' : ''}`;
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
  }), ...(game.reached('first-find') ? [Object.assign(document.createElement('li'), { className: 'extra', textContent: `Buried finds: ${findsIn(game.year).length - game.buried.length} of ${findsIn(game.year).length}` })] : []));
  $('hint').textContent = hint;
  $('hint').classList.toggle('danger', danger);
}

export function banner(big, small) {
  const b = $('banner');
  b.replaceChildren(Object.assign(document.createElement('b'), { textContent: big }), Object.assign(document.createElement('span'), { textContent: small }));
  b.hidden = false;
  banner.cancel?.();
  banner.cancel = after(() => (b.hidden = true), 3600);
}
