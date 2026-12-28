/* Spending – Rocket Money–style tracker. Talks to its own private Google backend (APP_CONFIG.spending),
   which only answers signed-in household members (Firebase accounts). Nothing about your money is stored on this website. */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var API = (window.APP_CONFIG || {}).spending;
  var S = { data: null, mode: 'month', y: 0, m: 0, tab: 'overview' };
  var EMOJI = { Groceries:'🛒', Dining:'🍔', Shopping:'🛍️', Gas:'⛽', Transport:'🚗', Rent:'🏠', Utilities:'💡', 'Bills & phone':'📱', Subscriptions:'🔁',
    Entertainment:'🎬', Travel:'✈️', Health:'🩺', 'Personal care':'💈', Home:'🛠️', Pets:'🐾', Kids:'🧸', 'Gifts & giving':'🎁', Fees:'🏦', Loans:'💳',
    Insurance:'🛡️', Taxes:'🧾', Education:'🎓', Other:'•', Income:'💵', Transfers:'↔️' };
  var NOT_SPENDING = { Income: 1, Transfers: 1 };
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONTHS_L = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function store(k, v){ try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function money(n, cents){ n = Number(n) || 0; var s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }); return (n < 0 ? '−$' : '$') + s; }
  function toast(t){ var el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function(){ el.classList.remove('show'); }, 2600); }
  function me(){ return document.documentElement.classList.contains('jenni') ? 'jenni' : 'will'; }
  function ymd(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s){ var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }

  /* ---------- talking to the backend ---------- */
  // Every request carries a fresh Firebase ID token; the backend checks it with Google each time.
  function call(fn, args){
    return fetch(API, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args || [] }) })
      .then(function(r){ return r.json(); })
      .catch(function(){ throw new Error('Could not reach your Google backend. Check your connection.'); })
      .then(function(j){ if (j && j.ok) return j.result; throw new Error((j && j.error) || 'Something went wrong'); });
  }
  function authed(fn){
    var a = [].slice.call(arguments, 1);
    function go(force){ return FA.token(force).then(function(t){ return call(fn, [t].concat(a)); }); }
    return go(false).catch(function(err){
      if (err.message === 'SIGNEDOUT') return go(true);   // token may have just expired: refresh once
      throw err;
    }).catch(function(err){
      var m = err.message;
      if (m === 'SIGNEDOUT') { FA.signOut(); throw new Error('Please sign in again.'); }
      if (m === 'UNVERIFIED') { showView('verify'); throw new Error('Confirm your email first.'); }
      if (m.indexOf('NOACCESS:') === 0) { showView('noAccess', m.slice(9)); throw new Error('This account isn’t on the household list.'); }
      throw err;
    });
  }

  /* ---------- sign in ---------- */
  var mode = 'in';   // 'in' | 'up'
  function showView(v, email){
    S.data = null; document.body.classList.remove('unlocked');
    $('app').hidden = true; $('loading').hidden = true; $('lockView').hidden = false;
    $('authView').hidden = v !== 'auth'; $('verifyView').hidden = v !== 'verify'; $('noAccessView').hidden = v !== 'noAccess';
    var u = window.FA && FA.user && FA.user();
    if (v === 'verify') $('vEmail').textContent = u ? u.email : '';
    if (v === 'noAccess') $('naEmail').textContent = email || (u ? u.email : '');
    if (v === 'auth') setMode(mode);
  }
  function setMode(m){
    mode = m; var up = m === 'up';
    $('authTitle').textContent = up ? 'Create your account' : 'Sign in';
    $('authText').textContent = up ? 'Use your email and a strong password, or your Google account.' : 'Your finances are private. Sign in to see them.';
    $('aPass2wrap').hidden = !up; $('pwRules').hidden = !up; $('forgotBtn').hidden = up;
    $('aPass').autocomplete = up ? 'new-password' : 'current-password';
    $('lockGo').textContent = up ? 'Create account' : 'Sign in';
    $('modeBtn').textContent = up ? 'I already have an account' : 'Create an account';
    $('lockErr').textContent = ''; pwCheck();
  }
  function pwOk(){
    var p = $('aPass').value, e = $('aEmail').value.trim().toLowerCase(), name = e.split('@')[0];
    return { len: p.length >= 12, mix: /[a-z]/i.test(p) && /[^a-z]/i.test(p) && !(name.length > 3 && p.toLowerCase().indexOf(name) >= 0) && !/^(.)\1+$/.test(p), same: !!p && p === $('aPass2').value };
  }
  function pwCheck(){ var r = pwOk(); [].forEach.call($('pwRules').children, function(s){ s.classList.toggle('ok', !!r[s.dataset.r]); }); }
  ['aPass', 'aPass2', 'aEmail'].forEach(function(id){ $(id).addEventListener('input', function(){ $('lockErr').textContent = ''; pwCheck(); }); });
  $('modeBtn').onclick = function(){ setMode(mode === 'in' ? 'up' : 'in'); };
  function busy(btn, on){ btn.disabled = on; }
  $('authForm').addEventListener('submit', function(e){
    e.preventDefault();
    var email = $('aEmail').value.trim(), pw = $('aPass').value, err = $('lockErr');
    err.textContent = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Enter your email address.'; return; }
    if (!pw) { err.textContent = 'Enter your password.'; return; }
    if (mode === 'up') {
      var r = pwOk();
      if (!r.len) { err.textContent = 'Use at least 12 characters.'; return; }
      if (!r.mix) { err.textContent = 'Mix letters with a number or symbol, and don’t use your email in it.'; return; }
      if (!r.same) { err.textContent = 'The two passwords don’t match.'; return; }
    }
    busy($('lockGo'), true);
    (mode === 'up' ? FA.signUp(email, pw) : FA.signIn(email, pw))
      .then(function(){ $('aPass').value = $('aPass2').value = ''; })
      .catch(function(x){ err.textContent = x.message; })
      .then(function(){ busy($('lockGo'), false); });
  });
  $('googleBtn').onclick = function(){
    $('lockErr').textContent = ''; busy(this, true); var b = this;
    FA.google().catch(function(x){ $('lockErr').textContent = x.message; }).then(function(){ busy(b, false); });
  };
  $('forgotBtn').onclick = function(){
    var email = $('aEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('lockErr').textContent = 'Type your email above first, then tap Forgot password.'; $('aEmail').focus(); return; }
    FA.reset(email).then(function(){ $('lockErr').textContent = ''; toast('If that email has an account, a reset link is on its way.'); })
      .catch(function(x){ $('lockErr').textContent = x.message; });
  };
  $('vDone').onclick = function(){
    var b = this; busy(b, true); $('vErr').textContent = '';
    FA.reload().then(function(u){ if (u.emailVerified) start(u); else $('vErr').textContent = 'Not confirmed yet. Open the link in the email first.'; })
      .catch(function(x){ $('vErr').textContent = x.message; }).then(function(){ busy(b, false); });
  };
  $('vResend').onclick = function(){ FA.resend().then(function(){ toast('Sent. Check your inbox (and spam).'); }).catch(function(x){ $('vErr').textContent = x.message; }); };
  $('naRetry').onclick = function(){ var u = FA.user(); $('naErr').textContent = ''; if (u) start(u); };
  document.addEventListener('click', function(e){
    if (!e.target.closest('[data-signout]')) return;
    var ms = $('menuSheet'); if (ms) ms.hidden = true;
    FA.signOut().then(function(){ toast('Signed out'); });
  });
  // Signed in → check access with the backend → load.
  function start(u){
    if (!u) { S.data = null; mode = 'in'; return showView('auth'); }
    var google = (u.providerData || []).some(function(p){ return p.providerId === 'google.com'; });
    if (!u.emailVerified && !google) return showView('verify');
    $('lockView').hidden = true; $('loading').hidden = false;
    authed('whoAmI').then(function(w){
      if (!w.access) return showView('noAccess', w.email);
      return load().then(function(){ if (oauth && S.data) { oauth = false; openPlaid(store('plaid_update') || '', true); } });
    }).catch(function(err){ if (!$('lockView').hidden) return; $('loading').hidden = true; showView('auth'); $('lockErr').textContent = err.message; });
  }

  /* ---------- loading ---------- */
  function load(){
    $('loading').hidden = false;
    return authed('getData').then(function(d){
      S.data = d; $('loading').hidden = true; $('lockView').hidden = true; $('app').hidden = false; document.body.classList.add('unlocked');
      buildCats(); render();
    }).catch(function(err){ $('loading').hidden = true; toast(err.message); });
  }
  function tx(){   // rows → objects
    return (S.data ? S.data.tx : []).map(function(r){
      return { id: r[0], date: r[1], name: r[2], merchant: r[3], amount: r[4], category: r[5], account: r[6], source: r[7], who: r[8], note: r[9], pending: r[10], hidden: r[11] };
    });
  }

  /* ---------- periods ---------- */
  var now = new Date(); S.y = now.getFullYear(); S.m = now.getMonth();
  function inPeriod(t, y, m, mode){ var p = t.date.split('-'); return +p[0] === y && (mode === 'year' || +p[1] - 1 === m); }
  function periodLabel(){ return S.mode === 'year' ? String(S.y) : MONTHS_L[S.m] + ' ' + S.y; }
  function prevOf(y, m, mode){ return mode === 'year' ? [y - 1, m] : (m ? [y, m - 1] : [y - 1, 11]); }
  function totals(list){
    var spent = 0, income = 0, byCat = {};
    list.forEach(function(t){
      if (t.hidden) return;
      if (t.category === 'Income') { income -= t.amount; return; }
      if (NOT_SPENDING[t.category]) return;
      spent += t.amount; byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    });
    return { spent: spent, income: income, net: income - spent, byCat: byCat };
  }
  function step(dir){
    if (S.mode === 'year') S.y += dir;
    else { S.m += dir; if (S.m < 0) { S.m = 11; S.y--; } if (S.m > 11) { S.m = 0; S.y++; } }
    render();
  }
  $('pPrev').onclick = function(){ step(-1); };
  $('pNext').onclick = function(){ step(1); };
  $('modeSeg').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    S.mode = b.dataset.m; [].forEach.call(this.children, function(x){ x.classList.toggle('on', x === b); }); render();
  });

  /* ---------- overview ---------- */
  function delta(cur, prev, upIsGood){
    if (!prev) return '<span class="nt">—</span>';
    var p = Math.round((cur - prev) / Math.abs(prev) * 100), up = p > 0;
    var good = upIsGood ? up : !up;
    return '<span class="' + (p === 0 ? 'nt' : good ? 'up' : 'dn') + '">' + (up ? '↑' : p < 0 ? '↓' : '') + Math.abs(p) + '%</span> <span class="nt">vs ' + (S.mode === 'year' ? 'last year' : 'last month') + '</span>';
  }
  function stat(icon, label, value, d){
    return '<div class="stat"><div class="sh"><span class="ic">' + icon + '</span>' + label + '</div><div class="v">' + value + '</div><div class="d">' + (d || '') + '</div></div>';
  }
  var IC = {
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    inn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7 7 17M15 17H7V9"/></svg>',
    net: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16M7 15l3-4 3 2 4-6"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    bank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18L12 4zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/></svg>'
  };
  function renderOverview(){
    var all = tx(), cur = all.filter(function(t){ return inPeriod(t, S.y, S.m, S.mode); });
    var pv = prevOf(S.y, S.m, S.mode), prev = all.filter(function(t){ return inPeriod(t, pv[0], pv[1], S.mode); });
    var T = totals(cur), P = totals(prev), bills = detectBills();
    var billsMonth = bills.reduce(function(s, b){ return s + b.monthly; }, 0);
    $('pLbl').textContent = periodLabel();
    renderPace(all);
    $('ov').innerHTML = stat(IC.out, 'Spent', money(T.spent), delta(T.spent, P.spent, false)) +
      stat(IC.inn, 'Money in', money(T.income), delta(T.income, P.income, true)) +
      stat(IC.net, 'Left over', money(T.net), '<span class="nt">' + (T.income ? Math.round(T.net / T.income * 100) + '% of what came in' : 'add income to see this') + '</span>') +
      stat(IC.cal, 'Bills', money(S.mode === 'year' ? billsMonth * 12 : billsMonth), '<span class="nt">' + bills.length + ' repeating ' + (S.mode === 'year' ? '· per year' : '· per month') + '</span>');
    // bars: the 12 months of the year (year view) or the last 12 months (month view)
    var cols = [];
    if (S.mode === 'year') for (var i = 0; i < 12; i++) cols.push({ y: S.y, m: i, on: false });
    else for (var k = 11; k >= 0; k--) { var d = new Date(S.y, S.m - k, 1); cols.push({ y: d.getFullYear(), m: d.getMonth(), on: k === 0 }); }
    cols.forEach(function(c){ c.v = totals(all.filter(function(t){ return inPeriod(t, c.y, c.m, 'month'); })).spent; });
    $('chartTitle').firstChild.textContent = S.mode === 'year' ? 'Spending each month of ' + S.y : 'Last 12 months';
    var mx = Math.max.apply(null, cols.map(function(c){ return c.v; }).concat([1])), nice = niceMax(mx);
    var avg = cols.filter(function(c){ return c.v > 0; }), av = avg.length ? avg.reduce(function(s, c){ return s + c.v; }, 0) / avg.length : 0;
    $('chartSub').textContent = av ? 'avg ' + money(av) + '/mo' : '';
    $('bars').innerHTML = (av ? '<div class="grid" style="bottom:calc(26px + (100% - 48px) * ' + (av / nice).toFixed(4) + ')"><span>avg ' + money(av) + '</span></div>' : '') +
      cols.map(function(c){
        var h = c.v > 0 ? Math.max(2, c.v / nice * 100) : 0;
        return '<div class="b' + (c.on ? ' on' : '') + '" data-y="' + c.y + '" data-m="' + c.m + '" data-v="' + c.v + '"><i style="height:' + h + '%"></i>' +
          (c.on && c.v ? '<em style="bottom:calc(' + h + '% + 4px)">' + money(c.v) + '</em>' : '') + '<span>' + MONTHS[c.m].slice(0, S.mode === 'year' || window.innerWidth > 500 ? 3 : 1) + '</span></div>';
      }).join('');
    // pie: where the money went over the same months, by category
    var chart = store('spendChart_v1') === 'pie' ? 'pie' : 'bar';
    [].forEach.call($('chartTog').children, function(b){ b.classList.toggle('on', b.dataset.c === chart); });
    $('bars').hidden = chart === 'pie'; $('pie').hidden = chart !== 'pie';
    if (chart === 'pie') {
      var win = all.filter(function(t){ return cols.some(function(c){ return inPeriod(t, c.y, c.m, 'month'); }); });
      var W = totals(win), tot = W.spent;
      $('chartSub').textContent = tot ? money(tot) + ' total' : '';
      drawPie(W.byCat, tot);
    }
    // categories
    var cats = Object.keys(T.byCat).filter(function(c){ return T.byCat[c] > 0.5; }).sort(function(a, b){ return T.byCat[b] - T.byCat[a]; });
    $('catSub').textContent = periodLabel();
    $('cats').innerHTML = cats.length ? cats.map(function(c){
      var v = T.byCat[c], p = T.spent > 0 ? v / T.spent * 100 : 0, top = T.byCat[cats[0]];
      return '<div class="cat" data-cat="' + esc(c) + '"><span class="em">' + (EMOJI[c] || '•') + '</span><span class="nm">' + esc(c) + '<span class="pct">' + Math.round(p) + '%</span></span><span class="amt">' + money(v) + '</span>' +
        '<span class="track"><i style="width:' + (v / top * 100).toFixed(1) + '%"></i></span></div>';
    }).join('') : '<div class="empty"><b>No spending yet</b>for ' + esc(periodLabel()) + '</div>';
    // coming up
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var soon = bills.filter(function(b){ return b.daysUntil >= 0 && b.daysUntil <= 14; }).sort(function(a, b){ return a.daysUntil - b.daysUntil; });
    $('soon').innerHTML = soon.length ? soon.map(billRow).join('') : '<div class="empty" style="padding:14px">Nothing due in the next two weeks.</div>';
    $('startCard').hidden = all.length > 0;
  }

  /* ---------- month pace (Rocket Money style) ---------- */
  function spendOf(t){ return !t.hidden && !NOT_SPENDING[t.category] && t.category !== 'Income' ? t.amount : 0; }
  function cumulative(all, y, m, upto){
    var days = new Date(y, m + 1, 0).getDate(), daily = new Array(days + 1).fill(0);
    all.forEach(function(t){ var p = t.date.split('-'); if (+p[0] === y && +p[1] - 1 === m) daily[+p[2]] += spendOf(t); });
    var out = [0], run = 0;
    for (var d = 1; d <= Math.min(days, upto || days); d++) { run += daily[d]; out.push(run); }
    return { pts: out, days: days };
  }
  function renderPace(all){
    var card = $('paceCard');
    if (S.mode !== 'month' || !all.length) { card.hidden = true; return; }
    card.hidden = false;
    var today = new Date(), isNow = S.y === today.getFullYear() && S.m === today.getMonth();
    var future = new Date(S.y, S.m, 1) > today;
    var cur = cumulative(all, S.y, S.m, isNow ? today.getDate() : (future ? 0 : null));
    var pv = prevOf(S.y, S.m, 'month'), prev = cumulative(all, pv[0], pv[1]);
    var nowVal = cur.pts[cur.pts.length - 1], dayN = cur.pts.length - 1;
    var prevSame = prev.pts[Math.min(dayN, prev.pts.length - 1)] || 0;
    var budget = (Array.isArray(S.data.budgets) ? S.data.budgets : []).reduce(function(t, b){ return t + (Number(b.limit) || 0); }, 0);
    $('paceLbl').textContent = isNow ? 'Spent so far this month' : 'Spent in ' + MONTHS_L[S.m];
    $('paceNum').textContent = money(nowVal);
    var diff = nowVal - prevSame, cmp = $('paceCmp');
    cmp.className = 'paceCmp ' + (diff > 0 ? 'up' : 'dn');
    cmp.innerHTML = prev.pts[prev.pts.length - 1] > 0 && dayN > 0
      ? '<span class="arr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + (diff > 0 ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6') + '"/></svg></span><span><b>' + money(Math.abs(diff)) + '</b> ' + (diff > 0 ? 'above' : 'below') + ' ' + MONTHS_L[pv[1]] + (isNow ? ' by this day' : '') + '</span>'
      : '';
    // chart
    var W = 340, H = 160, days = Math.max(cur.days, prev.days);
    var top = Math.max(nowVal, prev.pts[prev.pts.length - 1], budget, 1) * 1.12;
    var X = function(d){ return (d / days) * W; }, Y = function(v){ return H - (v / top) * H; };
    var line = function(pts){ return pts.map(function(v, d){ return (d ? 'L' : 'M') + X(d).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(' '); };
    var prevPath = line(prev.pts), area = prevPath + ' L' + X(prev.pts.length - 1).toFixed(1) + ' ' + H + ' L0 ' + H + ' Z';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-label="Spending this month compared with last month">' +
      '<path class="prev" d="' + area + '"/><path class="prevLine" d="' + prevPath + '" vector-effect="non-scaling-stroke"/>' +
      (budget ? '<line class="bud" x1="0" x2="' + W + '" y1="' + Y(budget).toFixed(1) + '" y2="' + Y(budget).toFixed(1) + '" vector-effect="non-scaling-stroke"/>' : '') +
      (dayN ? '<path class="now" d="' + line(cur.pts) + '" vector-effect="non-scaling-stroke"/>' : '') + '</svg>';
    var dotX = X(dayN) / W * 100, dotY = Y(nowVal) / H * 100;
    $('paceChart').innerHTML = svg +
      (budget ? '<div class="budLbl" style="top:' + (Y(budget) / H * 100).toFixed(1) + '%">BUDGET ' + money(budget) + '</div>' : '') +
      (dayN ? '<svg style="position:absolute;left:calc(' + dotX.toFixed(2) + '% - 9px);top:calc(' + dotY.toFixed(2) + '% - 9px);width:18px;height:18px" viewBox="0 0 18 18"><circle class="dot" cx="9" cy="9" r="6.5"/></svg>' : '') +
      '<span class="xl" style="left:0">' + MONTHS[S.m] + ' 1</span><span class="xl" style="right:0">' + MONTHS[S.m] + ' ' + cur.days + '</span><div class="paceTip" id="paceTip"></div>';
    $('paceLegend').innerHTML = '<span><i></i>' + MONTHS_L[S.m] + '</span><span><i class="p"></i>' + MONTHS_L[pv[1]] + '</span>' + (budget ? '<span><i class="b"></i>Total budget</span>' : '<span>Set budgets to see your budget line</span>');
    var ch = $('paceChart');
    ch.onmousemove = ch.ontouchmove = function(e){
      var pt = e.touches ? e.touches[0] : e, r = ch.getBoundingClientRect(), d = Math.max(1, Math.min(days, Math.round((pt.clientX - r.left) / r.width * days)));
      var a = cur.pts[d], b = prev.pts[d], tip = $('paceTip');
      tip.innerHTML = MONTHS[S.m] + ' ' + d + ': ' + (a != null ? money(a) : '—') + (b != null ? ' · ' + MONTHS[pv[1]] + ' ' + money(b) : '');
      tip.style.left = (d / days * 100) + '%'; tip.style.top = (Y(a != null ? a : b || 0) / H * 100) + '%'; tip.style.opacity = 1;
    };
    ch.onmouseleave = ch.ontouchend = function(){ var t = $('paceTip'); if (t) t.style.opacity = 0; };
    renderPayday(all);
  }

  /* ---------- payday: find paychecks and their pattern ---------- */
  function paychecks(all){
    var groups = {}, since = new Date(today0().getFullYear(), today0().getMonth() - 6, 1);
    all.forEach(function(t){
      if (t.hidden || t.category !== 'Income' || t.amount >= 0 || t.pending) return;
      if (parse(t.date) < since) return;
      var k = mkey(t.merchant || t.name); if (!k) return;
      (groups[k] = groups[k] || []).push(t);
    });
    var out = [];
    Object.keys(groups).forEach(function(k){
      var g = groups[k].sort(function(a, b){ return a.date < b.date ? -1 : 1; });
      var pts = []; g.forEach(function(t){ var d = parse(t.date); if (pts.length && (d - pts[pts.length - 1].d) / 864e5 < 4) pts[pts.length - 1].a += -t.amount; else pts.push({ d: d, a: -t.amount, t: t }); });
      if (pts.length < 2) return;
      var gaps = []; for (var i = 1; i < pts.length; i++) gaps.push(Math.round((pts[i].d - pts[i - 1].d) / 864e5));
      var sorted = gaps.slice().sort(function(a, b){ return a - b; }), gap = sorted[Math.floor(sorted.length / 2)];
      var amts = pts.map(function(p){ return p.a; }).sort(function(a, b){ return a - b; }), amt = amts[Math.floor(amts.length / 2)];
      if (amt < 100) return;   // small refunds and interest aren't paychecks
      var last = pts[pts.length - 1], kind, next;
      var doms = pts.map(function(p){ return p.d.getDate(); });
      if (gap >= 6 && gap <= 8) { kind = 'Weekly'; next = stepUntil(last.d, 7); }
      else if (gap >= 13 && gap <= 15 && gaps.every(function(x){ return x >= 12 && x <= 16; })) { kind = 'Every 2 weeks'; next = stepUntil(last.d, 14); }
      else if (gap >= 12 && gap <= 18) { kind = 'Twice a month'; next = semiMonthly(doms); }
      else if (gap >= 27 && gap <= 33) { kind = 'Monthly'; next = monthly(doms[doms.length - 1]); }
      else return;
      if ((today0() - last.d) / 864e5 > (kind === 'Monthly' ? 45 : 30)) return;   // stopped coming in
      out.push({ name: last.t.merchant || last.t.name, who: last.t.who, kind: kind, doms: doms, amount: amt, next: next, last: last.d, count: pts.length });
    });
    return out.sort(function(a, b){ return a.next - b.next; });
  }
  function today0(){ var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function stepUntil(from, step){ var d = new Date(from); while (d <= today0()) d.setDate(d.getDate() + step); return d; }
  function bizDay(d){ var x = new Date(d); if (x.getDay() === 6) x.setDate(x.getDate() - 1); else if (x.getDay() === 0) x.setDate(x.getDate() - 2); return x; }   // paid the Friday before a weekend
  function monthly(dom, after){
    var t = after || today0();
    for (var k = 0; k < 3; k++) { var y = t.getFullYear(), m = t.getMonth() + k, dim = new Date(y, m + 1, 0).getDate(); var d = bizDay(new Date(y, m, Math.min(dom, dim))); if (d > t) return d; }
    return null;
  }
  function semiMonthly(doms, after){
    // usual pay days, e.g. the 15th and the last day of the month (weekend paydays move to Friday)
    var early = doms.filter(function(d){ return d <= 16; }), late = doms.filter(function(d){ return d > 16; });
    var med = function(a){ a = a.slice().sort(function(x, y){ return x - y; }); return a[Math.floor(a.length / 2)]; };
    var d1 = early.length ? med(early) : 15, d2 = late.length ? med(late) : 31;
    if (d1 >= 13 && d1 <= 15 && early.length) d1 = Math.max.apply(null, early.filter(function(d){ return d >= 13; }).concat([d1]));
    if (late.length && Math.max.apply(null, late) >= 28) d2 = 31;
    var t = after || today0(), best = null;
    for (var k = 0; k < 3 && !best; k++) [d1, d2].forEach(function(dom){
      var y = t.getFullYear(), m = t.getMonth() + k, dim = new Date(y, m + 1, 0).getDate(), d = bizDay(new Date(y, m, Math.min(dom, dim)));
      if (d > t && (!best || d < best)) best = d;
    });
    return best;
  }
  function renderPayday(all){
    var row = $('payRow'), more = $('payMore'), list = paychecks(all).filter(function(p){ return p.next; });
    row.hidden = !list.length; if (!list.length) { more.hidden = true; return; }
    var p = list[0], days = Math.round((p.next - today0()) / 864e5);
    $('payTitle').textContent = days <= 0 ? 'Payday is today' : days === 1 ? 'Payday tomorrow' : 'Payday in ' + days + ' days';
    $('paySub').textContent = p.next.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + p.name + ' · about ' + money(p.amount);
    more.innerHTML = 'Worked out from the pattern of your past paychecks, so treat dates as estimates. Paydays that land on a weekend are shown on the Friday before.' +
      list.map(function(x){ return '<div><b>' + esc(x.name) + '</b><span>' + x.kind.toLowerCase() + ' · about ' + money(x.amount) + ' · next ' + x.next.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</span></div>'; }).join('');
  }
  $('payInfoBtn').onclick = function(){ var m = $('payMore'); m.hidden = !m.hidden; this.setAttribute('aria-expanded', String(!m.hidden)); };

  var PIE_COLORS = ['#2f9e6e', '#4f7fe0', '#e39b2d', '#d1557a', '#8b62d6', '#2aa7b8', '#b8743c'], PIE_OTHER = '#8e9196';
  // a thin ring of squared-off segments with softly rounded corners and small gaps
  function ringPaths(top, shown){
    var C = 120, Ro = 108, Ri = 89, K = 5, g = K / 2 + 2.6, a = -Math.PI / 2, paths = '';
    var pt = function(rad, ang){ return (C + rad * Math.cos(ang)).toFixed(2) + ' ' + (C + rad * Math.sin(ang)).toFixed(2); };
    top.forEach(function(p, i){
      var frac = p.v / shown, b = a + frac * 2 * Math.PI, mid = (a + b) / 2;
      var o0 = a + g / Ro, o1 = b - g / Ro, i0 = a + g / Ri, i1 = b - g / Ri;
      if (top.length === 1) { o0 = i0 = -Math.PI / 2; o1 = i1 = o0 + 2 * Math.PI - 0.0001; }
      if (i1 <= i0) { o0 = i0 = mid - 0.004; o1 = i1 = mid + 0.004; }
      var big = o1 - o0 > Math.PI ? 1 : 0;
      var d = 'M' + pt(Ro, o0) + ' A' + Ro + ' ' + Ro + ' 0 ' + big + ' 1 ' + pt(Ro, o1) + ' L' + pt(Ri, i1) + ' A' + Ri + ' ' + Ri + ' 0 ' + big + ' 0 ' + pt(Ri, i0) + ' Z';
      paths += '<path class="slice" data-i="' + i + '" fill="' + p.color + '" stroke="' + p.color + '" stroke-width="' + K + '" stroke-linejoin="round" style="--dx:' + (6 * Math.cos(mid)).toFixed(1) + 'px;--dy:' + (6 * Math.sin(mid)).toFixed(1) + 'px" d="' + d + '"/>';
      a = b;
    });
    return paths;
  }
  function drawPie(byCat, tot){
    var box = $('pie');
    if (!tot) { box.innerHTML = '<div class="empty"><b>No spending yet</b>in these months</div>'; return; }
    var list = Object.keys(byCat).filter(function(c){ return byCat[c] > 0.5; }).sort(function(a, b){ return byCat[b] - byCat[a]; });
    var top = list.slice(0, 7).map(function(c, i){ return { name: c, v: byCat[c], color: PIE_COLORS[i] }; });
    var rest = list.slice(7).reduce(function(s, c){ return s + byCat[c]; }, 0);
    if (rest > 0.5) top.push({ name: 'Everything else', v: rest, color: PIE_OTHER });
    // size sections from what's shown: a category with more refunds than spending lowers the total and would push the ring past a full circle
    var shown = top.reduce(function(t, p){ return t + p.v; }, 0) || 1;
    var paths = ringPaths(top, shown);
    box.innerHTML = '<div class="pieWrap"><div class="pieBox" id="pieBox"><svg viewBox="0 0 240 240" role="img" aria-label="Pie chart of spending by category">' + paths + '</svg>' +
      '<div class="pieMid"><b id="pieNum">' + money(tot) + '</b><span id="pieLbl">spent</span></div></div>' +
      '<div class="pieLeg">' + top.map(function(p, i){
        return '<div data-i="' + i + '"><i style="background:' + p.color + '"></i><span>' + (EMOJI[p.name] ? EMOJI[p.name] + ' ' : '') + esc(p.name) + '</span><b>' + money(p.v) + '</b><small>' + Math.round(p.v / shown * 100) + '%</small></div>';
      }).join('') + '</div></div>';
    var pb = $('pieBox');
    function focus(i){
      pb.classList.toggle('hovering', i != null);
      box.querySelectorAll('.slice').forEach(function(s){ s.classList.toggle('active', s.dataset.i == i); });
      box.querySelectorAll('.pieLeg div').forEach(function(d){ d.classList.toggle('active', d.dataset.i == i); });
      $('pieNum').textContent = i == null ? money(tot) : money(top[i].v);
      $('pieLbl').textContent = i == null ? 'spent' : top[i].name + ' · ' + Math.round(top[i].v / shown * 100) + '%';
    }
    box.addEventListener('mouseover', function(e){ var t = e.target.closest('[data-i]'); if (t) focus(t.dataset.i); });
    box.addEventListener('mouseleave', function(){ focus(null); });
    box.addEventListener('click', function(e){
      var t = e.target.closest('[data-i]'); if (!t) { focus(null); return; }
      var p = top[t.dataset.i];
      if (t.tagName === 'DIV' && p.name !== 'Everything else') { $('fCat').value = p.name; $('fPeriod').value = 'all'; go('activity'); return; }
      focus(t.dataset.i);
    });
  }
  $('chartTog').addEventListener('click', function(e){ var b = e.target.closest('[data-c]'); if (!b) return; store('spendChart_v1', b.dataset.c); render(); });
  function niceMax(v){ var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  // bar hover / tap
  var tip = $('tip');
  $('bars').addEventListener('mousemove', function(e){
    var b = e.target.closest('.b'); if (!b) { tip.style.opacity = 0; return; }
    tip.textContent = MONTHS_L[+b.dataset.m] + ' ' + b.dataset.y + ': ' + money(+b.dataset.v) + ' spent';
    tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 12) + 'px'; tip.style.top = (e.clientY - 40) + 'px'; tip.style.opacity = 1;
  });
  $('bars').addEventListener('mouseleave', function(){ tip.style.opacity = 0; });
  $('bars').addEventListener('click', function(e){ var b = e.target.closest('.b'); if (!b) return; S.mode = 'month'; S.y = +b.dataset.y; S.m = +b.dataset.m; $('modeSeg').children[0].classList.add('on'); $('modeSeg').children[1].classList.remove('on'); render(); });
  $('cats').addEventListener('click', function(e){
    var c = e.target.closest('.cat'); if (!c) return;
    $('fCat').value = c.dataset.cat; $('fPeriod').value = S.mode === 'year' ? 'year' : 'month'; go('activity');
  });

  /* ---------- activity ---------- */
  function buildCats(){
    var cats = S.data.categories;
    $('fCat').innerHTML = '<option value="">All categories</option>' + cats.map(function(c){ return '<option>' + esc(c) + '</option>'; }).join('');
    $('tCat').innerHTML = cats.map(function(c){ return '<option>' + esc(c) + '</option>'; }).join('');
  }
  function acctName(id){ var a = (S.data.accounts || []).find(function(x){ return x.id === id; }); return a ? a.name + (a.mask ? ' ••' + a.mask : '') : ''; }
  function renderActivity(){
    var q = $('q').value.trim().toLowerCase(), per = $('fPeriod').value, cat = $('fCat').value, who = $('fWho').value, showHid = $('fHidden').checked;
    var cutoff = per === '3m' ? new Date(now.getFullYear(), now.getMonth() - 2, 1) : null;
    var list = tx().filter(function(t){
      if (!showHid && t.hidden) return false;
      if (per === 'month' && !inPeriod(t, S.y, S.m, S.mode)) return false;
      if (per === 'year' && !inPeriod(t, S.y, 0, 'year')) return false;
      if (cutoff && parse(t.date) < cutoff) return false;
      if (cat && t.category !== cat) return false;
      if (who === 'shared' ? t.who : who && t.who !== who) return false;
      if (q && (t.name + ' ' + t.merchant + ' ' + t.note + ' ' + t.category + ' ' + Math.abs(t.amount).toFixed(2)).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function(a, b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    $('fPeriod').options[0].text = periodLabel();
    if (!list.length) { $('txList').innerHTML = '<div class="empty"><b>Nothing here</b>Try a different search or period, or add something with +.</div>'; return; }
    var out = [], day = '', shown = list.slice(0, 400);
    shown.forEach(function(t){
      if (t.date !== day) {
        day = t.date;
        var dayTotal = list.filter(function(x){ return x.date === day && !x.hidden && !NOT_SPENDING[x.category]; }).reduce(function(s, x){ return s + x.amount; }, 0);
        var d = parse(day);
        out.push('<div class="day"><span>' + d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined }) + '</span><span>' + (dayTotal ? money(dayTotal, true) : '') + '</span></div>');
      }
      var inn = t.amount < 0;
      out.push('<div class="tx' + (t.hidden ? ' hid' : '') + '" data-id="' + esc(t.id) + '"><span class="em">' + (EMOJI[t.category] || '•') + (t.who ? '<i class="who ' + t.who + '"></i>' : '') + '</span>' +
        '<span class="tx1"><div class="nm">' + esc(t.merchant || t.name) + (t.pending ? '<span class="tag">Pending</span>' : '') + (t.source === 'manual' ? '<span class="tag">By hand</span>' : '') + '</div>' +
        '<div class="tsub">' + esc(t.category) + (acctName(t.account) ? ' · ' + esc(acctName(t.account)) : '') + (t.note ? ' · ' + esc(t.note) : '') + '</div></span>' +
        '<span class="amt' + (inn ? ' in' : '') + '">' + (inn ? '+' + money(-t.amount, true) : money(t.amount, true)) + '</span></div>');
    });
    if (list.length > shown.length) out.push('<div class="empty" style="padding:14px">Showing the newest 400. Search or pick a period to narrow it down.</div>');
    $('txList').innerHTML = out.join('');
  }
  ['q', 'fPeriod', 'fCat', 'fWho', 'fHidden'].forEach(function(id){ $(id).addEventListener(id === 'q' ? 'input' : 'change', renderActivity); });
  $('txList').addEventListener('click', function(e){ var r = e.target.closest('.tx'); if (r) openTx(r.dataset.id); });

  /* ---------- add / edit ---------- */
  var editing = null, dir = 'out';
  function setDir(d){ dir = d; [].forEach.call($('dirSeg').children, function(b){ b.classList.toggle('on', b.dataset.d === d); }); }
  $('dirSeg').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b || (editing && editing.source !== 'manual')) return; setDir(b.dataset.d); if (b.dataset.d === 'in' && !editing) $('tCat').value = 'Income'; });
  function openTx(id){
    var t = id ? tx().find(function(x){ return x.id === id; }) : null;
    editing = t;
    var manual = !t || t.source === 'manual';
    $('txTitle').textContent = !t ? 'Add by hand' : manual ? 'Edit' : (t.merchant || t.name);
    setDir(t && t.amount < 0 ? 'in' : 'out');
    $('tAmt').value = t ? Math.abs(t.amount).toFixed(2) : ''; $('tAmt').disabled = !manual;
    $('tName').value = t ? (t.merchant || t.name) : ''; $('tName').disabled = !manual;
    $('tCat').value = t ? t.category : 'Other';
    $('tDate').value = t ? t.date : ymd(new Date()); $('tDate').disabled = !manual;
    $('tWho').value = t ? t.who : ''; $('tNote').value = t ? t.note : '';
    $('tHide').checked = !!(t && t.hidden); $('hideWrap').hidden = !t;
    $('rememberWrap').hidden = !t || manual; $('rememberTxt').textContent = 'Always use this category for ' + (t ? (t.merchant || t.name) : 'this merchant');
    $('tDelete').hidden = !t || !manual; $('tBankNote').hidden = manual;
    $('txModal').hidden = false;
    if (!t) setTimeout(function(){ $('tAmt').focus(); }, 60);
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-add]')) openTx(null);
    var g = e.target.closest('[data-go]'); if (g) go(g.dataset.go);
    if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) { $('txModal').hidden = true; $('acModal').hidden = true; }
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { $('txModal').hidden = true; $('acModal').hidden = true; } });
  $('txForm').addEventListener('submit', function(e){
    e.preventDefault();
    var amt = Math.abs(parseFloat(String($('tAmt').value).replace(/[$,\s]/g, '')) || 0) * (dir === 'in' ? -1 : 1);
    var fields = { category: $('tCat').value, who: $('tWho').value, note: $('tNote').value.trim() };
    if (!editing) {
      if (!amt) { toast('Enter an amount'); return; }
      if (!$('tName').value.trim()) { toast('Say what it was'); return; }
      var t = { date: $('tDate').value, name: $('tName').value.trim(), amount: amt, category: fields.category, who: fields.who, note: fields.note };
      $('tSave').disabled = true;
      authed('addTransaction', t).then(function(r){
        S.data.tx.push([r.id, t.date, t.name, t.name, t.amount, t.category, '', 'manual', t.who, t.note, false, false]);
        $('txModal').hidden = true; render(); toast('Added');
      }).catch(function(err){ toast(err.message); }).then(function(){ $('tSave').disabled = false; });
      return;
    }
    fields.hidden = $('tHide').checked;
    if (editing.source === 'manual') { fields.name = $('tName').value.trim(); fields.amount = amt; fields.date = $('tDate').value; }
    var remember = !$('rememberWrap').hidden && $('tRemember').checked && fields.category !== editing.category;
    var row = S.data.tx.find(function(r){ return r[0] === editing.id; });
    $('tSave').disabled = true;
    authed('updateTransaction', editing.id, fields, remember).then(function(res){
      if (row) { row[5] = fields.category; row[8] = fields.who; row[9] = fields.note; row[11] = fields.hidden; if ('name' in fields) { row[2] = row[3] = fields.name; row[4] = fields.amount; row[1] = fields.date; } }
      if (remember) { var key = String(editing.merchant || '').toLowerCase(); S.data.tx.forEach(function(r){ if (r[7] !== 'manual' && String(r[3]).toLowerCase() === key) r[5] = fields.category; }); }
      $('txModal').hidden = true; render(); toast(res.alsoChanged ? 'Saved · updated ' + res.alsoChanged + ' more' : 'Saved');
    }).catch(function(err){ toast(err.message); }).then(function(){ $('tSave').disabled = false; });
  });
  $('tDelete').addEventListener('click', function(){
    if (!editing || !confirm('Delete this transaction? This can’t be undone.')) return;
    authed('deleteTransaction', editing.id).then(function(){
      S.data.tx = S.data.tx.filter(function(r){ return r[0] !== editing.id; }); $('txModal').hidden = true; render(); toast('Deleted');
    }).catch(function(err){ toast(err.message); });
  });

  /* ---------- budgets ---------- */
  var DEFAULT_BUDGET_CATS = ['Groceries', 'Dining', 'Shopping', 'Gas', 'Entertainment', 'Subscriptions', 'Personal care', 'Home'];
  function avgByCat(months){
    var out = {}, all = tx();
    for (var k = 1; k <= months; k++) {
      var d = new Date(now.getFullYear(), now.getMonth() - k, 1), T = totals(all.filter(function(t){ return inPeriod(t, d.getFullYear(), d.getMonth(), 'month'); }));
      Object.keys(T.byCat).forEach(function(c){ out[c] = (out[c] || 0) + T.byCat[c] / months; });
    }
    return out;
  }
  function renderBudgets(){
    var my = S.mode === 'year' ? [now.getFullYear(), now.getMonth()] : [S.y, S.m];
    $('bLbl').textContent = MONTHS_L[my[1]] + ' ' + my[0];
    var T = totals(tx().filter(function(t){ return inPeriod(t, my[0], my[1], 'month'); }));
    var bud = S.data.budgets || [];
    var d = new Date(), isNow = my[0] === d.getFullYear() && my[1] === d.getMonth();
    var daysIn = new Date(my[0], my[1] + 1, 0).getDate(), dayNow = isNow ? d.getDate() : daysIn;
    if (!bud.length) {
      $('bTotal').innerHTML = '<h3>No budgets yet</h3><p class="muted" style="margin:0 0 12px">Set a monthly limit for the categories you care about, like groceries or dining out.</p><button class="btn primary" id="bStart">Set up budgets</button>';
      $('bList').hidden = true; $('bStart').onclick = openBudgetEditor; return;
    }
    $('bList').hidden = false;
    var lim = bud.reduce(function(s, b){ return s + b.limit; }, 0), sp = bud.reduce(function(s, b){ return s + Math.max(0, T.byCat[b.category] || 0); }, 0);
    var pct = lim ? sp / lim : 0, pace = dayNow / daysIn;
    $('bTotal').innerHTML = '<div class="row" style="align-items:baseline"><span class="big">' + money(lim - sp) + '</span><span class="muted">' + (lim - sp >= 0 ? 'left of ' : 'over ') + money(lim) + '</span></div>' +
      '<div class="bud ' + (pct > 1 ? 'over' : pct > pace + .1 ? 'near' : '') + '" style="border:0;padding:6px 0 0"><div class="track"><i style="width:' + Math.min(100, pct * 100).toFixed(1) + '%"></i></div>' +
      '<div class="note">' + money(sp) + ' spent in budgeted categories' + (isNow ? ' · ' + (daysIn - dayNow) + ' days left in the month' : '') + '</div></div>';
    var rows = bud.slice().sort(function(a, b){ return (T.byCat[b.category] || 0) / b.limit - (T.byCat[a.category] || 0) / a.limit; }).map(function(b){
      var s = Math.max(0, T.byCat[b.category] || 0), p = s / b.limit, cls = p > 1 ? 'over' : (p > pace + .1 || p >= .9) ? 'near' : '';
      return '<div class="bud ' + cls + '"><div class="top"><span>' + (EMOJI[b.category] || '') + '</span><b>' + esc(b.category) + '</b><span class="r"><strong>' + money(s) + '</strong> of ' + money(b.limit) + '</span></div>' +
        '<div class="track"><i style="width:' + Math.min(100, p * 100).toFixed(1) + '%"></i></div>' +
        '<div class="note">' + (p > 1 ? 'Over by ' + money(s - b.limit) : money(b.limit - s) + ' left') + (cls === 'near' && p <= 1 ? ' · spending faster than the month' : '') + '</div></div>';
    });
    var extra = Object.keys(T.byCat).filter(function(c){ return T.byCat[c] > 0.5 && !bud.some(function(b){ return b.category === c; }); }).sort(function(a, b){ return T.byCat[b] - T.byCat[a]; });
    $('bList').innerHTML = '<h3>By category</h3>' + rows.join('') +
      (extra.length ? '<h3 style="margin-top:18px">No budget set<small>this month</small></h3>' + extra.map(function(c){ return '<div class="bud"><div class="top"><span>' + (EMOJI[c] || '') + '</span><b>' + esc(c) + '</b><span class="r"><strong>' + money(T.byCat[c]) + '</strong></span></div></div>'; }).join('') : '');
  }
  function openBudgetEditor(){
    var cur = {}; (S.data.budgets || []).forEach(function(b){ cur[b.category] = b.limit; });
    var list = S.data.categories.filter(function(c){ return !NOT_SPENDING[c]; });
    $('bInputs').innerHTML = list.map(function(c){ return '<label for="bi_' + c.replace(/\W/g, '') + '">' + (EMOJI[c] || '') + ' ' + esc(c) + '</label><input id="bi_' + c.replace(/\W/g, '') + '" data-cat="' + esc(c) + '" inputmode="numeric" placeholder="—" value="' + (cur[c] || '') + '">'; }).join('');
    $('bEditor').hidden = false; $('bEditor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('bEdit').onclick = openBudgetEditor;
  $('bAvg').onclick = function(){
    var avg = avgByCat(3);
    [].forEach.call($('bInputs').querySelectorAll('input'), function(i){ var v = avg[i.dataset.cat]; if (v > 5 && !i.value) i.value = Math.ceil(v / 10) * 10; });
    toast('Filled in from the last 3 months');
  };
  $('bSave').onclick = function(){
    var list = [].map.call($('bInputs').querySelectorAll('input'), function(i){ return { category: i.dataset.cat, limit: parseFloat(String(i.value).replace(/[$,]/g, '')) || 0 }; }).filter(function(b){ return b.limit > 0; });
    authed('saveBudgets', list).then(function(){ S.data.budgets = list; $('bEditor').hidden = true; render(); toast('Budgets saved'); }).catch(function(err){ toast(err.message); });
  };

  /* ---------- bills (repeating charges) ---------- */
  function mkey(s){ return String(s || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' '); }
  function detectBills(){
    var dismissed = JSON.parse(store('bills_hidden_v1') || '{}');
    var groups = {}, since = new Date(now.getFullYear() - 1, now.getMonth() - 1, 1);
    tx().forEach(function(t){
      if (t.hidden || t.amount <= 0 || NOT_SPENDING[t.category] || t.pending) return;
      if (parse(t.date) < since) return;
      var k = mkey(t.merchant || t.name); if (!k) return;
      (groups[k] = groups[k] || []).push(t);
    });
    var out = [], today = new Date(); today.setHours(0, 0, 0, 0);
    Object.keys(groups).forEach(function(k){
      if (dismissed[k]) return;
      var g = groups[k].sort(function(a, b){ return a.date < b.date ? -1 : 1; });
      // one charge per period: merge charges within 3 days
      var pts = []; g.forEach(function(t){ var d = parse(t.date); if (pts.length && (d - pts[pts.length - 1].d) / 864e5 < 4) pts[pts.length - 1].a += t.amount; else pts.push({ d: d, a: t.amount, t: t }); });
      if (pts.length < 2) return;
      var gaps = []; for (var i = 1; i < pts.length; i++) gaps.push((pts[i].d - pts[i - 1].d) / 864e5);
      gaps.sort(function(a, b){ return a - b; });
      var gap = gaps[Math.floor(gaps.length / 2)];
      var kind = gap >= 6 && gap <= 8 ? ['Weekly', 7, 4.33] : gap >= 13 && gap <= 16 ? ['Every 2 weeks', 14, 2.17] : gap >= 26 && gap <= 35 ? ['Monthly', 30.4, 1] : gap >= 85 && gap <= 97 ? ['Every 3 months', 91, 1 / 3] : gap >= 350 && gap <= 380 ? ['Yearly', 365, 1 / 12] : null;
      if (!kind) return;
      var need = kind[1] >= 300 ? 2 : kind[1] >= 80 ? 2 : 3;
      if (pts.length < need) return;
      var amts = pts.map(function(p){ return p.a; }).sort(function(a, b){ return a - b; }), med = amts[Math.floor(amts.length / 2)];
      var steady = pts.slice(-4).every(function(p){ return Math.abs(p.a - med) <= Math.max(3, med * .25); });
      var last = pts[pts.length - 1];
      if (!steady && last.t.category !== 'Subscriptions') return;
      var lateBy = (today - last.d) / 864e5 - kind[1];
      if (lateBy > Math.max(10, kind[1] * .5)) return;   // stopped
      var next = new Date(last.d.getTime() + kind[1] * 864e5); next.setHours(0, 0, 0, 0);
      out.push({ key: k, name: last.t.merchant || last.t.name, category: last.t.category, amount: last.a, kind: kind[0], period: kind[1], dom: last.d.getDate(), monthly: last.a * kind[2],
        next: next, daysUntil: Math.round((next - today) / 864e5), count: pts.length });
    });
    return out.sort(function(a, b){ return a.next - b.next; });
  }
  function billRow(b){
    var when = b.daysUntil < 0 ? 'Due any day' : b.daysUntil === 0 ? 'Due today' : b.daysUntil === 1 ? 'Tomorrow' : b.daysUntil <= 7 ? 'In ' + b.daysUntil + ' days' : b.next.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return '<div class="bill"><span class="em">' + (EMOJI[b.category] || '🔁') + '</span><span class="b1"><div class="nm">' + esc(b.name) + '</div><div class="tsub">' + b.kind + ' · ' + esc(b.category) + '</div></span>' +
      '<span class="amt">' + money(b.amount, true) + '<small class="' + (b.daysUntil <= 3 ? 'soon' : '') + '">' + when + '</small></span>' +
      (S.tab === 'bills' ? '<button class="x" data-unbill="' + esc(b.key) + '" title="Not a bill" aria-label="Not a bill">✕</button>' : '') + '</div>';
  }
  /* ---------- Spending page (Rocket Money style) ---------- */
  var SP = { p: store('sp_period_v1') || 'month', k: 0, bills: store('sp_bills_v1') !== '0', focus: null };
  var BILL_CATS = { Rent: 1, Utilities: 1, 'Bills & phone': 1, Insurance: 1, Loans: 1, Subscriptions: 1 };
  var PER_MONTH = { week: 12 / 52, month: 1, quarter: 3, year: 12 };
  function iso(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function spRange(p, k){   // k = how many periods back from the current one
    var t = new Date(); t.setHours(0, 0, 0, 0); var s, e, lbl, long;
    if (p === 'week') { s = new Date(t); s.setDate(t.getDate() - t.getDay() - 7 * k); e = new Date(s); e.setDate(s.getDate() + 7); lbl = MONTHS[s.getMonth()] + ' ' + s.getDate(); long = 'the week of ' + lbl; }
    else if (p === 'month') { s = new Date(t.getFullYear(), t.getMonth() - k, 1); e = new Date(s.getFullYear(), s.getMonth() + 1, 1); lbl = MONTHS[s.getMonth()]; long = MONTHS_L[s.getMonth()]; }
    else if (p === 'quarter') { var q = Math.floor(t.getMonth() / 3) - k; s = new Date(t.getFullYear(), q * 3, 1); e = new Date(s.getFullYear(), s.getMonth() + 3, 1); lbl = 'Q' + (Math.floor(s.getMonth() / 3) + 1) + (s.getFullYear() !== t.getFullYear() ? " '" + String(s.getFullYear()).slice(2) : ''); long = lbl.replace(" '", ' 20'); }
    else { s = new Date(t.getFullYear() - k, 0, 1); e = new Date(s.getFullYear() + 1, 0, 1); lbl = String(s.getFullYear()); long = lbl; }
    return { s: iso(s), e: iso(e), lbl: lbl, long: long };
  }
  function spTotals(r, billKeys){
    var o = { income: 0, spent: 0, bills: 0, byCat: {}, byCatNoBills: {}, refunds: 0, refundAmt: 0 };
    tx().forEach(function(t){
      if (t.hidden || t.date < r.s || t.date >= r.e) return;
      if (t.category === 'Income') { o.income -= t.amount; return; }
      if (NOT_SPENDING[t.category]) return;
      var isBill = BILL_CATS[t.category] || billKeys[mkey(t.merchant || t.name)];
      o.spent += t.amount; o.byCat[t.category] = (o.byCat[t.category] || 0) + t.amount;
      if (isBill) o.bills += t.amount; else o.byCatNoBills[t.category] = (o.byCatNoBills[t.category] || 0) + t.amount;
      if (t.amount < 0) { o.refunds++; o.refundAmt -= t.amount; }
    });
    return o;
  }
  function renderBills(){
    var bills = detectBills(), billMonthly = bills.reduce(function(s, b){ return s + b.monthly; }, 0), billKeys = {};
    var EVERYDAY = { Groceries: 1, Dining: 1, Gas: 1, Shopping: 1, Transport: 1, Entertainment: 1, 'Personal care': 1, Health: 1, Travel: 1 };
    bills.forEach(function(b){ if (!EVERYDAY[b.category]) billKeys[b.key] = 1; });   // a regular grocery run isn't a bill
    [].forEach.call($('spSeg').children, function(b){ b.classList.toggle('on', b.dataset.p === SP.p); });
    // period chips with income and spending bars
    var n = SP.p === 'year' ? 4 : 6, chips = [];
    for (var k = n - 1; k >= 0; k--) { var r = spRange(SP.p, k); r.k = k; r.t = spTotals(r, billKeys); chips.push(r); }
    var mx = Math.max.apply(null, chips.map(function(c){ return Math.max(c.t.income, c.t.spent); }).concat([1]));
    $('spPeriods').innerHTML = chips.map(function(c){
      return '<button type="button" role="tab" class="spP' + (c.k === SP.k ? ' on' : '') + '" data-k="' + c.k + '" aria-selected="' + (c.k === SP.k) + '" title="' + esc(c.long) + ': ' + money(c.t.income) + ' in, ' + money(c.t.spent) + ' spent"><span class="pb"><i class="inc" style="height:' + Math.max(4, c.t.income / mx * 100) + '%"></i><i class="spd" style="height:' + Math.max(4, c.t.spent / mx * 100) + '%"></i></span>' + esc(c.lbl) + '</button>';
    }).join('');
    var sc = $('spPeriods'); sc.scrollLeft = sc.scrollWidth;
    var cur = chips.filter(function(c){ return c.k === SP.k; })[0] || chips[chips.length - 1], T = cur.t, net = T.income - T.spent;
    // income / spend / net
    $('spSum').innerHTML =
      '<div class="spRow link" id="spIncome" role="button" tabindex="0" aria-label="Open income details"><span class="ic">💰</span><span class="l">Income</span><span class="r">' + money(T.income) + '</span><span class="chev">›</span></div>' +
      '<div class="spRow"><span class="ic">' + IC.out + '</span><span class="l">Total spend</span><span class="r">' + money(T.spent) + '</span></div>' +
      '<div class="spRow"><span class="ic">=</span><span class="l">Net income<small>' + esc(cur.long) + '</small></span><span class="r' + (net < 0 ? ' neg' : '') + '">' + money(net) + '</span></div>';
    // budget card
    var budMonthly = (Array.isArray(S.data.budgets) ? S.data.budgets : []).reduce(function(t, b){ return t + (Number(b.limit) || 0); }, 0);
    var f = PER_MONTH[SP.p], billBud = billMonthly * f, spendSpent = T.spent - T.bills;
    if (!budMonthly) {
      $('spBud').innerHTML = '<div class="bh">Budget</div><div class="bn" style="font-size:22px">No budget set yet</div><p class="muted" style="margin:0 0 12px">Set monthly limits and this shows whether you’re over or under for ' + esc(cur.long) + '.</p><button class="btn primary" type="button" id="spSetBud">Set up budgets</button>' +
        billsRows(spendSpent, null, T.bills, billBud);
    } else {
      var bud = budMonthly * f, left = bud - T.spent, over = left < 0, pct = Math.min(100, T.spent / bud * 100);
      $('spBud').innerHTML = '<div class="bh">You are <b class="' + (over ? 'over' : 'under') + '">' + (over ? 'over budget' : 'under budget') + '</b></div><div class="bn">' + money(Math.abs(left)) + (over ? ' over' : ' left') + '</div>' +
        '<div class="spBar"><i class="' + (over ? 'over' : '') + '" style="width:' + pct.toFixed(1) + '%"></i></div><div class="spBarL"><span><b>' + money(T.spent) + '</b> spent</span><span>' + money(bud) + ' budget</span></div>' +
        billsRows(spendSpent, Math.max(0, bud - billBud), T.bills, billBud);
    }
    $('spIncome').onclick = $('spIncome').onkeydown = function(e){ if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; openIncome(SP.p, SP.k); };
    var sb = $('spSetBud'); if (sb) sb.onclick = function(){ go('budgets'); };
    // breakdown ring
    $('spBills').checked = SP.bills;
    var byCat = SP.bills ? T.byCat : T.byCatNoBills, total = SP.bills ? T.spent : spendSpent;
    var list = Object.keys(byCat).filter(function(c){ return byCat[c] > 0.5; }).sort(function(a, b){ return byCat[b] - byCat[a]; });
    var top = list.slice(0, 8).map(function(c, i){ return { name: c, v: byCat[c], color: SP_COLORS[i] }; });
    var rest = list.slice(8).reduce(function(s, c){ return s + byCat[c]; }, 0);
    if (rest > 0.5) top.push({ name: 'Everything else', v: rest, color: PIE_OTHER });
    var shown = top.reduce(function(t, p){ return t + p.v; }, 0);
    var mid = '<div class="mid"><span id="spMidL">Total spend<br>in ' + esc(cur.long) + '</span><b id="spMidN">' + money(total) + '</b></div>';
    $('spRing').innerHTML = shown ? '<svg viewBox="0 0 240 240" role="img" aria-label="Spending by category">' + ringPaths(top, shown) + '</svg>' + mid : '<div class="empty"><b>No spending</b>in ' + esc(cur.long) + '</div>';
    $('spNote').hidden = !T.refunds;
    $('spNote').innerHTML = T.refunds ? '💸 Your spending includes ' + T.refunds + ' refund' + (T.refunds > 1 ? 's' : '') + ' for ' + money(T.refundAmt) + '. Refunds lower your totals and can make a category look smaller than what you paid.' : '';
    $('spCats').innerHTML = top.map(function(p, i){
      return '<div class="spCat" data-i="' + i + '"><span class="em" style="background:color-mix(in srgb,' + p.color + ' 18%,transparent)">' + (EMOJI[p.name] || '•') + '</span><span class="l"><b>' + esc(p.name) + '</b><small>' + Math.round(p.v / shown * 100) + '% of spend</small></span><span class="r">' + money(p.v) + '</span></div>';
    }).join('');
    function focus(i){
      $('spRing').classList.toggle('hovering', i != null);
      document.querySelectorAll('#spRing .slice').forEach(function(x){ x.classList.toggle('active', x.dataset.i == i); });
      document.querySelectorAll('#spCats .spCat').forEach(function(x){ x.classList.toggle('active', x.dataset.i == i); });
      var l = $('spMidL'), nn = $('spMidN'); if (!l) return;
      if (i == null) { l.innerHTML = 'Total spend<br>in ' + esc(cur.long); nn.textContent = money(total); }
      else { l.textContent = top[i].name + ' · ' + Math.round(top[i].v / shown * 100) + '%'; nn.textContent = money(top[i].v); }
    }
    $('spRing').onmouseover = function(e){ var t = e.target.closest('[data-i]'); if (t) focus(t.dataset.i); };
    $('spRing').onmouseleave = function(){ focus(null); };
    $('spRing').onclick = function(e){ var t = e.target.closest('[data-i]'); focus(t ? t.dataset.i : null); };
    $('spCats').onmouseover = function(e){ var t = e.target.closest('[data-i]'); if (t) focus(t.dataset.i); };
    $('spCats').onmouseleave = function(){ focus(null); };
    $('spCats').onclick = function(e){ var t = e.target.closest('[data-i]'); if (!t) return; var p = top[t.dataset.i]; if (p.name === 'Everything else') return; $('fCat').value = p.name; $('fPeriod').value = 'all'; go('activity'); };
    renderCal(bills);
    // repeating bills
    $('billSub').textContent = bills.length ? bills.length + ' · about ' + money(billMonthly) + ' a month' : 'found from your repeat charges';
    $('billList').innerHTML = bills.length ? bills.map(billRow).join('') : '<div class="empty"><b>No repeating charges found yet</b>They show up after a charge repeats a couple of times. Connecting a bank fills this in fastest.</div>';
  }
  function miniRing(frac, over){
    var r = 18, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac || 0));
    return '<svg class="spRing2" viewBox="0 0 44 44"><circle cx="22" cy="22" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="22" cy="22" r="' + r + '" fill="none" stroke="' + (over ? 'var(--down)' : 'var(--accent)') + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 22 22)"/></svg>';
  }
  function billsRows(spendSpent, spendBud, billsPaid, billBud){
    var a = spendBud != null && spendBud > 0, sOver = a && spendSpent > spendBud, bLeft = billBud - billsPaid;
    return '<div class="spRow" style="margin-top:8px">' + miniRing(a ? spendSpent / spendBud : 0, sOver) + '<span class="l">Spending<small>' + money(spendSpent) + ' spent</small></span>' +
        (a ? '<span class="spPill ' + (sOver ? 'over' : 'left') + '">' + money(Math.abs(spendBud - spendSpent)) + (sOver ? ' over' : ' left') + '</span>' : '') + '</div>' +
      '<div class="spRow">' + miniRing(billBud ? billsPaid / billBud : 0, false) + '<span class="l">Bills & utilities<small>' + money(billsPaid) + ' paid</small></span>' +
        (billBud ? '<span class="spPill left">' + (bLeft > 0 ? money(bLeft) + ' left' : 'all paid') + '</span>' : '') + '</div>';
  }

  /* ---------- Coming up calendar ---------- */
  var CAL = { open: false, sel: null };
  function addDays(d, n){ var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function calEvents(bills, until){
    var ev = {}, t = today0();
    function put(d, e){ var k = iso(d); (ev[k] = ev[k] || []).push(e); }
    bills.forEach(function(b){
      var d = new Date(b.next); d.setHours(0, 0, 0, 0); if (d < t) d = t;   // overdue ones show today
      for (var i = 0; i < 60 && d < until; i++) {
        put(d, { kind: 'bill', name: b.name, amount: b.amount, em: EMOJI[b.category] || '🔁', sub: b.kind });
        if (b.period >= 28 && b.period <= 35) { var m = new Date(d.getFullYear(), d.getMonth() + 1, 1), dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); d = new Date(m.getFullYear(), m.getMonth(), Math.min(b.dom || d.getDate(), dim)); }
        else d = addDays(d, Math.round(b.period));
      }
    });
    paychecks(tx()).forEach(function(p){
      var d = p.next;
      for (var i = 0; i < 20 && d && d < until; i++) {
        put(d, { kind: 'pay', name: p.name, amount: p.amount, em: '💵', sub: 'Payday · ' + p.kind.toLowerCase() });
        d = p.kind === 'Weekly' ? addDays(d, 7) : p.kind === 'Every 2 weeks' ? addDays(d, 14) : p.kind === 'Monthly' ? monthly(p.doms[p.doms.length - 1], d) : semiMonthly(p.doms, d);
      }
    });
    return ev;
  }
  function renderCal(bills){
    var t = today0(), start = addDays(t, -t.getDay()), end, days = [];
    if (CAL.open) { start = new Date(t.getFullYear(), t.getMonth(), 1); end = new Date(t.getFullYear(), t.getMonth() + 2, 1); }
    else end = addDays(start, 14);
    for (var d0 = new Date(start); d0 < end; d0 = addDays(d0, 1)) days.push(d0);
    var ev = calEvents(bills, end), wk = addDays(t, 7), n = 0, amt = 0;
    Object.keys(ev).forEach(function(k){ var d = parse(k); if (d >= t && d < wk) ev[k].forEach(function(e){ if (e.kind === 'bill') { n++; amt += e.amount; } }); });
    $('calSum').innerHTML = n ? 'You have <b>' + n + ' recurring charge' + (n > 1 ? 's' : '') + '</b> for <b>' + money(amt) + '</b> in the next 7 days.' : 'No recurring charges in the next 7 days.';
    var html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(function(d){ return '<div class="dow">' + d + '</div>'; }).join('');
    days.forEach(function(d){
      var k = iso(d), e = ev[k] || [], bl = e.filter(function(x){ return x.kind === 'bill'; }), pay = e.some(function(x){ return x.kind === 'pay'; });
      if (CAL.open && d.getDate() === 1) html += '<div class="mon">' + MONTHS_L[d.getMonth()] + ' ' + d.getFullYear() + '</div>' + '<div></div>'.repeat(d.getDay());
      html += '<button type="button" class="cd' + (d < t ? ' past' : '') + (+d === +t ? ' today' : '') + (CAL.sel === k ? ' sel' : '') + '" data-d="' + k + '" aria-label="' + d.toDateString() + (e.length ? ', ' + e.length + ' coming up' : '') + '"><span class="n">' + d.getDate() + '</span>' +
        (bl.length ? '<span class="dots">' + '<i></i>'.repeat(Math.min(3, bl.length)) + '</span>' : '') + (pay ? '<span class="pay">$</span>' : '') + '</button>';
    });
    $('calGrid').innerHTML = html;
    var sel = CAL.sel || iso(t), list = ev[sel] || [];
    if (!CAL.sel) {   // nothing picked: show the next 7 days
      var items = [];
      Object.keys(ev).sort().forEach(function(k){ var d = parse(k); if (d >= t && d < wk) ev[k].forEach(function(e){ items.push([k, e]); }); });
      $('calDay').innerHTML = items.length ? '<div class="hd">Next 7 days</div>' + items.map(function(x){ return calItem(x[1], parse(x[0])); }).join('') : '';
    } else {
      var sd = parse(sel);
      $('calDay').innerHTML = '<div class="hd">' + sd.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) + '</div>' +
        (list.length ? list.map(function(e){ return calItem(e); }).join('') : '<div class="it"><span class="l muted" style="font-weight:500">Nothing expected this day</span></div>');
    }
  }
  function calItem(e, d){
    return '<div class="it"><span class="em">' + e.em + '</span><span class="l">' + esc(e.name) + '<small>' + (d ? d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' : '') + esc(e.sub) + '</small></span><span class="r' + (e.kind === 'pay' ? ' in' : '') + '">' + (e.kind === 'pay' ? '+' : '') + money(e.amount, true) + '</span></div>';
  }
  $('calGrid').addEventListener('click', function(e){ var b = e.target.closest('[data-d]'); if (!b) return; CAL.sel = CAL.sel === b.dataset.d ? null : b.dataset.d; renderCal(detectBills()); });
  $('calExp').addEventListener('click', function(){ CAL.open = !CAL.open; this.setAttribute('aria-expanded', String(CAL.open)); this.setAttribute('aria-label', CAL.open ? 'Show two weeks' : 'Show the whole month'); renderCal(detectBills()); });

  /* ---------- Income page (Rocket Money style) ---------- */
  var INC = { p: 'month', k: 0, open: false };
  var REC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="15" height="14" rx="3"/><path d="M3 10h15M8 3v4M13 3v4M17 15a3 3 0 1 0 4 2.8M21 13v3h-3"/></svg>';
  function incomeTx(r){ return tx().filter(function(t){ return !t.hidden && t.category === 'Income' && t.date >= r.s && t.date < r.e; }); }
  function openIncome(p, k){
    INC.p = p || 'month'; INC.k = k || 0; INC.open = true;
    $('incPage').hidden = false; document.body.style.overflow = 'hidden';
    try { history.pushState({ inc: 1 }, ''); } catch (e) {}
    renderIncome(); $('incBack').focus();
  }
  function closeIncome(fromPop){
    if (!INC.open) return; INC.open = false; $('incPage').hidden = true; document.body.style.overflow = '';
    if (!fromPop) { try { if (history.state && history.state.inc) history.back(); } catch (e) {} }
  }
  window.addEventListener('popstate', function(){ closeIncome(true); });
  $('incBack').onclick = function(){ closeIncome(); };
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && INC.open && !document.querySelector('.modal:not([hidden])')) closeIncome(); }, true);   // capture: check before a modal closes itself
  function renderIncome(){
    if (!INC.open) return;
    var n = INC.p === 'year' ? 4 : 6, cols = [];
    for (var k = n - 1; k >= 0; k--) { var r = spRange(INC.p, k); r.k = k; r.list = incomeTx(r); r.v = r.list.reduce(function(s, t){ return s - t.amount; }, 0); cols.push(r); }
    var mx = Math.max.apply(null, cols.map(function(c){ return c.v; }).concat([1]));
    var cur = cols.filter(function(c){ return c.k === INC.k; })[0] || cols[cols.length - 1];
    var name = { week: 'week', month: 'month', quarter: 'quarter', year: 'year' }[INC.p];
    $('incWhen').textContent = INC.k === 0 ? 'This ' + name : INC.k === 1 ? 'Last ' + name : cur.long.charAt(0).toUpperCase() + cur.long.slice(1);
    $('incBars').innerHTML = cols.map(function(c){
      var yr = INC.p === 'month' ? " '" + c.s.slice(2, 4) : '';
      return '<button type="button" class="incB' + (c.k === cur.k ? ' on' : '') + '" data-k="' + c.k + '" aria-pressed="' + (c.k === cur.k) + '"><em>' + money(c.v) + '</em><i style="height:' + Math.max(2, c.v / mx * 70) + '%"></i><span>' + esc(c.lbl) + yr + '</span></button>';
    }).join('');
    var pay = {}; paychecks(tx()).forEach(function(p){ pay[mkey(p.name)] = p.kind; });
    var list = cur.list.slice(), sort = $('incSort').value;
    list.sort(sort === 'old' ? function(a, b){ return a.date < b.date ? -1 : 1; } : sort === 'big' ? function(a, b){ return a.amount - b.amount; } : function(a, b){ return a.date < b.date ? 1 : -1; });
    $('incList').innerHTML = list.length ? list.map(function(t){
      var nm = t.merchant || t.name, k = pay[mkey(nm)], d = parse(t.date);
      return '<div class="incRow" data-id="' + esc(t.id) + '" role="button" tabindex="0"><span class="em">$</span><span class="l"><b>' + esc(nm) + '</b><small>' + MONTHS[d.getMonth()] + ' ' + d.getDate() + '</small></span>' +
        (k ? '<span class="rec" title="Paycheck · ' + k.toLowerCase() + '">' + REC + '</span>' : '') + '<span class="r' + (t.amount > 0 ? ' neg' : '') + '">' + (t.amount < 0 ? '+' : '−') + money(Math.abs(t.amount), true).replace('−', '') + '</span></div>';
    }).join('') : '<div class="empty" style="padding:30px 18px"><b>No income in ' + esc(cur.long) + '</b>Money coming in shows here once it’s marked as Income.</div>';
    $('incTot').textContent = money(cur.v, true);
    INC.cur = cur; INC.list = list;
  }
  $('incBars').addEventListener('click', function(e){ var b = e.target.closest('[data-k]'); if (b) { INC.k = +b.dataset.k; renderIncome(); } });
  $('incSort').addEventListener('change', renderIncome);
  $('incList').addEventListener('click', function(e){ var r = e.target.closest('[data-id]'); if (r) openTx(r.dataset.id); });
  $('incList').addEventListener('keydown', function(e){ var r = e.target.closest('[data-id]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openTx(r.dataset.id); } });
  $('incCsv').onclick = function(){
    var rows = [['Date', 'Name', 'Amount', 'Account']].concat((INC.list || []).map(function(t){ return [t.date, t.merchant || t.name, (-t.amount).toFixed(2), t.account || '']; }));
    var csv = rows.map(function(r){ return r.map(function(v){ v = String(v); if (/^[=+\-@]/.test(v) && isNaN(+v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'income-' + (INC.cur ? INC.cur.s : 'export') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  var SP_COLORS = ['#c99a12', '#2f7de1', '#e0457b', '#3f82c4', '#f26b3a', '#2aa7b8', '#6a5ad6', '#2f9e6e'];
  $('spSeg').addEventListener('click', function(e){ var b = e.target.closest('[data-p]'); if (!b) return; SP.p = b.dataset.p; SP.k = 0; store('sp_period_v1', SP.p); renderBills(); });
  $('spPeriods').addEventListener('click', function(e){ var b = e.target.closest('[data-k]'); if (!b) return; SP.k = +b.dataset.k; renderBills(); });
  $('spBills').addEventListener('change', function(){ SP.bills = this.checked; store('sp_bills_v1', SP.bills ? '1' : '0'); renderBills(); });
  $('billList').addEventListener('click', function(e){
    var b = e.target.closest('[data-unbill]'); if (!b) return;
    var d = JSON.parse(store('bills_hidden_v1') || '{}'); d[b.dataset.unbill] = 1; store('bills_hidden_v1', JSON.stringify(d)); render(); toast('Removed from bills');
  });

  /* ---------- accounts & net worth ---------- */
  var KIND = { depository: 'Cash', investment: 'Investments', property: 'Property', credit: 'Credit cards', loan: 'Loans', other: 'Other' };
  function renderAccounts(){
    var acs = (S.data.accounts || []).filter(function(a){ return !a.hidden; });
    var assets = 0, debts = 0;
    acs.forEach(function(a){ var b = a.balance || 0; if (a.type === 'credit' || a.type === 'loan') debts += b; else assets += b; });
    $('nwOv').innerHTML = stat(IC.net, 'Net worth', money(assets - debts), '') + stat(IC.bank, 'You have', money(assets), '') + stat(IC.card, 'You owe', money(debts), '') +
      stat(IC.bank, 'Accounts', String(acs.length), '<span class="nt">' + (S.data.banks || []).length + ' banks connected</span>');
    var groups = {};
    acs.forEach(function(a){ var k = KIND[a.type] || 'Other'; (groups[k] = groups[k] || []).push(a); });
    $('acctList').innerHTML = acs.length ? ['Cash', 'Credit cards', 'Investments', 'Loans', 'Property', 'Other'].filter(function(k){ return groups[k]; }).map(function(k){
      return '<div class="day"><span>' + k + '</span><span>' + money(groups[k].reduce(function(s, a){ return s + (a.balance || 0); }, 0)) + '</span></div>' +
        groups[k].map(function(a){
          var owed = a.type === 'credit' || a.type === 'loan';
          return '<div class="acct" ' + (a.source === 'manual' ? 'data-acct="' + esc(a.id) + '" style="cursor:pointer"' : '') + '><span class="b1"><div class="nm">' + esc(a.name) + (a.mask ? ' <span class="muted">••' + esc(a.mask) + '</span>' : '') + '</div>' +
            '<div class="tsub">' + esc(a.institution) + (a.updated ? ' · updated ' + ago(a.updated) : '') + (owed && a.limit ? ' · limit ' + money(a.limit) : '') + '</div></span>' +
            '<span class="amt' + (owed && a.balance > 0 ? ' neg' : '') + '">' + money(a.balance, true) + '</span></div>';
        }).join('');
    }).join('') : '<div class="empty"><b>No accounts yet</b>Connect a bank, or add accounts by hand to track your net worth.</div>';
    $('syncLbl').textContent = S.data.lastSync ? 'synced ' + ago(S.data.lastSync) : '';
    var banks = S.data.banks || [];
    $('bankCard').hidden = !banks.length;
    $('bankList').innerHTML = banks.map(function(b){
      return '<div class="bank"><span class="b1"><b>' + esc(b.institution) + '</b> ' + (b.who ? '<i class="who ' + b.who + '" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>' : '') +
        (b.error ? '<div class="warn">' + esc(b.error) + '</div>' : '<div class="muted" style="font-size:13px">Connected</div>') + '</span>' +
        (b.error ? '<button class="btn sm primary" data-fix="' + esc(b.itemId) + '">Reconnect</button>' : '') +
        '<button class="btn sm" data-unlink="' + esc(b.itemId) + '">Disconnect</button></div>';
    }).join('');
    var env = S.data.plaid;
    $('plaidState').textContent = env ? (env === 'production' ? 'ready' : 'test banks only') : 'needs setup';
    $('plaidSummary').textContent = env === 'production' ? 'Ready. Anyone in the household can tap Link a bank and log in to their bank.'
      : env === 'sandbox' ? 'Using Plaid’s test banks. Paste the Production secret below to link your real banks.'
      : 'One quick setup step before you can link banks: add your Plaid keys below.';
    $('plaidDetails').open = env !== 'production';
    $('sheetLink').href = S.data.sheetUrl || '#'; renderHouse();
  }
  function ago(ms){ var m = Math.round((Date.now() - ms) / 6e4); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; }
  $('syncBtn').onclick = function(){
    if (!(S.data.banks || []).length) { toast('Connect a bank first'); return; }
    this.disabled = true; var me_ = this;
    authed('syncNow').then(function(r){ toast(r.busy ? 'Already syncing — try again in a minute' : 'Synced' + (r.added ? ' · ' + r.added + ' new' : '') + (r.errors && r.errors.length ? ' · ' + r.errors[0] : '')); return load(); })
      .catch(function(err){ toast(err.message); }).then(function(){ me_.disabled = false; });
  };
  $('bankList').addEventListener('click', function(e){
    var u = e.target.closest('[data-unlink]'), f = e.target.closest('[data-fix]');
    if (u && confirm('Disconnect this bank? Its past transactions stay; new ones stop coming in. (On Plaid’s free plan, a disconnected bank still counts toward the 10-bank limit.)')) authed('removeBank', u.dataset.unlink).then(function(){ toast('Disconnected'); load(); }).catch(function(err){ toast(err.message); });
    if (f) openPlaid(f.dataset.fix);
  });
  // accounts by hand
  var acEditing = null;
  function openAc(a){
    acEditing = a || null;
    $('aName').value = a ? a.name : ''; $('aType').value = a ? a.type : 'depository'; $('aBal').value = a ? a.balance : ''; $('aHide').hidden = !a;
    $('acModal').hidden = false;
  }
  $('addAcct').onclick = function(){ openAc(null); };
  $('acctList').addEventListener('click', function(e){ var r = e.target.closest('[data-acct]'); if (r) openAc(S.data.accounts.find(function(a){ return a.id === r.dataset.acct; })); });
  $('acForm').addEventListener('submit', function(e){
    e.preventDefault();
    var a = { id: acEditing ? acEditing.id : '', name: $('aName').value.trim() || 'Account', type: $('aType').value, balance: parseFloat(String($('aBal').value).replace(/[$,]/g, '')) || 0, who: '' };
    authed('saveManualAccount', a).then(function(){ $('acModal').hidden = true; toast('Saved'); return load(); }).catch(function(err){ toast(err.message); });
  });
  $('aHide').onclick = function(){ if (acEditing) authed('hideAccount', acEditing.id, true).then(function(){ $('acModal').hidden = true; toast('Removed'); return load(); }); };

  // Plaid keys
  $('plaidForm').addEventListener('submit', function(e){
    e.preventDefault();
    authed('savePlaidKeys', $('pcId').value.trim(), $('pcSecret').value.trim(), $('pcEnv').value)
      .then(function(r){ $('pcSecret').value = ''; S.data.plaid = r.plaid; render(); toast('Plaid keys saved · ' + (r.plaid === 'production' ? 'real banks' : 'test banks')); })
      .catch(function(err){ toast(err.message); });
  });
  // household members
  function renderHouse(){
    var d = S.data; $('meEmail').textContent = d.me || '';
    $('memberList').innerHTML = (d.members || []).map(function(m){
      var tags = (m === d.owner ? '<span class="tag">Owner</span>' : '') + (m === d.me ? '<span class="tag">You</span>' : '');
      return '<div class="member"><b>' + esc(m) + '</b>' + tags + (m !== d.owner && m !== d.me ? '<button type="button" data-rm="' + esc(m) + '">Remove</button>' : '') + '</div>';
    }).join('');
  }
  $('memberForm').addEventListener('submit', function(e){
    e.preventDefault(); var em = $('mEmail').value.trim(); if (!em) return;
    authed('addMember', em).then(function(r){ S.data.members = r.members; $('mEmail').value = ''; renderHouse(); toast('Added · they can now sign in'); }).catch(function(err){ toast(err.message); });
  });
  $('memberList').addEventListener('click', function(e){
    var b = e.target.closest('[data-rm]'); if (!b) return;
    if (!confirm('Remove ' + b.dataset.rm + '? They’ll lose access right away.')) return;
    authed('removeMember', b.dataset.rm).then(function(r){ S.data.members = r.members; renderHouse(); toast('Removed'); }).catch(function(err){ toast(err.message); });
  });

  /* ---------- Plaid Link ("Connect a bank") ---------- */
  function plaidScript(){
    return new Promise(function(ok, bad){
      if (window.Plaid) return ok();
      var s = document.createElement('script'); s.src = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js'; s.onload = ok; s.onerror = function(){ bad(new Error('Could not load Plaid')); };
      document.head.appendChild(s);
    });
  }
  function redirectUri(){ return location.origin + location.pathname; }
  function openPlaid(updateItemId, receivedRedirect){
    if (!S.data.plaid) { if (S.tab !== 'accounts') go('accounts'); $('plaidDetails').open = true; setTimeout(function(){ $('plaidCard').scrollIntoView({ behavior: 'smooth' }); $('pcId').focus(); }, 60); return; }
    var tokenP = receivedRedirect ? Promise.resolve({ linkToken: store('plaid_link_token') }) : authed('createLinkToken', redirectUri(), updateItemId || '');
    Promise.all([tokenP, plaidScript()]).then(function(r){
      var lt = r[0].linkToken; store('plaid_link_token', lt); store('plaid_update', updateItemId || '');
      var cfg = {
        token: lt,
        onSuccess: function(publicToken, meta){
          store('plaid_link_token', null);
          if (store('plaid_update')) { toast('Reconnected'); authed('syncNow').then(load); return; }
          toast('Linked! Pulling in your accounts and transactions…');
          authed('exchangePublicToken', publicToken, meta && meta.institution ? meta.institution.name : 'Bank', me())
            .then(function(res){ toast(res.note ? 'Linked · ' + res.note : 'Your bank is linked. Transactions are in.'); return load(); })
            .catch(function(err){ toast(err.message); });
        },
        onExit: function(err){ if (err && err.display_message) toast(err.display_message); }
      };
      if (receivedRedirect) cfg.receivedRedirectUri = location.href;
      Plaid.create(cfg).open();
    }).catch(function(err){ toast(err.message); });
  }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-linkbank]')) openPlaid(''); });
  // The "Link your bank" card: shown until a bank is linked, like Rocket Money's first screen.
  function renderHero(){
    var none = !(S.data.banks || []).length, env = S.data.plaid;
    document.querySelectorAll('[data-linkhero]').forEach(function(h){
      h.hidden = !none;
      h.querySelector('[data-lhtext]').textContent = env ? 'Log in to your bank and your accounts, balances and transactions come in on their own. Plaid handles the login, so your bank password never touches this app.'
        : 'Bank linking needs a one-time setup first (your Plaid keys). After that, you just log in to your bank.';
      h.querySelector('[data-linkbank]').textContent = env ? 'Link a bank account' : 'Finish bank setup';
    });
  }

  /* ---------- tabs ---------- */
  function go(t){
    S.tab = t;
    ['overview', 'activity', 'budgets', 'bills', 'accounts'].forEach(function(k){ $('tab-' + k).classList.toggle('hidden', k !== t); });
    document.querySelectorAll('.tabs button').forEach(function(b){ b.classList.toggle('on', b.dataset.tab === t); });
    document.querySelectorAll('.bnav [data-k]').forEach(function(b){ var on = b.dataset.k === t; b.classList.toggle('on', on); });
    store('spend_tab', t); document.body.dataset.tab = t;
    render(); window.scrollTo({ top: 0 });
  }
  document.querySelectorAll('.tabs button').forEach(function(b){ b.addEventListener('click', function(){ go(b.dataset.tab); }); });
  function render(){
    if (!S.data) return;
    var t = S.tab;
    renderHero();
    if (t === 'overview') renderOverview(); else if (t === 'activity') renderActivity(); else if (t === 'budgets') renderBudgets(); else if (t === 'bills') renderBills(); else renderAccounts();
    renderIncome();
  }

  /* ---------- colors & theme (shared with the other apps) ---------- */
  function syncJ(){ var on = document.documentElement.classList.contains('jenni'); $('jenniBtn').title = on ? 'Purple (Jenni) · tap for green' : 'Green (Will) · tap for purple'; }
  $('jenniBtn').addEventListener('click', function(){ var on = !document.documentElement.classList.contains('jenni'); document.documentElement.classList.toggle('jenni', on); store('jenni_v1', on ? '1' : '0'); syncJ(); render(); });
  syncJ();
  function themeChoice(){ var t = store('theme_v1'); return t === 'light' || t === 'dark' ? t : 'auto'; }
  function applyTheme(){
    var t = themeChoice(), dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.querySelectorAll('#themeSeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.theme === t); });
  }
  document.querySelectorAll('#themeSeg button').forEach(function(b){ b.addEventListener('click', function(){ store('theme_v1', b.dataset.theme); applyTheme(); }); });
  applyTheme();

  /* ---------- start ---------- */
  document.body.dataset.tab = S.tab;
  var t0 = store('spend_tab'); if (t0 && $('tab-' + t0)) { S.tab = t0; document.body.dataset.tab = t0; document.querySelectorAll('.tabs button').forEach(function(b){ b.classList.toggle('on', b.dataset.tab === t0); }); ['overview', 'activity', 'budgets', 'bills', 'accounts'].forEach(function(k){ $('tab-' + k).classList.toggle('hidden', k !== t0); }); }
  var oauth = /[?&]oauth_state_id=/.test(location.search);
  store('spend_token', null);   // the old passcode token is no longer used
  function boot(){
    if (!API || !window.FA || FA.missing) {
      $('loading').hidden = true; $('setupNeeded').hidden = false;
      if (API && window.FA && FA.missing) $('setupNeeded').querySelector('p').textContent = 'Sign-in isn’t set up yet: the Firebase settings go into config.js as firebase.';
      return;
    }
    $('loading').hidden = false;
    FA.onChange(start);
  }
  if (window.FA) boot(); else window.addEventListener('fa-ready', boot, { once: true });
  window.SPEND = S;   // for testing
})();
