// Shared by the cookbook (app.js) and the printed book (book.js).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const FRACTIONS = [[0, ''], [1/8, '⅛'], [1/4, '¼'], [1/3, '⅓'], [3/8, '⅜'], [1/2, '½'], [5/8, '⅝'], [2/3, '⅔'], [3/4, '¾'], [7/8, '⅞'], [1, '']];

/* ---- amounts ---- */
function amount(n) {
  if (n < 1/16) return 'a pinch of';
  let whole = Math.floor(n), rest = n - whole;
  const best = FRACTIONS.reduce((a, b) => Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a);
  if (best[0] === 1) whole++;
  if (!whole && !best[1]) return '⅛';
  return (whole || '') + best[1];
}
// An ingredient is [amount, unit, name]. The amount can be a [low, high] range, or null for "as needed".
// A name with a plural is written "egg|eggs". { heading } starts a new group.
function measure(n, unit, name, scale) {
  if (n == null) return name;
  const range = Array.isArray(n) ? n : [n];
  let [low, high] = range.map(x => x * scale);
  // At batch 1 show the amounts as written. Scaled spoonfuls read better in a bigger unit.
  if (scale !== 1 && !high) {
    if (unit === 'tsp' && low >= 3 && low % 1.5 === 0) { low /= 3; unit = 'tbsp'; }
    if (unit === 'tbsp' && low >= 4 && low % 4 === 0) { low /= 16; unit = 'cup'; }
    if (unit === 'cup' && low < 1 && !FRACTIONS.some(f => Math.abs(f[0] - low) < .02)) { low *= 16; unit = 'tbsp'; }
  }
  const most = high || low, [one, many] = name.split('|');
  return [amount(low) + (high ? ` to ${amount(high)}` : ''), unit === 'cup' && most > 1.01 ? 'cups' : unit, most > 1.01 && many || one].filter(Boolean).join(' ');
}
