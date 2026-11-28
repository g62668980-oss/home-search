// Our Home Search – shared header greeting and floating bottom bar.
(function(){
  var I = {
    home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>',
    map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>',
    search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    add:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="7" y="3" width="12" height="16" rx="2.5" transform="rotate(8 13 11)"/><rect x="4" y="5" width="12" height="16" rx="2.5"/></svg>',
    calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01"/></svg>'
  };
  window.HS_ICONS = I;
  // Greeting that follows the time of day.
  var h = new Date().getHours();
  var hi = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  document.querySelectorAll('[data-greet]').forEach(function(el){ el.textContent = hi; });

  // Bottom bar. data-nav on <body> says which page this is; items with data-tab drive the page's own tabs.
  var page = document.body.getAttribute('data-nav') || 'home', root = document.body.getAttribute('data-root') || '';
  var items = [{ k:'home', label:'Home', icon:I.home, href: root || './' }];
  if (page === 'rentals') items.push({ k:'cards', label:'Cards', icon:I.cards, tab:'cards' }, { k:'browse', label:'Map', icon:I.map, tab:'browse' }, { k:'search', label:'Search', icon:I.search, tab:'search' }, { k:'add', label:'Add', icon:I.add, tab:'add' });
  else items.push({ k:'rentals', label:'Rentals', icon:I.map, href: root + 'rentals/' });
  items.push({ k:'calc', label:'Calculator', icon:I.calc, href: root + 'calculator/' });
  var nav = document.createElement('nav'); nav.className = 'bnav' + (items.length > 5 ? ' many' : ''); nav.setAttribute('aria-label', 'Main');
  nav.innerHTML = items.map(function(it){
    var tag = it.tab ? 'button type="button" data-tab-go="' + it.tab + '"' : 'a href="' + it.href + '"';
    return '<' + tag + ' data-k="' + it.k + '" aria-label="' + it.label + '">' + it.icon + '<span class="lbl">' + it.label + '</span></' + (it.tab ? 'button' : 'a') + '>';
  }).join('');
  document.body.appendChild(nav);
  function mark(k){ nav.querySelectorAll('[data-k]').forEach(function(b){ var on = b.dataset.k === k; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
  if (page === 'rentals') {
    var cur = document.querySelector('.tabs button.on'); mark(cur ? cur.dataset.tab : 'browse');
    nav.addEventListener('click', function(e){
      var b = e.target.closest('[data-tab-go]'); if (!b) return;
      var t = document.querySelector('.tabs button[data-tab="' + b.dataset.tabGo + '"]'); if (t) t.click();
      mark(b.dataset.tabGo); window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  } else mark(page);
})();
// ☰ menu
(function(){
  var chip = document.getElementById('menuChip'), sheet = document.getElementById('menuSheet');
  if (!chip || !sheet) return;
  sheet.querySelectorAll('[data-ic]').forEach(function(el){ el.innerHTML = (window.HS_ICONS || {})[el.dataset.ic] || ''; });
  function set(open){ sheet.hidden = !open; chip.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  chip.addEventListener('click', function(e){ e.stopPropagation(); set(sheet.hidden); });
  document.addEventListener('click', function(e){ if (!sheet.hidden && !sheet.contains(e.target)) set(false); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') set(false); });
})();

/* Colors switch (💚 Will / 💜 Jenni) in the ☰ menu: works on every page, even where the header button is hidden */
(function(){
  function on(){ return document.documentElement.classList.contains('jenni'); }
  function sync(){ document.querySelectorAll('#whoSeg button').forEach(function(b){ b.classList.toggle('on', (b.dataset.who === 'jenni') === on()); }); }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#whoSeg button'); if (!b) return;
    e.stopPropagation();
    if ((b.dataset.who === 'jenni') !== on()) { var jb = document.getElementById('jenniBtn'); if (jb) jb.dispatchEvent(new MouseEvent('click', { bubbles: false })); }
    sync();
  }, true);
  if (window.MutationObserver) new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  sync();
})();
