// The printed cookbook: US letter pages laid out from the same recipes.json as the site.
// tools/makepdf.js saves this page as cookiefest-family-recipes.pdf, so rebuild that when a recipe changes.
{
const main = document.getElementById('book'), button = document.getElementById('print');
const rule = '<img class="rule" src="art/divider.webp" alt="">';
const FIRST = 3; // the cover is page 1 and the contents page 2
const page = (cls, body, n) => `<section class="sheet ${cls}"><div class="in">${body}</div>${n ? `<footer>${n}</footer>` : ''}</section>`;

function cover(book) {
  const [first, ...rest] = book.title.split(' ');
  return page('cover', `<div class="card"><img class="garland" src="art/garland.webp" alt="">
    <h1>${esc(first)} <span>${esc(rest.join(' '))}</span></h1><p class="tag">${esc(book.tagline)}</p>
    <div class="pile">${book.cover.map(src => `<img src="${esc(src)}" alt="">`).join('')}</div>
    ${rule}<p class="by">${esc(book.by)}</p><p class="year">${esc(book.year)}</p></div>`);
}
function contents(recipes) {
  const types = [...new Set(recipes.map(r => r.type))];
  return page('contents', `<h2>Contents</h2>${rule}${types.map(t => `<h3>${esc(t)}</h3><ul>${recipes.map((r, i) => r.type === t ? `<li><b>${esc(r.title)}</b><i></i><span>${FIRST + i}</span></li>` : '').join('')}</ul>`).join('')}
    <p class="owner">From the kitchen of <i></i></p>`, 2);
}
function recipe(r, i) {
  const top = `<p class="kind">${esc(r.type)}</p><h2${r.title.length > 26 ? ' class="wide"' : ''}>${esc(r.title)}</h2>`, photo = `<img class="photo" src="${esc(r.photo)}" alt="">`;
  if (r.soon) return page('recipe', `${top}${photo}<p class="intro">This recipe is still on its way to the book. Look for it at the address on the back cover, or write it in here.</p><div class="lines"></div>`, FIRST + i);
  return page('recipe', `${top}<div class="top">${photo}<div><p class="intro">${esc(r.snippet)}</p>
    <p class="facts">${r.facts.map(([k, v]) => `<span><i>${esc(k)}:</i> ${esc(v)}</span>`).join('')}</p></div></div>
    <div class="cols"><div><h3>Ingredients</h3><ul>${r.ingredients.map(x => x.heading ? `<li class="head">${esc(x.heading)}</li>` : `<li>${esc(measure(...x, 1))}</li>`).join('')}</ul></div>
      <div><h3>Directions</h3><ol>${r.steps.map(s => s.heading ? `<li class="head">${esc(s.heading)}</li>` : `<li>${esc(s)}</li>`).join('')}</ol></div></div>
    ${r.tip ? `<p class="tip"><b>Tip:</b> ${esc(r.tip)}</p>` : ''}
    <p class="warn"><b>Contains:</b> ${r.allergens.length ? esc(r.allergens.join(', ').toLowerCase()) : 'none of the common allergens we track'}. Check the labels on your own ingredients too.</p>
    <div class="lines"><p>Notes</p></div>`, FIRST + i);
}
const notes = n => page('recipe notes', `<h2>Notes</h2>${rule}<div class="lines"></div>`, n);
const back = book => page('cover back', `<div class="card"><h2>More to come</h2>${rule}<p class="tag">New recipes are added over the years. Scan to see the latest ones.</p>
    <img class="qr" src="art/qr.svg" alt=""><p class="web">cookiefest-family-recipes.github.io</p><p class="by">${esc(book.by)}</p></div>`);

// Every recipe gets exactly one page. A long one takes a smaller photo, then puts it beside the words, then shrinks the words.
function fit(sheet) {
  const box = sheet.querySelector('.in'), fits = () => box.scrollHeight <= box.clientHeight;
  const shrink = () => {
    for (let w = 5.3; w > 4; w -= .2) { sheet.style.setProperty('--photo', `${w.toFixed(1)}in`); if (fits()) return; }
    sheet.classList.add('side'); sheet.style.setProperty('--photo', '3in');
    for (let s = 12.5; s >= 9.5; s -= .25) { sheet.style.setProperty('--size', `${s}pt`); if (fits()) return; }
  };
  shrink();
  const lines = sheet.querySelector('.lines');
  if (lines && lines.clientHeight < 90) lines.remove(); // too little room to write in
}

fetch('recipes.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(async ({ book, recipes }) => {
  const last = FIRST + recipes.length;
  // An even number of pages, so the back cover lands on the back when printed on both sides.
  const extra = last % 2 ? [last] : [last, last + 1];
  main.innerHTML = cover(book) + contents(recipes) + recipes.map(recipe).join('') + extra.map(notes).join('') + back(book);
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  document.querySelectorAll('.recipe').forEach(fit);
  button.disabled = false; button.onclick = () => print();
  document.documentElement.dataset.ready = 'yes';
  if (!navigator.webdriver) print();
}).catch(() => { main.innerHTML = '<p>The book did not load. Check your connection and refresh the page.</p>'; });
}
