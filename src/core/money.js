// Old money: 12 pence (d) to a shilling (s), 20 shillings to a pound. Everything is stored in pence.
export const SHILLING = 12, POUND = 240;
export function money(pence) {
  const pounds = Math.floor(pence / POUND), shillings = Math.floor((pence % POUND) / SHILLING), d = pence % SHILLING;
  return [pounds && `£${pounds}`, shillings && `${shillings}s`, (d || !pence) && `${d}d`].filter(Boolean).join(' ');
}
// The same in words: '4s 8d is 4 shillings and 8 pence'
export function spoken(pence) {
  const [l, s, d] = [Math.floor(pence / POUND), Math.floor((pence % POUND) / SHILLING), pence % SHILLING], some = (n, one, many) => n && `${n} ${n === 1 ? one : many}`;
  return `${money(pence)} is ${[some(l, 'pound', 'pounds'), some(s, 'shilling', 'shillings'), some(d, 'penny', 'pence')].filter(Boolean).join(' and ') || 'nothing'}`;
}
export const ounces = (specks) => `${(specks / 100).toFixed(2)} oz`; // a speck is a hundredth of an ounce
