// App Dashboard – shared header greeting and floating bottom bar.
(function(){
  var I = {
    home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>',
    map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>',
    search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    add:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="7" y="3" width="12" height="16" rx="2.5" transform="rotate(8 13 11)"/><rect x="4" y="5" width="12" height="16" rx="2.5"/></svg>',
    chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 20V11M10 20V5M15 20v-7M20 20V9"/></svg>',
    list:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
    pie:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/></svg>',
    cash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v.01M17.5 14.5v.01"/></svg>',
    cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    bank:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 10h18L12 4zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',
    wallet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 12.5h2M3 9.5h18"/></svg>',
    plate:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/></svg>',
    apple:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7c-1.5-1.2-3.5-1.4-5-.4C4.6 8.2 4.4 12 6 15.5 7.3 18.3 9 20 10.5 20c.7 0 1-.4 1.5-.4s.8.4 1.5.4c1.5 0 3.2-1.7 4.5-4.5 1.6-3.5 1.4-7.3-1-8.9-1.5-1-3.5-.8-5 .4z"/><path d="M12 7c0-2 1-3.5 3-4"/></svg>',
    book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10M9 8h5"/></svg>',
    trend:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 16 5-5 4 3 7-7"/><path d="M15 7h5v5"/></svg>',
    target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    dumbbell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
    calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01"/></svg>'
  };
  window.HS_ICONS = I;
  // Greeting that follows the time of day.
  var h = new Date().getHours();
  var hi = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  document.querySelectorAll('[data-greet]').forEach(function(el){ el.textContent = hi; });

  // Bottom bar. data-nav on <body> says which page this is; items with data-tab drive the page's own tabs.
  var page = document.body.getAttribute('data-nav') || 'home', root = document.body.getAttribute('data-root') || '';
  // The bottom bar only switches between screens of the app you're in. Other apps and Home are in the ☰ menu.
  var items = [];
  if (page === 'rentals') items.push({ k:'cards', label:'Cards', icon:I.cards, tab:'cards' }, { k:'browse', label:'Map', icon:I.map, tab:'browse' }, { k:'search', label:'Search', icon:I.search, tab:'search' }, { k:'add', label:'Add', icon:I.add, tab:'add' });
  if (page === 'spending') items.push({ k:'overview', label:'Overview', icon:I.chart, tab:'overview' }, { k:'activity', label:'Activity', icon:I.list, tab:'activity' }, { k:'budgets', label:'Budgets', icon:I.pie, tab:'budgets' }, { k:'bills', label:'Spending', icon:I.cash, tab:'bills' }, { k:'accounts', label:'Accounts', icon:I.bank, tab:'accounts' });
  if (page === 'fitness') items.push({ k:'today', label:'Today', icon:I.plate, tab:'today' }, { k:'foods', label:'Foods', icon:I.apple, tab:'foods' }, { k:'recipes', label:'Recipes', icon:I.book, tab:'recipes' }, { k:'progress', label:'Progress', icon:I.trend, tab:'progress' }, { k:'calendar', label:'Calendar', icon:I.cal, tab:'calendar' }, { k:'goals', label:'Goals', icon:I.target, tab:'goals' });
  if (items.length < 2) return;   // one-screen pages (home, calculator) don't need a bar
  var nav = document.createElement('nav'); nav.className = 'bnav' + (items.length >= 5 ? ' many' : '') + (items.length >= 6 ? ' six' : ''); nav.setAttribute('aria-label', 'Main');
  nav.innerHTML = items.map(function(it){
    var tag = it.tab ? 'button type="button" data-tab-go="' + it.tab + '"' : 'a href="' + it.href + '"';
    return '<' + tag + ' data-k="' + it.k + '" aria-label="' + it.label + '">' + it.icon + '<span class="lbl">' + it.label + '</span></' + (it.tab ? 'button' : 'a') + '>';
  }).join('');
  document.body.appendChild(nav);
  function mark(k){ nav.querySelectorAll('[data-k]').forEach(function(b){ var on = b.dataset.k === k; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
  if (page === 'rentals' || page === 'spending' || page === 'fitness') {
    var cur = document.querySelector('.tabs button.on'); mark(cur ? cur.dataset.tab : items[0].k);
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

/* Heart burst on the color button, the same as the rent calculator's. Pages that already have their own
   (calculator, rental search) keep theirs; the others get this one. */
(function(){
  if (typeof window.heartBurst === 'function') return;
  var btn = document.getElementById('jenniBtn');
  if (!btn) return;
  function burst(b, emoji){
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (var i = 0; i < 16; i++) {
      var h = document.createElement('span'), ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 90;
      h.className = 'heart';
      h.textContent = Math.random() < 0.8 ? emoji : '✨';
      h.style.left = cx + 'px'; h.style.top = cy + 'px';
      h.style.fontSize = (14 + Math.random() * 12) + 'px';
      h.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(0) + 'px');
      h.style.setProperty('--dy', (Math.sin(ang) * dist - 30).toFixed(0) + 'px');
      h.style.setProperty('--sc', (0.8 + Math.random() * 0.7).toFixed(2));
      h.style.setProperty('--rot', ((Math.random() - 0.5) * 70).toFixed(0) + 'deg');
      h.style.setProperty('--dur', (0.9 + Math.random() * 0.6).toFixed(2) + 's');
      document.body.appendChild(h);
      setTimeout(function(x){ return function(){ x.remove(); }; }(h), 1700);
    }
  }
  window.heartBurst = burst;
  // The page's own click handler switches the colors first; burst with the new color right after.
  btn.addEventListener('click', function(){
    setTimeout(function(){ burst(btn, document.documentElement.classList.contains('jenni') ? '💜' : '💚'); }, 0);
  });
})();
