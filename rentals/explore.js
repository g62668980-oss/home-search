/* Rental search: full-screen map, price pins, results sheet, picked-place card, filter screen.
   Loaded before the main script; it uses the main script's helpers (rows, filtered, status, money…) when called. */
var XP = (function(){
  var X = { sel: null, area: null, shown: 30, sheet: 'half', quietUntil: 0, list: [] };
  function quiet(){ X.quietUntil = Date.now() + 1600; }
  var $ = function(id){ return document.getElementById(id); };
  function mobile(){ return document.body.classList.contains('mobile'); }
  function store(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var SV = function(d){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    bed: SV('<path d="M3 18v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 14h18M7 8V6M17 8V6M3 18v2M21 18v2"/>'),
    bath: SV('<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 3.5-1.3M7 19l-1 2M17 19l1 2"/>'),
    area: SV('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h6v10"/>'),
    car: SV('<path d="M5 16V11l2-5h10l2 5v5M3 16h18M7 19v-3M17 19v-3"/>'),
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.8c0 5.8-7.5 10.4-7.5 10.4z"/></svg>',
    x: SV('<path d="M6 6l12 12M18 6 6 18"/>'),
    ext: SV('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    pin: SV('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    map: SV('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>'),
    cmp: SV('<path d="M7 4 3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8"/>'),
    chev: SV('<path d="m6 9 6 6 6-6"/>'),
    calc: SV('<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01"/>'),
    minus: SV('<path d="M6 12h12"/>'), plus: SV('<path d="M12 6v12M6 12h12"/>')
  };
  X.IC = IC;

  /* ---------- small helpers ---------- */
  function me(){ return document.documentElement.classList.contains('jenni') ? 'jenni' : 'will'; }
  function other(){ return me() === 'jenni' ? 'will' : 'jenni'; }
  function k(n){ n = Number(n) || 0; return n >= 1000 ? '$' + (n / 1000).toFixed(n % 1000 ? (n % 100 ? 2 : 1) : 0).replace(/0+$/, '').replace(/\.$/, '') + 'k' : '$' + n; }
  function priceShort(n){ return n ? '$' + Number(n).toLocaleString() : '—'; }
  function rushMin(r){ var d = driveOf(r); return d ? Math.round(d.am != null ? d.am : d.min) : null; }
  function rowById(id){ id = Number(id); return rows.find(function(x){ return x.row === id; }); }

  /* ---------- photos: the listing's own photo when the site shares one, otherwise an aerial view ---------- */
  var PV = (function(){ try { return JSON.parse(store('pvimg_v1') || '{}'); } catch (e) { return {}; } })();
  var pvSaveT = null;
  function savePV(){ clearTimeout(pvSaveT); pvSaveT = setTimeout(function(){ store('pvimg_v1', JSON.stringify(PV)); }, 800); }
  function aerial(r, w, h){
    if (r.lat == null || r.lat === '' || r.lng == null) return '';
    var dx = 0.00055, dy = dx * (h / w) * Math.cos(r.lat * Math.PI / 180);
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bboxSR=4326&imageSR=4326&size=' + w + ',' + h + '&format=jpg&f=image&bbox=' +
      (r.lng - dx) + ',' + (r.lat - dy) + ',' + (r.lng + dx) + ',' + (r.lat + dy);
  }
  function realPhoto(r){ return r.photo || (r.linkUrl && PV[r.linkUrl]) || ''; }   // r.photo comes from the listing alert email
  function photo(r, w, h){ return realPhoto(r) || aerial(r, w, h); }
  function photoHtml(r, w, h, tag){
    var src = photo(r, w, h), isAerial = !realPhoto(r);
    return '<div class="ph' + (isAerial ? ' aerial' : '') + '" data-ph="' + r.row + '">' +
      (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" data-w="' + w + '" data-h="' + h + '" onerror="XP.phErr(this)">' : '<span class="noPh">' + IC.pin + '</span>') +
      (isAerial && src ? '<i class="phMk"></i>' : '') + (tag || '') + '</div>';
  }
  X.phErr = function(img){
    var r = rowById(img.closest('[data-ph]').dataset.ph); if (!r) return;
    var a = aerial(r, +img.dataset.w, +img.dataset.h);
    if (a && img.src !== a) { img.src = a; img.parentNode.classList.add('aerial'); if (r.linkUrl) { PV[r.linkUrl] = ''; savePV(); } }
    else img.remove();
  };
  // Ask the Apps Script for listing photos, a couple at a time, only for cards on screen.
  var pvQ = [], pvBusy = 0, pvAsked = {}, io = null;
  function pvPump(){
    while (pvBusy < 2 && pvQ.length) (function(r){
      pvBusy++;
      call('getPreview', [r.linkUrl], function(json){
        pvBusy--; var p = {}; try { p = JSON.parse(json); } catch (e) {}
        PV[r.linkUrl] = (p.image && /^https?:/.test(p.image)) ? p.image : ''; savePV();
        if (PV[r.linkUrl]) document.querySelectorAll('[data-ph="' + r.row + '"] img').forEach(function(img){ img.src = PV[r.linkUrl]; img.parentNode.classList.remove('aerial'); var mk = img.parentNode.querySelector('.phMk'); if (mk) mk.remove(); });
        pvPump();
      }, function(){ pvBusy--; pvPump(); });
    })(pvQ.shift());
  }
  function watchPhotos(){
    if (!window.IntersectionObserver || typeof hasFn !== 'function' || !hasFn('getPreview')) return;
    if (!io) io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var r = rowById(e.target.dataset.ph); if (!r || !r.linkUrl || r.linkUrl in PV || pvAsked[r.linkUrl]) return;
        pvAsked[r.linkUrl] = 1; pvQ.push(r); pvPump();
      });
    }, { root: null, rootMargin: '200px' });
    document.querySelectorAll('#list [data-ph], #pick [data-ph], #deck [data-ph]').forEach(function(el){ io.observe(el); });
  }

  /* ---------- price pins + clusters ---------- */
  function pinHtml(r){
    var s = status(r), lk = s === 'both' ? '<i class="w"></i><i class="j"></i>' : s === 'will' ? '<i class="w"></i>' : s === 'jenni' ? '<i class="j"></i>' : '';
    return '<div class="pp ' + s + (r.gone ? ' gone' : '') + (freshness(r) === 'New' ? ' fresh' : '') + (r.status ? ' trk' : '') + (X.sel === r.row ? ' sel' : '') + '" data-row="' + r.row + '">' +
      (lk ? '<span class="lk">' + lk + '</span>' : '') + '<span>' + priceShort(r.rent) + '</span>' + '</div>';
  }
  X.makeLayer = function(){
    if (L.markerClusterGroup) return L.markerClusterGroup({
      maxClusterRadius: 44, disableClusteringAtZoom: 15, showCoverageOnHover: false, spiderfyOnMaxZoom: true, zoomToBoundsOnClick: true,
      iconCreateFunction: function(c){
        var ms = c.getAllChildMarkers(), lo = Math.min.apply(null, ms.map(function(m){ return m._rent || 1e9; })), liked = ms.some(function(m){ return m._liked; });
        return L.divIcon({ className: 'ppWrap', iconSize: [0, 0], html: '<div class="cl' + (liked ? ' liked' : '') + '"><b>' + ms.length + '</b><span>from ' + k(lo) + '</span></div>' });
      }
    });
    return L.layerGroup();
  };
  X.drawMarkers = function(list){
    layer.clearLayers(); markers = {}; hotRow = null; lastSel = X.sel;
    var pts = [], all = [];
    list.forEach(function(r){
      if (r.lat == null || r.lng == null || r.lat === '') return;
      var s = status(r), base = r.row === X.sel ? 3500 : (s === 'none' || s === 'pass') ? 0 : 500;
      var m = L.marker([r.lat, r.lng], { icon: icon(r), zIndexOffset: base, riseOnHover: true });
      m._base = base; m._rent = r.rent; m._liked = !!(r.will || r.jenni);
      if (!mobile()) m.bindTooltip('<b>' + esc(r.address) + '</b>' + (rushMin(r) != null ? '<br>🚗 ' + rushMin(r) + ' min at rush hour' : ''), { direction: 'top', offset: [0, -18], className: 'ppTip' });
      m.on('click', function(e){ if (e && e.originalEvent) L.DomEvent && L.DomEvent.stopPropagation && L.DomEvent.stopPropagation(e); X.pick(r.row, 'map'); });
      m.on('mouseover', function(){ setHot(r.row, true); });
      m.on('mouseout', function(){ setHot(null); });
      all.push(m); markers[r.row] = m; pts.push([r.lat, r.lng]);
    });
    if (layer.addLayers) layer.addLayers(all); else all.forEach(function(m){ m.addTo(layer); });
    if (firstFit && pts.length && $('map').offsetWidth) { X.fit(pts); firstFit = false; }
  };
  X.fit = function(pts){
    pts = pts || X.list.filter(function(r){ return r.lat != null && r.lat !== ''; }).map(function(r){ return [r.lat, r.lng]; });
    if (!pts.length) return;
    quiet();
    var pad = mobile() ? { paddingTopLeft: [30, 90], paddingBottomRight: [30, sheetCover() + 20] } : { padding: [40, 40] };
    map.fitBounds(pts, pad);
  };

  /* ---------- picking a place (pin tap or "show on map") ---------- */
  var lastSel = null;
  function icon(r){ return L.divIcon({ className: 'ppWrap', html: pinHtml(r), iconSize: [0, 0], iconAnchor: [0, 0] }); }
  function markSel(){
    // re-make the old and new pin icons so the highlight survives clusters redrawing them
    [lastSel, X.sel].forEach(function(id){ var m = markers[id], r = id != null && rowById(id); if (m && r && m.setIcon) m.setIcon(icon(r)); });
    lastSel = X.sel;
    document.querySelectorAll('.pp.sel').forEach(function(e){ e.classList.remove('sel'); });
    Object.keys(markers).forEach(function(id){ var m = markers[id]; m.setZIndexOffset(Number(id) === X.sel ? 3500 : (m._base || 0)); });
    var m = markers[X.sel], el = m && m.getElement && m.getElement(), pp = el && el.querySelector('.pp');
    if (pp) pp.classList.add('sel');
  }
  X.pick = function(row, from){
    var r = rowById(row); if (!r) return;
    X.sel = r.row; markSel(); X.pickCard();
    if (mobile()) setSheet('peek');
    else { highlight(r.row, true); }
    var m = markers[r.row];
    if (m && from !== 'map') {
      quiet();
      if (layer.zoomToShowLayer) layer.zoomToShowLayer(m, function(){ markSel(); panTo(m); });
      else { map.setView(m.getLatLng(), Math.max(map.getZoom ? map.getZoom() : 14, 15)); }
      setTimeout(markSel, 400);
    } else if (m) panTo(m);
  };
  function panTo(m){
    if (!map.panInside) return;
    quiet();
    var pick = $('pick'), bottom = mobile() ? sheetCover() + (pick.offsetHeight || 140) + 24 : (pick.offsetHeight || 140) + 30;
    map.panInside(m.getLatLng(), { paddingTopLeft: [40, mobile() ? 90 : 60], paddingBottomRight: [mobile() ? 40 : 70, bottom] });
  }
  X.unpick = function(){ X.sel = null; $('pick').hidden = true; markSel(); document.body.classList.remove('picking'); };
  X.pickCard = function(){
    var r = rowById(X.sel), p = $('pick');
    if (!r) { p.hidden = true; return; }
    p.innerHTML = '<div class="pkCard" data-row="' + r.row + '">' + photoHtml(r, 240, 240, '') +
      '<div class="pkTx">' + topLine(r) +
      '<div class="t">' + esc(r.address) + '</div>' +
      '<div class="s">' + esc(r.type || 'Rental') + ' · Marietta ' + esc(r.zip || '') + '</div>' + metaLine(r) +
      '<div class="pr"><span><b>' + priceShort(r.rent) + '</b><small> / month</small></span><span class="prBtns">' +
      (r.rent ? '<a class="bud" href="' + esc(budgetUrl(r)) + '" title="Check this rent in the calculator">' + IC.calc + 'Budget</a>' : '') + heartBtn(r) + '</span></div></div>' +
      '<button type="button" class="pkX" aria-label="Close">' + IC.x + '</button></div>';
    p.hidden = false; document.body.classList.add('picking');
    watchPhotos();
  };

  /* ---------- result cards ---------- */
  function topLine(r){
    var bits = [], f = freshness(r), o = other();
    if (f) bits.push('<span class="tg new">' + f + '</span>');
    if (r.gone) bits.push('<span class="tg gone">No longer available</span>');
    if (r.pass) bits.push('<span class="tg pass">✕ Passed</span>');
    if (r[o] && !r[me()]) bits.push('<span class="tg ' + o + '">' + (o === 'jenni' ? '💜' : '💚') + ' likes it</span>');
    if (r.will && r.jenni) bits.push('<span class="tg both">💚💜 Both like</span>');
    if (r.status) bits.push(statusTag(r).replace('class="tag st"', 'class="tg st"'));
    var b = budgetTag(r); if (b) bits.push(b.replace(/class="tag /, 'class="tg '));
    return bits.length ? '<div class="tl">' + bits.join('') + '</div>' : '';
  }
  function metaLine(r){
    var d = rushMin(r);
    return '<div class="m"><span>' + IC.bed + esc(r.beds || '?') + ' bd</span><span>' + IC.bath + esc(r.baths || '?') + ' ba</span>' +
      (r.sqft ? '<span>' + IC.area + Number(r.sqft).toLocaleString() + ' ft²</span>' : '') + '</div>' +
      (d != null ? '<div class="m dr"><span>' + IC.car + d + ' min to the office at 8 AM</span></div>' : '');
  }
  // Opens the rent calculator with this place's rent (and commute gas) filled in.
  function budgetUrl(r){
    var c = typeof commuteCost === 'function' ? commuteCost(r) : null;
    return '../calculator/?rent=' + encodeURIComponent(r.rent || '') + '&place=' + encodeURIComponent(r.address || '') +
      (c != null ? '&commute=' + Math.round(c) : '') + (r.linkUrl ? '&link=' + encodeURIComponent(r.linkUrl) : '');
  }
  X.budgetUrl = budgetUrl;
  function heartBtn(r){
    var f = me(), on = !!r[f];
    return '<button type="button" class="hrt ' + f + (on ? ' on' : '') + '" data-f="' + f + '" title="' + (on ? 'Unlike' : 'Like') + '" aria-pressed="' + on + '">' + IC.heart + '</button>';
  }
  X.cardHtml = function(r){
    var s = status(r), open = expanded[r.address];
    var drop = r.prevRent && r.prevRent !== r.rent ? ' <s>' + priceShort(r.prevRent) + '</s> <span class="' + (r.rent < r.prevRent ? 'drop' : 'rise') + '">' + (r.rent < r.prevRent ? '↓' : '↑') + priceShort(Math.abs(r.rent - r.prevRent)) + '</span>' : '';
    return '<div class="item ' + s + (r.gone ? ' gone' : '') + (freshness(r) ? ' fresh' : '') + (open ? ' open' : '') + (r.row === X.sel ? ' hl' : '') + '" data-row="' + r.row + '">' +
      '<div class="cMain">' + photoHtml(r, 260, 300, '') +
      '<div class="cTx">' + topLine(r) +
      '<div class="addr">' + esc(r.address) + '</div>' +
      '<div class="s">' + esc(r.type || 'Rental') + ' · Marietta ' + esc(r.zip || '') + '</div>' + metaLine(r) +
      '<div class="pr"><span><b>' + priceShort(r.rent) + '</b><small> / month</small>' + drop + '</span>' + heartBtn(r) + '</div>' +
      '</div></div>' +
      (r.notes && !open ? '<div class="note' + (/CAUTION/.test(r.notes) ? ' warn' : '') + '">' + esc(r.notes) + '</div>' : '') +
      (open ? '<div class="cActs">' +
        '<button type="button" data-f="will" class="lk w' + (r.will ? ' on' : '') + '">💚 ' + (r.will ? 'Liked' : 'Like') + '</button>' +
        '<button type="button" data-f="jenni" class="lk j' + (r.jenni ? ' on' : '') + '">💜 ' + (r.jenni ? 'Liked' : 'Like') + '</button>' +
        '<button type="button" data-f="pass" class="lk p' + (r.pass ? ' on' : '') + '">✕ ' + (r.pass ? 'Passed' : 'Pass') + '</button>' +
        (r.linkUrl ? '<a class="ca dark" data-pv="' + r.row + '" href="' + esc(r.linkUrl) + '" target="_blank" rel="noopener">' + IC.ext + esc(r.linkLabel || 'Listing') + '</a>' : '') +
        (r.rent ? '<a class="ca bud2" href="' + esc(budgetUrl(r)) + '">' + IC.calc + 'Check our budget</a>' : '') +
        '<button type="button" class="ca" data-act="onmap">' + IC.map + 'Show on map</button>' +
        '<a class="ca" href="' + esc(gmapsUrl(r)) + '" target="_blank" rel="noopener">' + IC.pin + 'Google Maps</a>' +
        '<button type="button" class="ca' + (inCompare(r) ? ' on' : '') + '" data-act="compare">' + IC.cmp + (inCompare(r) ? 'Comparing' : 'Compare') + '</button>' +
        '</div>' + (officeText(r) ? '<div class="cLine">🏢 ' + officeText(r) + '</div>' : '') + allInHtml(r) + detailsHtml(r) : '') +
      '<button type="button" class="cMore" data-act="details">' + (open ? 'Less' : 'Notes, tour & more') + IC.chev + '</button>' +
      '</div>';
  };

  X.render = function(){
    var list = filtered(); X.list = list;
    if (X.sel != null && !list.some(function(r){ return r.row === X.sel; })) X.unpick();
    drawMarkers(list);
    updateFilterCount();
    $('count').textContent = 'Showing ' + list.length + (list.length === 1 ? ' place' : ' places');
    $('mapCount').textContent = X.area ? 'in this part of the map' : (list.length < rows.length ? 'of ' + rows.length : '');
    $('peekBar').textContent = 'See ' + (list.length === 1 ? '1 result' : list.length + ' results');
    $('count').parentNode.dataset.peek = list.length === 1 ? 'See 1 place' : 'See all ' + list.length + ' places';
    renderOverview(list); showSinceBanner(); updateCompareBar(); syncLikeChips(); syncSort(); fxRefresh(); areaUi(); saveFilters();
    try { renderDeck(); } catch (e) { console.error(e); }
    if (!list.length) {
      var q = $('q').value.trim();
      $('list').innerHTML = '<div class="noMatch">' + (q ? 'No places match “' + esc(q) + '”.' : 'No places match these filters.') +
        ' <button type="button" id="qAll">Show everything</button></div>';
      $('moreBtn').hidden = true; return;
    }
    var n = Math.max(X.shown, X.sel != null ? list.findIndex(function(r){ return r.row === X.sel; }) + 1 : 0);
    $('list').innerHTML = list.slice(0, n).map(X.cardHtml).join('');
    $('moreBtn').hidden = list.length <= n;
    $('moreBtn').textContent = 'Show more results (' + (list.length - n) + ' more)';
    if (X.sel != null && !$('pick').hidden) X.pickCard(); else markSel();
    watchPhotos();
  };

  /* ---------- the sheet (phones) ---------- */
  var SH = { y: 0, h: 0 };
  function navSpace(){ return 86; }
  function sheetTop(){ return 74; }
  function positions(){
    var H = window.innerHeight - sheetTop();
    return { full: 0, half: Math.round(H * 0.46), peek: H - (70 + navSpace()) };
  }
  function sheetCover(){ if (!mobile()) return 0; var p = positions(), H = window.innerHeight - sheetTop(); return H - p[X.sheet === 'full' ? 'half' : X.sheet]; }
  function setSheet(state, instant){
    if (!mobile()) return;
    X.sheet = state; var sh = $('sheet'), y = positions()[state];
    sh.style.transition = instant ? 'none' : ''; sh.style.transform = 'translateY(' + y + 'px)';
    sh.dataset.state = state; document.body.dataset.sheet = state;
    if (state !== 'peek') { document.body.classList.remove('picking'); $('pick').hidden = true; }
    else if (X.sel != null) { $('pick').hidden = false; document.body.classList.add('picking'); }
  }
  X.setSheet = setSheet;
  function dragSetup(){
    var sh = $('sheet'), start = null;
    function down(e){
      if (!mobile() || e.target.closest('select,button:not(.grabBtn),a,input')) return;
      if (e.currentTarget === $('listcol')) { if ($('listcol').scrollTop > 0 || X.sheet !== 'full') return; }
      start = { y: e.clientY, t: Date.now(), base: positions()[X.sheet], moved: false, fromBody: e.currentTarget === $('listcol') };
    }
    function move(e){
      if (!start) return;
      var dy = e.clientY - start.y;
      if (start.fromBody && dy < 0) { start = null; return; }
      if (!start.moved && Math.abs(dy) < 6) return;
      start.moved = true; e.preventDefault && e.preventDefault();
      var p = positions(), y = Math.max(0, Math.min(p.peek + 20, start.base + dy));
      sh.style.transition = 'none'; sh.style.transform = 'translateY(' + y + 'px)';
    }
    function up(e){
      if (!start) return;
      var s = start; start = null;
      if (!s.moved) { if (!s.fromBody && e.target.closest('#grab,#peekBar')) setSheet(X.sheet === 'peek' ? 'half' : X.sheet === 'half' ? 'full' : 'half'); return; }
      var dy = e.clientY - s.y, v = dy / Math.max(1, Date.now() - s.t), p = positions(), y = s.base + dy;
      var order = ['full', 'half', 'peek'], best = order.reduce(function(a, b){ return Math.abs(p[b] - y) < Math.abs(p[a] - y) ? b : a; });
      if (v > 0.5) best = order[Math.min(2, order.indexOf(X.sheet) + 1)];
      if (v < -0.5) best = order[Math.max(0, order.indexOf(X.sheet) - 1)];
      setSheet(best);
    }
    [$('grab'), $('shHead'), $('peekBar'), $('listcol')].forEach(function(el){ el.addEventListener('pointerdown', down); });
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', function(){ if (start) { start = null; setSheet(X.sheet); } });
    window.addEventListener('resize', function(){ setSheet(X.sheet, true); });
  }

  /* ---------- "search this area" ---------- */
  function areaUi(){
    var b = $('areaBtn'); if (!b) return;
    b.classList.toggle('on', !!X.area);
    b.querySelector('span').textContent = X.area ? 'Showing this area · Clear' : 'Search this area';
    if (X.area) b.hidden = false;
  }

  /* ---------- map style follows light/dark ---------- */
  var STYLE_NAMES = { clean: 'Clean map', street: 'Street map', satellite: 'Satellite' };
  X.style = store('mapStyle_v2') || 'clean';
  function applyStyle(){
    var dark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
    setMapStyle(X.style === 'clean' ? (dark ? 'dark' : 'light') : X.style, false);
    document.body.dataset.mapstyle = X.style;
  }

  /* ---------- filter screen ---------- */
  function chips(id, opts, val, multi){
    return '<div class="fxChips" data-fx="' + id + '">' + opts.map(function(o){
      var on = multi ? o.on : String(val) === String(o.v);
      return '<button type="button" data-v="' + esc(o.v) + '" class="' + (on ? 'on' : '') + '">' + o.t + '</button>';
    }).join('') + '</div>';
  }
  function stepper(id, label, val, max, step){
    return '<div class="fxRow"><span>' + label + '</span><div class="step" data-step="' + id + '" data-max="' + max + '" data-st="' + (step || 1) + '">' +
      '<button type="button" data-d="-1" aria-label="Fewer"' + (val <= 0 ? ' disabled' : '') + '>' + IC.minus + '</button><b>' + (val ? val + '+' : 'Any') + '</b>' +
      '<button type="button" data-d="1" aria-label="More"' + (val >= max ? ' disabled' : '') + '>' + IC.plus + '</button></div></div>';
  }
  function rentDomain(){
    var rs = rows.map(function(r){ return Number(r.rent) || 0; }).filter(Boolean);
    if (!rs.length) return [500, 3000];
    return [Math.floor(Math.min.apply(null, rs) / 50) * 50, Math.ceil(Math.max.apply(null, rs) / 50) * 50];
  }
  function histo(lo, hi, a, b){
    var N = 28, cnt = new Array(N).fill(0), w = (hi - lo) / N || 1;
    rows.forEach(function(r){ if (!r.rent) return; var i = Math.min(N - 1, Math.floor((r.rent - lo) / w)); if (i >= 0) cnt[i]++; });
    var mx = Math.max.apply(null, cnt) || 1, bw = 100 / N;
    return '<svg class="hist" viewBox="0 0 100 40" preserveAspectRatio="none">' + cnt.map(function(c, i){
      var x0 = lo + i * w, inR = x0 + w > a && x0 < b, h = c ? 4 + 36 * c / mx : 1.5;
      return '<rect x="' + (i * bw + .4).toFixed(2) + '" y="' + (40 - h).toFixed(2) + '" width="' + (bw - .8).toFixed(2) + '" height="' + h.toFixed(2) + '" rx="1" class="' + (inR ? 'in' : '') + '"/>';
    }).join('') + '</svg>';
  }
  function fxBuild(){
    var d = rentDomain(), lo = d[0], hi = d[1];
    var a = Number($('fMin').value) || lo, b = Number($('fMax').value) || hi;
    a = Math.max(lo, Math.min(a, hi)); b = Math.max(lo, Math.min(b, hi));
    var types = {}; rows.forEach(function(r){ var t = String(r.type || '').split(/[\s(,–-]/)[0]; if (t) types[t] = 1; });
    var drive = Number($('fDrive').value);
    $('fxBody').innerHTML =
      '<h4>Who likes it</h4>' + chips('fLiked', [{ v: '', t: 'Everything' }, { v: 'will', t: '💚 Green' }, { v: 'jenni', t: '💜 Purple' }, { v: 'both', t: '💚💜 Both' }, { v: 'any', t: 'Either' }, { v: 'tracker', t: 'On the tour tracker' }, { v: 'new', t: '🆕 New & updated' }], $('fLiked').value) +
      '<h4>Property type <small class="fxHint">pick as many as you like</small></h4>' + (function(){
        var sel = $('fType').value ? $('fType').value.split(',') : [];
        return chips('fType', [{ v: '', t: 'Any', on: !sel.length }].concat(Object.keys(types).sort().map(function(t){ return { v: t, t: t, on: sel.indexOf(t) >= 0 }; })), null, true);
      })() +
      '<h4>Price range</h4><div class="fxPrice"><b id="fxPriceLbl"></b> <span>/ month</span></div>' +
      '<div class="range2" id="range2" data-lo="' + lo + '" data-hi="' + hi + '">' + '<div id="fxHist">' + histo(lo, hi, a, b) + '</div>' +
        '<div class="rTrack"><i id="rFill"></i></div>' +
        '<input type="range" id="rA" min="' + lo + '" max="' + hi + '" step="25" value="' + a + '" aria-label="Lowest rent">' +
        '<input type="range" id="rB" min="' + lo + '" max="' + hi + '" step="25" value="' + b + '" aria-label="Highest rent"></div>' +
      '<div class="fxRange"><span>' + priceShort(lo) + '</span><span>' + priceShort(hi) + '</span></div>' +
      '<h4>Rooms</h4>' + stepper('fBeds', 'Bedrooms', Number($('fBeds').value) || 0, 4) + stepper('fBaths', 'Bathrooms', Number($('fBaths').value) || 0, 3) +
      '<h4>Commute</h4><div class="fxRow"><span>Drive to the office at 8 AM</span><b id="fxDriveLbl">' + (drive >= 60 ? 'Any' : 'Up to ' + drive + ' min') + '</b></div>' +
        '<input type="range" class="fxSlide" id="fxDrive" min="10" max="60" step="5" value="' + drive + '" aria-label="Longest drive">' +
      '<h4>Must have</h4>' + chips('feat', [{ v: 'fGarage', t: 'Garage', on: $('fGarage').checked }, { v: 'fBasement', t: 'Basement', on: $('fBasement').checked }], null, true) +
      '<h4>Hide</h4>' + chips('hide', [{ v: 'fHidePass', t: '✕ Passed places', on: $('fHidePass').checked }, { v: 'fHideGone', t: 'No longer available', on: $('fHideGone').checked }], null, true) +
      '<h4>Sort by</h4>' + chips('fSort', [{ v: 'asc', t: 'Price: low to high' }, { v: 'desc', t: 'Price: high to low' }, { v: 'office', t: 'Shortest drive' }, { v: 'allin', t: 'All-in cost' }], $('fSort').value);
    rangeUi();
  }
  function rangeUi(){
    var r2 = $('range2'); if (!r2) return;
    var lo = +r2.dataset.lo, hi = +r2.dataset.hi, a = +$('rA').value, b = +$('rB').value;
    if (a > b) { var t = a; a = b; b = t; }
    $('fxPriceLbl').textContent = priceShort(a) + ' – ' + priceShort(b) + (b >= hi ? '+' : '');
    $('rFill').style.left = (100 * (a - lo) / (hi - lo || 1)) + '%'; $('rFill').style.right = (100 - 100 * (b - lo) / (hi - lo || 1)) + '%';
    $('fxHist').innerHTML = histo(lo, hi, a, b);
  }
  function fxRefresh(){
    if ($('fx').hidden) return;
    var n = X.list.length;
    $('fxGo').textContent = n ? 'Show ' + n + (n === 1 ? ' place' : ' places') : 'No places match';
  }
  function setVal(id, v){ var el = $(id); if (el.type === 'checkbox') el.checked = v; else el.value = v; render(); }
  function fxEvents(){
    var body = $('fxBody');
    body.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      var g = b.closest('[data-fx]'), st = b.closest('[data-step]');
      if (g) {
        var id = g.dataset.fx;
        if (id === 'feat' || id === 'hide') { b.classList.toggle('on'); setVal(b.dataset.v, b.classList.contains('on')); }
        else if (id === 'fType') {   // several types at once; "Any" clears them
          if (!b.dataset.v) g.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', !x.dataset.v); });
          else { b.classList.toggle('on'); var any = g.querySelector('button[data-v=""]'); any.classList.toggle('on', !g.querySelector('button.on:not([data-v=""])')); }
          setVal('fType', [].map.call(g.querySelectorAll('button.on:not([data-v=""])'), function(x){ return x.dataset.v; }).join(','));
        }
        else { g.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); }); setVal(id, b.dataset.v); }
      } else if (st) {
        var cur = Number($(st.dataset.step).value) || 0, nv = Math.max(0, Math.min(+st.dataset.max, cur + Number(b.dataset.d)));
        setVal(st.dataset.step, String(nv));
        st.querySelector('b').textContent = nv ? nv + '+' : 'Any';
        st.querySelector('[data-d="-1"]').disabled = nv <= 0; st.querySelector('[data-d="1"]').disabled = nv >= +st.dataset.max;
      }
    });
    body.addEventListener('input', function(e){
      if (e.target.id === 'fxDrive') { var v = +e.target.value; $('fDrive').value = v; $('fxDriveLbl').textContent = v >= 60 ? 'Any' : 'Up to ' + v + ' min'; if (window.driveLabel) driveLabel(); render(); }
      if (e.target.id === 'rA' || e.target.id === 'rB') {
        var r2 = $('range2'), lo = +r2.dataset.lo, hi = +r2.dataset.hi, a = +$('rA').value, b = +$('rB').value;
        if (a > b) { var t = a; a = b; b = t; }
        $('fMin').value = a > lo ? a : ''; $('fMax').value = b < hi ? b : '';
        rangeUi(); render();
      }
    });
    $('fxOpen').addEventListener('click', function(){ fxBuild(); $('fx').hidden = false; document.body.classList.add('fxOpen'); fxRefresh(); });
    var close = function(){ $('fx').hidden = true; document.body.classList.remove('fxOpen'); };
    $('fxClose').addEventListener('click', close); $('fxGo').addEventListener('click', close);
    $('fx').addEventListener('click', function(e){ if (e.target === $('fx')) close(); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !$('fx').hidden) close(); });
    $('fxClear').addEventListener('click', function(){
      ['fType', 'fMin', 'fMax', 'fLiked'].forEach(function(id){ $(id).value = ''; });
      $('fBeds').value = '0'; $('fBaths').value = '0'; $('fDrive').value = 60; $('fGarage').checked = false; $('fBasement').checked = false;
      $('fHidePass').checked = true; $('fHideGone').checked = true; $('fSort').value = 'asc';
      if (window.driveLabel) driveLabel(); render(); fxBuild(); fxRefresh();
    });
  }
  function syncSort(){
    var v = $('fSort').value, s = $('sortSel'); if (s.value !== v) s.value = v;
    $('sortLbl').textContent = { asc: 'Price ↑', desc: 'Price ↓', office: 'Drive', allin: 'All-in' }[v] || 'Sort';
  }

  /* ---------- filters are remembered on this device (kept after a refresh) ---------- */
  var FILTER_IDS = ['fGarage', 'fBasement', 'fType', 'fMin', 'fMax', 'fBeds', 'fBaths', 'fLiked', 'fHidePass', 'fHideGone', 'fSort', 'fDrive'];
  var filtersReady = false;
  function saveFilters(){
    if (!filtersReady) return;
    var o = {}; FILTER_IDS.forEach(function(id){ var el = $(id); if (el) o[id] = el.type === 'checkbox' ? el.checked : el.value; });
    store('filters_v1', JSON.stringify(o));
  }
  function restoreFilters(){
    var o = null; try { o = JSON.parse(store('filters_v1') || 'null'); } catch (e) {}
    if (o) FILTER_IDS.forEach(function(id){
      var el = $(id); if (!el || !(id in o)) return;
      if (el.type === 'checkbox') el.checked = !!o[id];
      else if (el.tagName === 'SELECT') { if ([].some.call(el.options, function(op){ return op.value === String(o[id]); })) el.value = o[id]; }
      else el.value = o[id];
    });
    filtersReady = true;
    if (window.driveLabel) driveLabel();
    if (typeof syncLikeChips === 'function') syncLikeChips();
  }

  /* ---------- wiring ---------- */
  X.mapReady = function(){
    applyStyle();
    if (window.MutationObserver) new MutationObserver(function(){ if (X.style === 'clean') applyStyle(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    if (!map.on) return;
    map.on('click', function(){ if (X.sel != null) X.unpick(); });
    map.on('movestart', function(){ if (mobile() && X.sheet === 'half' && Date.now() > X.quietUntil && X.sel == null) setSheet('peek'); });
    map.on('moveend', function(){
      if (Date.now() < X.quietUntil) return;
      if (!X.area) $('areaBtn').hidden = false;
    });
    if (L.control && L.control.zoom && !mobile()) L.control.zoom({ position: 'bottomright' }).addTo(map);
  };
  X.init = function(){
    restoreFilters();
    document.body.classList.remove('mapHidden');
    dragSetup(); fxEvents();
    setSheet('half', true);
    $('xMenu').addEventListener('click', function(e){ e.stopPropagation(); $('menuChip').click(); });
    $('sortSel').addEventListener('change', function(){ $('fSort').value = this.value; render(); });
    $('moreBtn').addEventListener('click', function(){ X.shown += 30; render(); });
    $('pick').addEventListener('click', function(e){
      if (e.target.closest('.pkX')) { X.unpick(); return; }
      var hb = e.target.closest('button[data-f]'), r = rowById(X.sel); if (!r) return;
      if (hb) { var f = hb.dataset.f; change(r, f, !r[f], r[f] ? 'Removed ' + (f === 'jenni' ? '💜' : '💚') : (f === 'jenni' ? '💜' : '💚') + ' Liked'); return; }
      expanded[r.address] = true; render(); setSheet('full');
      setTimeout(function(){ highlight(r.row, true); }, 320);
    });
    $('areaBtn').addEventListener('click', function(){
      if (X.area) { X.area = null; $('areaBtn').hidden = true; }
      else X.area = map.getBounds();
      X.shown = 30; render();
    });
    $('fabFit').addEventListener('click', function(){ X.area = null; $('areaBtn').hidden = true; render(); X.fit(); });
    $('fabOffice').addEventListener('click', function(){ if (office) { quiet(); map.setView([office.lat, office.lng], 14); } else toast('The office pin is still loading.'); });
    $('fabLayer').addEventListener('click', function(){
      var o = ['clean', 'street', 'satellite']; X.style = o[(o.indexOf(X.style) + 1) % 3]; store('mapStyle_v2', X.style); applyStyle(); toast(STYLE_NAMES[X.style]);
    });
    document.addEventListener('click', function(e){ if (e.target && e.target.id === 'qAll') { $('fxClear').click(); $('q').value = ''; $('q').parentNode.classList.remove('has'); X.area = null; $('areaBtn').hidden = true; render(); } });
    // search box: results sheet opens up while typing
    $('q').addEventListener('focus', function(){ if (mobile() && X.sheet === 'peek') setSheet('half'); });
    // Browse tab = full-screen map on phones
    function browsing(){
      var onMap = !$('tab-browse').classList.contains('hidden');
      document.body.classList.toggle('browsing', onMap);
      document.body.classList.toggle('carding', !$('tab-cards').classList.contains('hidden'));
      if (map && onMap) setTimeout(function(){ map.invalidateSize(); if (firstFit && X.list.length) { X.fit(); firstFit = false; } setSheet(X.sheet, true); }, 60);
    }
    document.querySelectorAll('.tabs button').forEach(function(b){ b.addEventListener('click', function(){ setTimeout(browsing, 0); }); });
    browsing();
    if (mobile()) $('q').placeholder = 'Search places';
    deckInit();
  };

  /* ---------- card deck: swipe left/right to browse, hearts or ✕ take a card out ---------- */
  var D = { row: null, out: {}, last: null, list: [] };
  function deckList(){
    var f = me();
    return X.list.filter(function(r){ return !r.pass && !r.gone && !r[f] && !D.out[r.row]; });
  }
  function deckIdx(){ var i = D.list.findIndex(function(r){ return r.row === D.row; }); return i < 0 ? 0 : i; }
  function cardHtml(r, cls){
    if (!r) return '';
    var d = rushMin(r), drop = r.prevRent && r.prevRent !== r.rent ? '<span class="' + (r.rent < r.prevRent ? 'drop' : 'rise') + '">' + (r.rent < r.prevRent ? '↓' : '↑') + priceShort(Math.abs(r.rent - r.prevRent)) + '</span>' : '';
    var n = D.list.length, i = D.list.indexOf(r) + 1;
    return '<div class="tc ' + (cls || '') + '" data-row="' + r.row + '">' +
      '<div class="tcPh">' + photoHtml(r, 640, 480, '') + '<div class="tcGrad"></div>' +
        '<span class="tcPos">' + i + ' / ' + n + '</span>' +
        '<div class="tcOver">' + topLine(r) + '<div class="tcPrice"><b>' + priceShort(r.rent) + '</b><small>/ month</small>' + drop + '</div>' +
        '<div class="tcAddr">' + esc(r.address) + '</div></div>' +
        '<i class="stamp like">LIKE</i><i class="stamp nope">PASS</i></div>' +
      '<div class="tcBody">' +
        '<div class="tcFacts">' +
          '<span>' + IC.bed + esc(r.beds || '?') + ' bd</span><span>' + IC.bath + esc(r.baths || '?') + ' ba</span>' +
          (r.sqft ? '<span>' + IC.area + Number(r.sqft).toLocaleString() + ' ft²</span>' : '') +
          '<span class="tp">' + esc(r.type && r.type !== 'Unknown' ? r.type : 'Rental') + (r.zip ? ' · ' + esc(r.zip) : '') + (r.garage === 'Yes' ? ' · Garage' : '') + (r.basement === 'Yes' ? ' · Basement' : '') + '</span>' +
        '</div>' +
        tcDrive(r) +
        (r.rent ? '<div class="tcLine">≈ <b>' + money(allIn(r)) + '/mo</b> all-in with utilities' + (commuteCost(r) != null ? ' & gas' : '') + '</div>' : '') +
        (realNote(r) ? '<div class="tcNote' + (/CAUTION/.test(r.notes) ? ' warn' : '') + '">' + esc(r.notes) + '</div>' : '') +
        '<div class="tcActs">' +
          '<button type="button" class="ca" data-cx="map">' + IC.map + 'Map</button>' +
          (r.linkUrl ? '<a class="ca dark" href="' + esc(r.linkUrl) + '" target="_blank" rel="noopener">' + IC.ext + esc(r.linkLabel || 'Listing') + '</a>' : '') +
          (r.rent ? '<a class="ca bud2" href="' + esc(budgetUrl(r)) + '">' + IC.calc + 'Budget</a>' : '') +
          '<a class="ca" href="' + esc(gmapsUrl(r)) + '" target="_blank" rel="noopener">' + IC.pin + 'Directions</a>' +
        '</div>' +
      '</div></div>';
  }
  // The automatic "Added from a Zillow email alert." note isn't worth the space on a card.
  function realNote(r){ return r.notes && !/^Added from (an? |the )?[\w .]*(email alert|web app)\.?$/i.test(String(r.notes).trim()); }
  // One line for the commute: rush-hour minutes to the office, plus distance.
  function tcDrive(r){
    var d = driveOf(r); if (!d) return '';
    var am = d.am != null ? Math.round(d.am) : Math.round(d.min);
    return '<div class="tcLine dr">' + IC.car + '<b>' + am + ' min</b> to the office at 8 AM' + (d.mi != null ? ' · ' + Number(d.mi).toFixed(1) + ' mi' : '') + '</div>';
  }
  function renderDeck(keepScroll){
    if (!$('deck')) return;
    D.list = deckList();
    var n = D.list.length, i = Math.min(deckIdx(), Math.max(0, n - 1)), r = D.list[i];
    D.row = r ? r.row : null;
    $('cxCount').textContent = n ? n + (n === 1 ? ' place to decide on' : ' places to decide on') : 'All caught up';
    $('cxBadge').hidden = $('fxBadge').hidden; $('cxBadge').textContent = $('fxBadge').textContent;
    ['cxPass', 'cxWill', 'cxJenni', 'cxMap'].forEach(function(id){ $(id).disabled = !r; });
    $('cxPrev').disabled = $('cxNext').disabled = n < 2;
    $('cxUndo').disabled = !D.last;
    if (!r) {
      $('deck').innerHTML = '<div class="tcEmpty"><div class="em">🎉</div><b>' + (rows.length ? 'That’s every place for now' : 'Loading places…') + '</b>' +
        (rows.length ? '<p>You’ve gone through all ' + X.list.length + ' places that match your filters. New ones from the Zillow alerts will show up here.</p>' +
        '<div class="tcActs"><button type="button" class="ca dark" data-cx="mapall">' + IC.map + 'See them on the map</button><button type="button" class="ca" data-cx="filters">Change filters</button></div>' : '') + '</div>';
      return;
    }
    var sc = keepScroll && $('deck').querySelector('.tc.top .tcBody'), y = sc ? sc.scrollTop : 0;
    var nx = n > 1 ? D.list[(i + 1) % n] : null;
    $('deck').innerHTML = cardHtml(r, 'top' + (D.enter ? ' enter' : ''));
    D.enter = false;
    if (y) $('deck').querySelector('.tc.top .tcBody').scrollTop = y;
    watchPhotos();
    // ask for the listing photo of this card and the next one right away
    [r, nx].forEach(function(c){ if (c && c.linkUrl && !(c.linkUrl in PV) && !pvAsked[c.linkUrl] && typeof hasFn === 'function' && hasFn('getPreview')) { pvAsked[c.linkUrl] = 1; pvQ.unshift(c); } });
    pvPump();
  }
  X.renderDeck = renderDeck;
  function step(dir){   // dir 1 = next card, -1 = previous card
    var n = D.list.length; if (n < 2) return;
    var i = (deckIdx() + dir + n) % n; D.row = D.list[i].row; renderDeck();
  }
  /* Deck motion: the card you're on follows your finger and is thrown off that way; the card you're
     heading to waits underneath and rises up. Pushing the card left = next place (the number goes up), right = previous.
*/
  var EASE = 'transform .32s cubic-bezier(.22,.8,.26,1), opacity .32s';
  function deckW(){ return $('deck').offsetWidth || 360; }
  function hint(){}   // (the Next/Back label was removed)
  function incoming(dir){
    var n = D.list.length, r = D.list[(deckIdx() + dir + n) % n];
    var old = $('deck').querySelector('.tc.inc'); if (old) old.remove();
    var tmp = document.createElement('div'); tmp.innerHTML = cardHtml(r, 'inc'); var el = tmp.firstChild;
    el.dataset.dir = dir; $('deck').insertBefore(el, $('deck').firstChild); return el;
  }
  function place(top, inc, dx, dir){
    var p = Math.min(1, Math.abs(dx) / deckW());
    top.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 22) + 'deg)';
    if (inc) { inc.style.transform = 'scale(' + (.93 + p * .07) + ') translateY(' + (16 - p * 16) + 'px)'; inc.style.opacity = String(.6 + p * .4); }
    hint(dir, p);
  }
  var sliding = false;
  function slide(dir, top, inc){   // finish the move to the next (1) or previous (-1) card
    var n = D.list.length; if (n < 2 || sliding) return;
    top = top || $('deck').querySelector('.tc.top'); if (!top) return;
    inc = inc || incoming(dir);
    sliding = true;
    if (!inc.style.transform) { place(top, inc, 0, dir); hint(dir, .4); void inc.offsetWidth; }
    var W = Math.max(window.innerWidth, deckW() * 1.6);
    [top, inc].forEach(function(el){ el.style.transition = EASE; });
    top.style.transform = 'translateX(' + (dir === 1 ? -W : W) + 'px) rotate(' + (dir === 1 ? -16 : 16) + 'deg)';
    top.style.opacity = '0';
    inc.style.transform = 'none'; inc.style.opacity = '1';
    setTimeout(function(){ sliding = false; hint(0); step(dir); }, 320);
  }
  function settle(top, inc){   // not far enough: the card springs back
    [top, inc].forEach(function(el){ if (el) el.style.transition = EASE; });
    top.style.transform = ''; top.style.opacity = '';
    hint(0);
    if (inc) { inc.style.transform = 'scale(.93) translateY(16px)'; inc.style.opacity = '0'; setTimeout(function(){ inc.remove(); }, 320); }
  }
  function fly(dir, then){
    var c = $('deck').querySelector('.tc.top'); if (!c) { then(); return; }
    var w = Math.max(window.innerWidth, 600);
    c.style.transition = 'transform .28s ease-in, opacity .28s';
    c.style.transform = dir === 'up' ? 'translateY(-120%) scale(.9)' : 'translateX(' + (dir === 'left' ? -w : w) + 'px) rotate(' + (dir === 'left' ? -18 : 18) + 'deg)';
    c.style.opacity = '0';
    setTimeout(then, 260);
  }
  function act(f){
    var r = D.list[deckIdx()]; if (!r) return;
    var c = $('deck').querySelector('.tc.top');
    if (c) c.classList.add(f === 'pass' ? 'nope' : 'like');
    var n = D.list.length, i = deckIdx(), nextRow = n > 1 ? D.list[(i + 1) % n].row : null;
    fly(f === 'pass' ? 'left' : 'up', function(){
      var old = r[f];
      D.out[r.row] = 1; D.row = nextRow; D.last = { row: r.row, f: f, old: old }; D.enter = true;
      var label = f === 'pass' ? '✕ Passed' : (f === 'jenni' ? '💜 Liked' : '💚 Liked');
      if (r[f] !== true) change(r, f, true, label); else render();
      toast(label, undo);
    });
  }
  function undo(){
    var L = D.last; if (!L) return;
    var r = rowById(L.row); D.last = null;
    delete D.out[L.row];
    if (r) { if (r[L.f] !== L.old) { r[L.f] = L.old; saveField(r, L.f, L.old); } D.row = r.row; }
    render();
  }
  function toMap(r){
    var b = document.querySelector('.bnav [data-tab-go="browse"]');
    if (b) b.click(); else document.querySelector('.tabs button[data-tab="browse"]').click();
    if (r) setTimeout(function(){ if (map) map.invalidateSize(); X.pick(r.row, 'list'); }, 260);
  }
  function deckInit(){
    $('cxMenu').addEventListener('click', function(e){ e.stopPropagation(); $('menuChip').click(); });
    $('cxFilter').addEventListener('click', function(){ $('fxOpen').click(); });
    $('cxPass').addEventListener('click', function(){ act('pass'); });
    $('cxWill').addEventListener('click', function(){ act('will'); });
    $('cxJenni').addEventListener('click', function(){ act('jenni'); });
    $('cxUndo').addEventListener('click', undo);
    $('cxMap').addEventListener('click', function(){ toMap(D.list[deckIdx()]); });
    $('cxPrev').addEventListener('click', function(){ slide(-1); });
    $('cxNext').addEventListener('click', function(){ slide(1); });
    $('deck').addEventListener('click', function(e){
      var b = e.target.closest('[data-cx]'); if (!b) return;
      if (b.dataset.cx === 'map') toMap(D.list[deckIdx()]);
      if (b.dataset.cx === 'mapall') toMap(null);
      if (b.dataset.cx === 'filters') $('fxOpen').click();
    });
    document.addEventListener('keydown', function(e){
      if ($('tab-cards').classList.contains('hidden') || !$('fx').hidden || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) return;
      if (e.key === 'ArrowRight') $('cxNext').click();
      else if (e.key === 'ArrowLeft') $('cxPrev').click();
    });
    // swipe: drag the top card sideways; let go past the line to move to the next (right) or previous (left) place
    var g = null;
    $('deck').addEventListener('pointerdown', function(e){
      var c = e.target.closest('.tc.top'); if (!c || sliding || e.target.closest('a,button') || e.button > 0) return;
      g = { x: e.clientX, y: e.clientY, t: Date.now(), c: c, axis: null, inc: null, dir: 0, lastX: e.clientX, lastT: Date.now(), vx: 0 };
    });
    window.addEventListener('pointermove', function(e){
      if (!g) return;
      var dx = e.clientX - g.x, dy = e.clientY - g.y, now = Date.now();
      if (!g.axis) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (g.axis === 'x') { g.c.setPointerCapture && g.c.setPointerCapture(e.pointerId); g.c.style.transition = 'none'; } }
      if (g.axis !== 'x') return;
      e.preventDefault();
      if (now > g.lastT) { g.vx = .7 * g.vx + .3 * ((e.clientX - g.lastX) / (now - g.lastT)); g.lastX = e.clientX; g.lastT = now; }
      g.dx = dx;
      var dir = dx < 0 ? 1 : -1;   // card pushed to the left = next place, to the right = previous
      if (D.list.length > 1 && dir !== g.dir) { g.dir = dir; g.inc = incoming(dir); g.inc.style.transition = 'none'; }
      place(g.c, g.inc, dx, dir);
    }, { passive: false });
    function end(e){
      if (!g) return;
      var s0 = g; g = null;
      if (s0.axis !== 'x') return;
      // Use the last real finger position: an interrupted touch (pointercancel) reports x = 0,
      // which used to look like a big swipe left and sent the deck backwards.
      var dx = e.type === 'pointercancel' ? (s0.dx || 0) : (e.clientX - s0.x);
      if (e.type !== 'pointercancel' && Math.abs(dx - (s0.dx || 0)) > 60) dx = s0.dx || 0;
      var flick = Math.abs(s0.vx) > .45 && (s0.vx > 0) === (dx > 0);
      if ((Math.abs(dx) > deckW() * .28 || flick) && D.list.length > 1 && s0.inc) slide(dx < 0 ? 1 : -1, s0.c, s0.inc);
      else settle(s0.c, s0.inc);
    }
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    // once a drag is clearly sideways, keep the phone from turning it into a scroll (which cancels the swipe)
    $('deck').addEventListener('touchmove', function(e){ if (g && g.axis === 'x' && e.cancelable) e.preventDefault(); }, { passive: false });
    renderDeck();
  }
  X.showItem = function(el){
    if (mobile() && X.sheet === 'peek') setSheet('half');
    var lc = $('listcol'), top = el.offsetTop - lc.offsetTop;
    var r = el.getBoundingClientRect(), c = lc.getBoundingClientRect();
    if (r.top >= c.top + 4 && r.bottom <= c.bottom - 90) return;
    lc.scrollTo({ top: Math.max(0, lc.scrollTop + r.top - c.top - 12), behavior: 'smooth' });
  };
  X.onLayout = function(){ if (mobile()) setSheet(X.sheet || 'half', true); else { var sh = $('sheet'); sh.style.transform = ''; } };
  return X;
})();
