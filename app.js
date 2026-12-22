// The whole cookbook is drawn from recipes.json. Recipe ids are used in links, so never rename one.
{
const app = document.getElementById('app'), nav = document.getElementById('turn');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const FRACTIONS = [[0, ''], [1/8, '⅛'], [1/4, '¼'], [1/3, '⅓'], [3/8, '⅜'], [1/2, '½'], [5/8, '⅝'], [2/3, '⅔'], [3/4, '¾'], [7/8, '⅞'], [1, '']];
let book, recipes, pages, at = -1, lock = null, stopTurn = null;
const filters = { q: '', year: '', without: new Set() };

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

/* ---- pages ---- */
const pageNo = r => 4 + 2 * recipes.indexOf(r);
const thumb = r => r.photo ? `<img src="${esc(r.photo.replace('.webp', '-small.webp'))}" alt="">` : '<img class="drawn" src="art/heart.svg" alt="">';
const rule = '<img class="rule" src="art/divider.webp" alt="">';
const spread = (left, right, n) => `<div class="pg left"><div class="in">${left}</div>${n ? `<span class="no">${n}</span>` : ''}</div><div class="pg right"><div class="in">${right}</div>${n ? `<span class="no">${n + 1}</span>` : ''}</div>`;

function cover() {
  const [first, ...rest] = book.title.split(' ');
  return `<header class="cover"><img class="garland" src="art/garland.webp" alt="" width="1440" height="348">
    <div class="words"><h1>${esc(first)} <span>${esc(rest.join(' '))}</span></h1>${rule}<p>${esc(book.tagline)}</p>
      <a class="btn" href="#contents">Open the cookbook</a><p class="by">${esc(book.by)}</p></div>
    <div class="pile"><figure><img src="${esc(book.cover.photo)}" alt="A box packed with homemade Christmas cookies and candies" width="900" height="900">${credit(book.cover)}</figure></div></header>`;
}
function matches(r) {
  const text = [r.title, r.line, r.snippet, ...(r.ingredients || []).map(i => i[2] || '')].join(' ').toLowerCase();
  return filters.q.toLowerCase().split(/\s+/).every(w => text.includes(w))
    && (!filters.year || r.years.includes(+filters.year))
    && !(filters.without.size && (r.soon || r.allergens.some(a => filters.without.has(a))));
}
function lists() {
  const types = [...new Set(recipes.map(r => r.type))];
  return types.map(type => {
    const shown = recipes.filter(r => r.type === type && matches(r));
    return `<h3>${esc(type)}</h3>` + (shown.length ? `<ul class="toc">${shown.map(r => `<li><a href="#${esc(r.id)}">${thumb(r)}<span><b><i>${esc(r.title)}</i><em>${pageNo(r)}</em></b><small>${esc(r.line)}</small></span></a></li>`).join('')}</ul>` : '<p class="none">Nothing here matches.</p>');
  });
}
function contents() {
  const years = [...new Set(recipes.flatMap(r => r.years))].sort((a, b) => b - a);
  const allergens = [...new Set(recipes.flatMap(r => r.allergens || []))].sort();
  return spread(`<div class="mid"><h2>Contents</h2><p class="lead">Our sweet selection includes:</p></div>
      <div class="list" data-list="0"></div>`,
    `<div class="list" data-list="1"></div>
      <div class="tools">
      <label><span class="lab">Find a recipe or ingredient</span><input type="search" id="q" value="${esc(filters.q)}"></label>
      ${years.length > 1 ? `<fieldset><legend>Year</legend><div class="chips">${['', ...years].map(y => `<label><input type="radio" name="year" value="${y}" ${String(filters.year) === String(y) ? 'checked' : ''}><span>${y || 'All'}</span></label>`).join('')}</div></fieldset>` : ''}
      <fieldset><legend>Leave out recipes with</legend><div class="chips">${allergens.map(a => `<label><input type="checkbox" name="without" value="${esc(a)}" ${filters.without.has(a) ? 'checked' : ''}><span>${esc(a)}</span></label>`).join('')}</div></fieldset>
      </div><p class="more"><a href="#suggest">Suggest a recipe for a future box</a></p>`, 2);
}
const credit = ({ credit: c, similar }) => c ? `<figcaption>${similar ? 'A similar treat. ' : ''}<a href="${esc(c.url)}">Photo by ${esc(c.by)}</a>, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, cropped and toned</figcaption>` : '';
function picture(r) {
  if (r.photo) return `<figure><img src="${esc(r.photo)}" alt="${esc(r.title)}" width="960" height="720">${credit(r)}</figure>`;
  return `<figure class="drawn"><img src="art/heart.svg" alt=""></figure>`;
}
function recipe(r) {
  if (r.soon) return spread(`${picture(r)}<h1>${esc(r.title)}</h1>`, `<div class="mid soon"><h2>Recipe coming soon</h2>${rule}<p>This one is in the box, but the recipe is still on its way to the book. Check back in a few days with the same code.</p></div>`, pageNo(r));
  return spread(`${picture(r)}<h1>${esc(r.title)}</h1><p class="intro">${esc(r.snippet)}</p>
      <dl class="facts">${r.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>In the box</dt><dd>${esc(r.years.join(', '))}</dd></div></dl>
      <p class="warn"><b>Contains:</b> ${r.allergens.length ? esc(r.allergens.join(', ').toLowerCase()) : 'none of the common allergens we track'}. Check the labels on your own ingredients too.</p>`,
    `<section><h2>Ingredients</h2>
      <div class="scale" role="group" aria-label="Batch size" ${r.ingredients.some(x => x[0] != null) ? '' : 'hidden'}>${[[.5, '½'], [1, '1'], [2, '2'], [4, '4']].map(([n, t]) => `<button data-n="${n}" aria-pressed="${n === 1}" aria-label="${t} batch">${t}×</button>`).join('')}</div>
      <ul class="ing">${r.ingredients.map((x, i) => x.heading ? `<li class="head">${esc(x.heading)}</li>` : `<li><label><input type="checkbox"><span data-i="${i}">${esc(measure(...x, 1))}</span></label></li>`).join('')}</ul>
      <p class="note" hidden>Ingredients are scaled, but the steps describe one batch.</p></section>
    <section><h2>Steps</h2><ol class="steps">${r.steps.map(s => s.heading ? `<li class="head">${esc(s.heading)}</li>` : `<li><span>${esc(s)}</span></li>`).join('')}</ol>
      ${r.tip ? `<p class="tip"><b>Tip:</b> ${esc(r.tip)}</p>` : ''}
      <div class="acts"><button class="btn" id="print">Print this recipe</button>${'wakeLock' in navigator ? '<button class="btn alt" id="awake" aria-pressed="false">Keep screen on</button>' : ''}</div></section>`, pageNo(r));
}
function suggestPage() {
  return spread(`<div class="mid"><h2>Have a cookie we should try?</h2>${rule}<p class="intro">Send us a recipe, a link, or just a name like “mint fudge.” It might be in a future box.</p><p class="intro">Suggestions go privately to the baker and never show up here.</p></div>`,
    `<form id="form">
      <label><span class="lab">Your suggestion</span><textarea name="message" id="s-message" rows="8" required maxlength="8000" placeholder="A cookie name, a link or the whole recipe"></textarea></label>
      <label><span class="lab">Your name (optional)</span><input name="name" id="s-name" autocomplete="name" maxlength="80"></label>
      <input class="hp" type="checkbox" name="botcheck" tabindex="-1" aria-hidden="true">
      <button class="btn" ${book.suggestKey ? '' : 'disabled'}>Send suggestion</button>
      <p class="out" role="status">${book.suggestKey ? '' : 'The suggestion box opens soon.'}</p>
    </form>`, 4 + 2 * recipes.length);
}

/* ---- wiring for the page on show ---- */
function wire(el, page) {
  const $ = s => el.querySelector(s);
  if (page.id === 'contents') {
    const fill = () => lists().forEach((h, i) => { $(`[data-list="${Math.min(i, 1)}"]`).innerHTML = i < 2 ? h : $(`[data-list="1"]`).innerHTML + h; });
    fill();
    $('.tools').addEventListener('input', e => {
      const t = e.target;
      if (t.id === 'q') filters.q = t.value.trim();
      else if (t.name === 'year') filters.year = t.value;
      else t.checked ? filters.without.add(t.value) : filters.without.delete(t.value);
      fill();
    });
  }
  if (page.id === 'suggest') $('#form').addEventListener('submit', suggest);
  const r = page.recipe;
  if (!r || r.soon) return;
  $('.scale').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const scale = +b.dataset.n;
    el.querySelectorAll('[data-i]').forEach(x => { x.textContent = measure(...r.ingredients[x.dataset.i], scale); });
    el.querySelectorAll('.scale button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('.note').hidden = scale === 1;
  });
  $('#print').onclick = () => print();
  const awake = $('#awake');
  if (awake) awake.onclick = async () => {
    try {
      if (lock) { await lock.release(); lock = null; } else {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; awake.setAttribute('aria-pressed', false); awake.textContent = 'Keep screen on'; });
      }
      awake.setAttribute('aria-pressed', !!lock); awake.textContent = lock ? 'Screen stays on' : 'Keep screen on';
    } catch { awake.textContent = "This phone won't allow it"; }
  };
}
async function suggest(e) {
  e.preventDefault();
  if (!book.suggestKey) return;
  const form = e.target, out = form.querySelector('.out'), button = form.querySelector('button');
  const data = Object.fromEntries(new FormData(form));
  button.disabled = true; out.textContent = 'Sending…';
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...data, access_key: book.suggestKey, subject: `Cookie suggestion: ${data.message.split('\n')[0].slice(0, 60)}`, from_name: book.title })
    });
    if (!res.ok || !(await res.json()).success) throw 0;
    form.reset(); out.textContent = 'Thank you! Your suggestion is on its way.';
  } catch { out.textContent = "That didn't send. Your words are still here, so please try again."; }
  button.disabled = false;
}

/* ---- fitting a spread to the screen ---- */
// On a computer, shrink the words a little when that lets the whole spread show without scrolling.
function fit() {
  const el = app.querySelector(':scope > .sheet'); if (!el) return;
  unfit(el);
  if (innerWidth < 900) return;
  const room = innerHeight - nav.offsetHeight;
  const shrink = least => {
    for (let z = 1; z >= least; z -= .04) {
      el.style.setProperty('--z', z.toFixed(2));
      if (el.offsetHeight <= room) return true;
    }
  };
  if (shrink(.8)) return;
  // A long recipe gets a smaller photo, with its ingredients moved under it.
  const list = el.querySelector('.right .ing')?.closest('section');
  if (list) { el.classList.add('long'); el.querySelector('.left .in').append(list); }
  if (!shrink(.72)) el.style.setProperty('--z', '.84');
}
function unfit(el) {
  el.style.removeProperty('--z');
  if (!el.classList.contains('long')) return;
  el.classList.remove('long');
  el.querySelector('.right .in').prepend(el.querySelector('.left .ing').closest('section'));
}
addEventListener('beforeprint', () => { const el = app.querySelector(':scope > .sheet'); if (el) unfit(el); });
addEventListener('afterprint', fit);

/* ---- jumping to a page number ---- */
const lastPage = () => 5 + 2 * recipes.length;
const pageAt = n => pages[n <= 1 ? 0 : n <= 3 ? 1 : Math.min(pages.length - 1, Math.floor(n / 2))];
nav.addEventListener('submit', e => {
  e.preventDefault();
  const n = parseInt(e.target.page.value, 10);
  e.target.page.blur(); e.target.reset();
  if (n >= 0) location.hash = pageAt(n).id;
});

/* ---- turning the page ---- */
function copy(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  c.querySelectorAll('input').forEach(x => x.removeAttribute('name'));
  c.inert = true; return c;
}
// The live page is already in place underneath; paper copies turn on top of it and are then removed.
function turnPage(old, now, forward, scrolled) {
  const layer = document.createElement('div'), wide = innerWidth >= 900 && old.classList.contains('spread') && now.classList.contains('spread');
  layer.className = 'flip'; layer.setAttribute('aria-hidden', 'true');
  const face = (el, cls, up) => { const f = document.createElement('div'), c = copy(el); f.className = 'face ' + cls; c.style.top = `${-up}px`; f.append(c); return f; };
  const leaf = document.createElement('div'); leaf.className = 'leaf';
  let from, to;
  if (wide) {
    leaf.classList.add(forward ? 'r' : 'l');
    layer.append(face(old, forward ? 'half l' : 'half r', scrolled), leaf);
    leaf.append(face(old, forward ? 'front r' : 'front l', scrolled), face(now, forward ? 'back l' : 'back r', 0));
    from = 'rotateY(0deg)'; to = `rotateY(${forward ? -180 : 180}deg)`;
  } else {
    leaf.classList.add('whole');
    if (forward) { leaf.append(face(old, 'front', scrolled)); from = 'rotateY(0deg)'; to = 'rotateY(-105deg)'; }
    else { layer.append(face(old, 'under', scrolled)); leaf.append(face(now, 'front', 0)); from = 'rotateY(-105deg)'; to = 'rotateY(0deg)'; }
    layer.append(leaf);
  }
  app.append(layer);
  const move = leaf.animate([{ transform: from }, { transform: to }], { duration: wide ? 850 : 600, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
  stopTurn = () => { stopTurn = null; move.cancel(); layer.remove(); };
  move.onfinish = () => stopTurn?.();
}
function show() {
  let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch {}
  const to = Math.max(0, pages.findIndex(p => p.id === id));
  if (to === at) return;
  stopTurn?.();
  if (lock) { lock.release(); lock = null; }
  const page = pages[to], old = app.firstElementChild, forward = to > at, first = at < 0;
  const scrolled = old ? Math.max(0, scrollY - app.offsetTop) : 0;
  const el = document.createElement('article');
  el.className = 'sheet ' + (page.id === 'cover' ? 'front-cover' : 'spread');
  el.innerHTML = page.draw(); wire(el, page);
  old ? old.replaceWith(el) : app.append(el);
  at = to; scrollTo(0, 0);
  document.title = page.id === 'cover' ? book.title : `${page.title} · ${book.title}`;
  nav.innerHTML = `<a ${to ? `href="#${esc(pages[to - 1].id)}"` : 'aria-disabled="true"'} rel="prev">Back</a><a href="#contents">Contents</a><a ${to < pages.length - 1 ? `href="#${esc(pages[to + 1].id)}"` : 'aria-disabled="true"'} rel="next">Turn page</a>
    <form><label for="page"><i>Go to </i>page</label><input id="page" name="page" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" required placeholder="${to < 1 ? 1 : to < 2 ? 2 : 2 * to}"><span>of ${lastPage()}</span><button>Go</button></form>`;
  fit();
  if (!first && el.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) turnPage(old, el, forward, scrolled);
}
const step = n => { const p = pages[at + n]; if (p) location.hash = p.id; };
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input,textarea')) return;
  if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1);
});
let start = null;
app.addEventListener('touchstart', e => { start = e.touches.length === 1 && !e.target.closest('input,textarea') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
app.addEventListener('touchend', e => {
  if (!start) return;
  const dx = e.changedTouches[0].clientX - start[0], dy = e.changedTouches[0].clientY - start[1]; start = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && !(visualViewport?.scale > 1.05)) step(dx < 0 ? 1 : -1);
}, { passive: true });

fetch('recipes.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  ({ book, recipes } = d);
  pages = [{ id: 'cover', draw: cover }, { id: 'contents', title: 'Contents', draw: contents },
    ...recipes.map(r => ({ id: r.id, title: r.title, recipe: r, draw: () => recipe(r) })),
    { id: 'suggest', title: 'Suggest a recipe', draw: suggestPage }];
  addEventListener('hashchange', show); addEventListener('resize', fit); show(); document.fonts?.ready.then(fit);
}).catch(() => { app.innerHTML = '<p class="msg">The recipes did not load. Check your connection and refresh the page.</p>'; });
}
