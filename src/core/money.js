// Old money: 12 pence (d) to a shilling (s), 20 shillings to a pound. Everything is stored in pence.
export const SHILLING = 12, POUND = 240;
export function money(pence) {
  const pounds = Math.floor(pence / POUND), shillings = Math.floor((pence % POUND) / SHILLING), d = pence % SHILLING;
  return [pounds && `£${pounds}`, shillings && `${shillings}s`, (d || !pence) && `${d}d`].filter(Boolean).join(' ');
}
export const ounces = (specks) => `${(specks / 100).toFixed(2)} oz`; // a speck is a hundredth of an ounce
