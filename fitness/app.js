/* Fitness – a MyFitnessPal-style food log. Each person's log, goals and weight are private to their sign-in;
   recipes and foods typed in by hand can be shared with the household. Food data comes from Open Food Facts
   (packaged foods and barcodes) plus a short list of common whole foods (USDA averages). */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var API = (window.APP_CONFIG || {}).spending;   // same private backend as Personal Finances
  var S = { data: null, date: '', tab: 'today', hist: null, range: 7, cal: { m: null, metric: store('fitCalMetric_v1') || 'cal', sel: null, hist: null, span: 0 } };
  var MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
  var MEAL_EM = { Breakfast: '🍳', Lunch: '🥗', Dinner: '🍽️', Snacks: '🍎' };
  var OFF = 'https://world.openfoodfacts.org';
  var OFF_FIELDS = 'code,product_name,product_name_en,brands,nutriments,serving_size,serving_quantity,image_front_thumb_url';

  // Common whole foods (USDA FoodData Central averages, rounded). Values are per the serving named.
  var COMMON = [
    ['Chicken breast, cooked', '100 g', 165, 31, 0, 3.6, 0, 0, 74, 100], ['Egg, large', '1 egg (50 g)', 72, 6.3, 0.4, 4.8, 0, 0.2, 71, 50],
    ['White rice, cooked', '1 cup (158 g)', 205, 4.3, 45, 0.4, 0.6, 0.1, 2, 158], ['Brown rice, cooked', '1 cup (195 g)', 248, 5.5, 52, 2, 3.2, 0.5, 8, 195],
    ['Oats, dry', '½ cup (40 g)', 152, 5.3, 27, 2.6, 4, 0.4, 2, 40], ['Banana, medium', '1 banana (118 g)', 105, 1.3, 27, 0.4, 3.1, 14, 1, 118],
    ['Apple, medium', '1 apple (182 g)', 95, 0.5, 25, 0.3, 4.4, 19, 2, 182], ['Broccoli', '1 cup chopped (91 g)', 31, 2.5, 6, 0.3, 2.4, 1.5, 30, 91],
    ['Salmon, cooked', '100 g', 206, 22, 0, 12, 0, 0, 61, 100], ['Ground beef 90/10, cooked', '100 g', 217, 26, 0, 12, 0, 0, 72, 100],
    ['Greek yogurt, plain nonfat', '1 container (170 g)', 100, 17, 6, 0.7, 0, 6, 61, 170], ['Milk, 2%', '1 cup (244 g)', 122, 8, 12, 4.8, 0, 12, 115, 244],
    ['Whole wheat bread', '1 slice (32 g)', 80, 4, 14, 1, 2, 1.5, 140, 32], ['Peanut butter', '2 tbsp (32 g)', 190, 7, 7, 16, 2, 3, 140, 32],
    ['Olive oil', '1 tbsp (14 g)', 119, 0, 0, 13.5, 0, 0, 0, 14], ['Potato, baked', '1 medium (173 g)', 161, 4.3, 37, 0.2, 3.8, 2, 17, 173],
    ['Sweet potato, baked', '1 medium (114 g)', 103, 2.3, 24, 0.2, 3.8, 7, 41, 114], ['Avocado', '½ avocado (100 g)', 160, 2, 8.5, 14.7, 6.7, 0.7, 7, 100],
    ['Almonds', '1 oz (28 g)', 164, 6, 6, 14, 3.5, 1.2, 0, 28], ['Black beans, cooked', '½ cup (86 g)', 114, 7.6, 20, 0.5, 7.5, 0.3, 1, 86],
    ['Cheddar cheese', '1 oz (28 g)', 114, 7, 0.4, 9.4, 0, 0.1, 176, 28], ['Flour tortilla, 8 inch', '1 tortilla (49 g)', 146, 3.9, 25, 3.6, 1.7, 1, 360, 49],
    ['Pasta, cooked', '1 cup (140 g)', 221, 8.1, 43, 1.3, 2.5, 0.8, 1, 140], ['Tuna, canned in water', '1 can drained (142 g)', 165, 36, 0, 1.2, 0, 0, 470, 142],
    ['Cottage cheese, 2%', '½ cup (113 g)', 92, 12, 5, 2.5, 0, 4, 350, 113], ['Spinach, raw', '2 cups (60 g)', 14, 1.7, 2.2, 0.2, 1.3, 0.3, 47, 60],
    ['Strawberries', '1 cup (152 g)', 49, 1, 11.7, 0.5, 3, 7.4, 2, 152], ['Blueberries', '1 cup (148 g)', 84, 1.1, 21, 0.5, 3.6, 15, 1, 148],
    ['Turkey breast, deli', '2 oz (56 g)', 60, 10, 2, 1, 0, 1, 500, 56], ['Shrimp, cooked', '3 oz (85 g)', 84, 20, 0.2, 0.2, 0, 0, 94, 85],
    ['Tofu, firm', '½ cup (126 g)', 181, 22, 3.5, 11, 2.9, 0.8, 18, 126], ['Orange, medium', '1 orange (131 g)', 62, 1.2, 15.4, 0.2, 3.1, 12, 0, 131]
  ].map(function(r){ return { name: r[0], serving: r[1], cal: r[2], p: r[3], c: r[4], f: r[5], fib: r[6], sug: r[7], na: r[8], grams: r[9], src: 'common' }; });

  function store(k, v){ try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function toast(t){ var el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function(){ el.classList.remove('show'); }, 2600); }
  function ymd(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s){ var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n){ var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function r0(n){ return Math.round(Number(n) || 0); }
  function r1(n){ n = Math.round((Number(n) || 0) * 10) / 10; return n % 1 ? n.toFixed(1) : String(n); }
  function num(v){ var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) && n >= 0 ? n : 0; }
  function fmt(n){ return r0(n).toLocaleString('en-US'); }

  /* ---------- talking to the backend ---------- */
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
      if (err.message === 'SIGNEDOUT') return go(true);
      throw err;
    }).catch(function(err){
      var m = err.message;
      if (m === 'SIGNEDOUT') { FA.signOut(); throw new Error('Please sign in again.'); }
      if (m === 'UNVERIFIED') { showView('verify'); throw new Error('Confirm your email first.'); }
      if (m.indexOf('NOACCESS:') === 0) { showView('noAccess', m.slice(9)); throw new Error('This account isn’t on the household list.'); }
      throw err;
    });
  }

  /* ---------- sign in (same accounts as Personal Finances) ---------- */
  var mode = 'in';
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
    $('authText').textContent = up ? 'Use your email and a strong password, or your Google account.' : 'Your food log is private. Sign in to see it.';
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
  function start(u){
    if (!u) { S.data = null; mode = 'in'; return showView('auth'); }
    var google = (u.providerData || []).some(function(p){ return p.providerId === 'google.com'; });
    if (!u.emailVerified && !google) return showView('verify');
    $('lockView').hidden = true; $('loading').hidden = false;
    authed('whoAmI').then(function(w){
      if (!w.access) return showView('noAccess', w.email);
      return load();
    }).catch(function(err){ if (!$('lockView').hidden) return; $('loading').hidden = true; showView('auth'); $('lockErr').textContent = err.message; });
  }

  /* ---------- loading ---------- */
  function load(date){
    S.date = date || S.date || ymd(new Date());
    if (!S.data) $('loading').hidden = false;
    return authed('fitLoad', S.date).then(function(d){
      if (sharedLink) { var l = sharedLink; sharedLink = ''; setTimeout(function(){ go('foods'); $('impUrl').value = l; importRecipe(l); }, 0); }
      S.data = d; S.hist = null; S.cal.hist = null; S.cal.span = 0; if ($('fitWho')) $('fitWho').textContent = 'Signed in as ' + d.me + '. Your log is private to you.';
      $('loading').hidden = true; $('lockView').hidden = true; $('app').hidden = false; document.body.classList.add('unlocked');
      render();
    }).catch(function(err){ $('loading').hidden = true; toast(err.message); });
  }
  function goals(){ var g = S.data && S.data.goals; return g && g.cal ? g : null; }
  function total(list){
    var t = { cal: 0, p: 0, c: 0, f: 0, fib: 0, sug: 0, na: 0 };
    list.forEach(function(e){ Object.keys(t).forEach(function(k){ t[k] += (e[k] || 0) * (e.servings || 1); }); });
    return t;
  }
  function render(){
    if (!S.data) return;
    if (S.tab === 'today') renderToday();
    if (S.tab === 'foods') { renderMyFoods(); renderRecipes(); }
    if (S.tab === 'progress') renderProgress();
    if (S.tab === 'calendar') renderCalendar();
    if (S.tab === 'goals') renderGoals();
  }

  /* ---------- today ---------- */
  function dayLabel(s){
    var t = ymd(new Date());
    if (s === t) return 'Today'; if (s === addDays(t, -1)) return 'Yesterday'; if (s === addDays(t, 1)) return 'Tomorrow';
    return parse(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function servingText(e){
    var q = e.servings || 1;
    if (/^1 g$/.test(e.serving)) return r1(q) + ' g';
    if (/^1 oz$/.test(e.serving)) return r1(q) + ' oz';
    return (q === 1 ? '' : r1(q) + ' × ') + e.serving;
  }
  function bar(id, val, goal){ $(id).style.width = (goal ? Math.min(100, val / goal * 100) : 0) + '%'; }
  function renderToday(){
    var g = goals(), day = S.data.day, t = total(day);
    $('dLabel').textContent = dayLabel(S.date);
    $('todayBtn').hidden = S.date === ymd(new Date());
    $('goalNudge').hidden = !!g;
    var goal = g ? g.cal : 0, left = goal - t.cal;
    $('eqGoal').textContent = g ? fmt(goal) : '–'; $('eqFood').textContent = fmt(t.cal); $('eqLeft').textContent = g ? fmt(left) : '–';
    $('ringNum').textContent = g ? fmt(Math.abs(left)) : fmt(t.cal);
    $('ringLbl').textContent = g ? (left >= 0 ? 'calories left' : 'calories over') : 'calories';
    var pct = goal ? Math.min(1, t.cal / goal) : 0;
    $('ringFg').style.strokeDashoffset = String(326.7 * (1 - pct));
    $('ring').classList.toggle('over', !!g && left < 0);
    $('mP').textContent = r0(t.p) + ' / ' + (g ? r0(g.p) : '–') + ' g'; bar('mPb', t.p, g && g.p);
    $('mC').textContent = r0(t.c) + ' / ' + (g ? r0(g.c) : '–') + ' g'; bar('mCb', t.c, g && g.c);
    $('mF').textContent = r0(t.f) + ' / ' + (g ? r0(g.f) : '–') + ' g'; bar('mFb', t.f, g && g.f);
    $('meals').innerHTML = MEALS.map(function(m){
      var list = day.filter(function(e){ return e.meal === m; }), mt = total(list);
      return '<div class="card meal"><div class="mh"><h3>' + MEAL_EM[m] + ' ' + m + '</h3><small>' + (list.length ? fmt(mt.cal) + ' cal' : '') + '</small>' +
        '<button type="button" class="add" data-pick="' + m + '">＋ Add</button></div>' +
        (list.length ? list.map(function(e){
          return '<div class="ent" data-ent="' + esc(e.id) + '"><div class="e1"><div class="nm">' + esc(e.name) + '</div><div class="tsub">' +
            esc([e.brand, servingText(e)].filter(Boolean).join(' · ')) + ' · P ' + r0(e.p * e.servings) + ' C ' + r0(e.c * e.servings) + ' F ' + r0(e.f * e.servings) + '</div></div>' +
            '<div class="kc">' + fmt(e.cal * e.servings) + '</div></div>';
        }).join('') : '<div class="mealEmpty">Nothing yet</div>') + '</div>';
    }).join('');
    var fibGoal = g && g.fib ? g.fib : Math.max(25, Math.round((goal || 2000) / 1000 * 14));
    var items = [
      { lbl: 'Protein', val: r0(t.p) + ' g', ok: g ? t.p >= g.p * 0.9 : null, sub: g ? 'goal ' + r0(g.p) + ' g' : '' },
      { lbl: 'Fiber', val: r0(t.fib) + ' g', ok: t.fib >= fibGoal * 0.9 ? true : null, sub: 'aim ' + fibGoal + ' g' },
      { lbl: 'Sodium', val: fmt(t.na) + ' mg', ok: t.na > 2300 ? false : (day.length ? true : null), sub: 'under 2,300 mg' },
      { lbl: 'Sugar', val: r0(t.sug) + ' g', ok: t.sug > 50 ? false : (day.length ? true : null), sub: 'under ~50 g' }
    ];
    $('checks').innerHTML = items.map(function(i){
      return '<div class="chkItem' + (i.ok === true ? ' good' : i.ok === false ? ' warn' : '') + '"><b>' + i.val + '</b>' + i.lbl + (i.sub ? ' · ' + i.sub : '') + '</div>';
    }).join('');
  }
  $('dPrev').onclick = function(){ load(addDays(S.date, -1)); };
  $('dNext').onclick = function(){ load(addDays(S.date, 1)); };
  $('todayBtn').onclick = function(){ load(ymd(new Date())); };
  $('meals').addEventListener('click', function(e){
    var row = e.target.closest('[data-ent]'); if (!row) return;
    var ent = S.data.day.filter(function(x){ return x.id === row.dataset.ent; })[0];
    if (ent) openPortion(entryAsFood(ent), { edit: ent });
  });
  function entryAsFood(e){ return { name: e.name, brand: e.brand, serving: e.serving, cal: e.cal, p: e.p, c: e.c, f: e.f, fib: e.fib, sug: e.sug, na: e.na, barcode: e.barcode, src: e.source || 'log' }; }

  /* ---------- modals ---------- */
  var zTop = 5000;
  function openModal(id){ var m = $(id); m.style.zIndex = String(++zTop); m.hidden = false; }   // newest pop-up always on top
  function closeModal(id){ $(id).hidden = true; if (id === 'scanModal') stopScan(); }
  document.addEventListener('click', function(e){
    var c = e.target.closest('[data-close]'); if (c) { closeModal(c.closest('.modal').id); return; }
    if (e.target.classList && e.target.classList.contains('modal')) closeModal(e.target.id);
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    var open = [].slice.call(document.querySelectorAll('.modal')).filter(function(m){ return !m.hidden; }).pop();
    if (open) closeModal(open.id);
  });

  /* ---------- food picker ---------- */
  var pick = { meal: 'Breakfast', forRecipe: false, tab: 'recent', rec: store('fitRecSort_v1') || 'recent', q: '', results: null, searching: false };
  function defaultMeal(){ var h = new Date().getHours(); return h < 10.5 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 20.5 ? 'Dinner' : 'Snacks'; }
  function openPicker(meal, forRecipe){
    pick.meal = meal || defaultMeal(); pick.forRecipe = !!forRecipe; pick.q = ''; pick.results = null;
    $('fq').value = ''; $('pickTitle').textContent = forRecipe ? 'Add an ingredient' : 'Add to ' + pick.meal;
    setPickTab(S.data && S.data.recent.length ? 'recent' : 'common');
    openModal('pickModal');
    setTimeout(function(){ if (window.innerWidth > 700) $('fq').focus(); }, 50);
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-pick]'); if (!b || !S.data) return;
    openPicker(b.dataset.pick || (S.tab === 'today' ? defaultMeal() : defaultMeal()));
  });
  function setPickTab(t){ pick.tab = t; [].forEach.call($('pickTabs').children, function(b){ b.classList.toggle('on', b.dataset.p === t); }); renderPick(); }
  $('pickTabs').addEventListener('click', function(e){ var b = e.target.closest('[data-p]'); if (b) { pick.results = null; pick.q = ''; $('fq').value = ''; setPickTab(b.dataset.p); } });
  function foodRow(f, i, extra){
    var em = f.img ? '<img src="' + esc(f.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : (f.src === 'recipe' ? '🍲' : f.src === 'common' ? '🥦' : f.src === 'mine' ? '✍️' : '🍽️');
    return '<div class="fRow" data-fi="' + i + '"><div class="em">' + em + '</div><div class="f1"><div class="nm">' + esc(f.name) + '</div><div class="tsub">' +
      (f.src === 'recent' || f.lastDate ? (f.scanned ? '<span class="tag">📷</span>' : '') + (f.count > 1 ? '<span class="tag">×' + f.count + '</span>' : '') : '') +
      esc([f.brand, f.serving].filter(Boolean).join(' · ')) + (extra || '') + '</div></div><div class="kc">' + fmt(f.cal * (f.lastServings || 1)) + '<small>cal</small></div>' +
      (f.lastDate && !pick.forRecipe ? '<button type="button" class="plus" data-quickadd="' + i + '" aria-label="Add ' + esc(f.name) + ' again' + (f.lastServings && f.lastServings !== 1 ? ', ' + r1(f.lastServings) + ' servings' : '') + '">+</button>' : '') + '</div>';
  }
  var shown = [];
  function localMatches(q){
    q = q.toLowerCase();
    var hit = function(f){ return (f.name + ' ' + (f.brand || '')).toLowerCase().indexOf(q) >= 0; };
    var out = [];
    recipeFoods().filter(hit).forEach(function(f){ out.push(f); });
    myFoods().filter(hit).forEach(function(f){ out.push(f); });
    recentFoods().filter(hit).forEach(function(f){ out.push(f); });
    COMMON.filter(hit).forEach(function(f){ out.push(f); });
    return out.slice(0, 12);
  }
  function recentFoods(){ return (S.data ? S.data.recent : []).map(function(e){ var f = entryAsFood(e); f.lastServings = e.servings; f.count = e.count || 0; f.lastDate = e.lastDate || e.date; f.scanned = !!e.barcode; f.src = e.source === 'recipe' ? 'recipe' : 'recent'; return f; }); }
  function recentList(){
    var all = recentFoods();
    if (pick.rec === 'most') return all.filter(function(f){ return f.count >= 2; }).sort(function(a, b){ return b.count - a.count || (a.lastDate < b.lastDate ? 1 : -1); }).slice(0, 40);
    if (pick.rec === 'scanned') return all.filter(function(f){ return f.scanned; }).slice(0, 40);
    return all.slice(0, 40);
  }
  function whenLabel(d){ if (!d) return ''; var t = ymd(new Date()); return d === t ? 'today' : d === addDays(t, -1) ? 'yesterday' : parse(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
  function myFoods(){ return (S.data ? S.data.foods : []).map(function(x){ var f = Object.assign({}, x); f.src = 'mine'; return f; }); }
  function recipeFoods(){ return (S.data ? S.data.recipes : []).map(function(r){ return { name: r.name, brand: 'Recipe · makes ' + r.servings, serving: '1 serving', cal: r.cal, p: r.p, c: r.c, f: r.f, fib: r.fib, sug: 0, na: 0, src: 'recipe', recipeId: r.id }; }); }
  function renderPick(){
    var html = '';
    if (pick.q) {
      var loc = localMatches(pick.q);
      shown = loc.concat(pick.results || []);
      if (loc.length) html += '<div class="secLbl">Yours & common foods</div>' + loc.map(function(f, i){ return foodRow(f, i); }).join('');
      html += '<div class="secLbl">Packaged foods</div>';
      if (pick.searching) html += '<div class="empty" style="padding:16px">Searching…</div>';
      else if (pick.results && pick.results.length) html += pick.results.map(function(f, i){ return foodRow(f, loc.length + i); }).join('');
      else if (pick.results) html += '<div class="empty" style="padding:16px">No packaged foods found. Try fewer words, scan the barcode, or create the food.</div>';
    } else {
      shown = pick.tab === 'recent' ? recentList() : pick.tab === 'common' ? COMMON : pick.tab === 'mine' ? myFoods() : recipeFoods();
      if (!shown.length && pick.tab === 'recent' && pick.rec !== 'recent' && S.data.recent.length) html = '<div class="empty"><b>' + (pick.rec === 'most' ? 'Nothing logged twice yet' : 'No scanned foods yet') + '</b>' + (pick.rec === 'most' ? 'Foods you add again and again show up here.' : 'Foods you add by scanning a barcode show up here.') + '</div>';
      else if (!shown.length) html = '<div class="empty"><b>' + ({ recent: 'Nothing logged yet', mine: 'No foods of your own yet', recipes: 'No recipes yet' })[pick.tab] + '</b>' +
        ({ recent: 'Search, scan a barcode, or pick a common food.', mine: 'Tap “Create a food” to type one in from a label.', recipes: 'Make one in the Recipes tab.' })[pick.tab] + '</div>';
      else html = shown.map(function(f, i){ return foodRow(f, i, (f.lastServings && f.lastServings !== 1 ? ' · ' + r1(f.lastServings) + ' servings' : '') + (f.lastDate ? ' · ' + whenLabel(f.lastDate) : '')); }).join('');
    }
    $('pickList').innerHTML = html;
    var chips = $('recChips'), hasCounts = S.data && S.data.recent.some(function(e){ return e.count; });
    chips.hidden = !!pick.q || pick.tab !== 'recent' || !(S.data && S.data.recent.length);
    chips.querySelector('[data-r=most]').hidden = !hasCounts;
    [].forEach.call(chips.children, function(b){ b.classList.toggle('on', b.dataset.r === pick.rec); });
  }
  $('recChips').addEventListener('click', function(e){ var b = e.target.closest('[data-r]'); if (!b) return; pick.rec = b.dataset.r; store('fitRecSort_v1', pick.rec); renderPick(); $('pickList').scrollTop = 0; });
  $('pickList').addEventListener('click', function(e){
    var q = e.target.closest('[data-quickadd]');
    if (q) {   // one tap: add it again with the same amount as last time
      var qf = shown[Number(q.dataset.quickadd)]; if (!qf) return; var sv = qf.lastServings || 1; q.disabled = true;
      authed('fitAdd', { date: S.date, meal: pick.meal, name: qf.name, brand: qf.brand || '', servings: sv, serving: qf.serving, cal: qf.cal, p: qf.p, c: qf.c, f: qf.f, fib: qf.fib, sug: qf.sug, na: qf.na, barcode: qf.barcode || '', source: qf.src === 'recipe' ? 'recipe' : 'recent' })
        .then(function(){ q.textContent = '✓'; toast('Added ' + qf.name + ' to ' + pick.meal); return load().then(function(){ if (!$('pickModal').hidden) renderPick(); }); }).catch(function(err){ q.disabled = false; toast(err.message); });
      return;
    }
    var r = e.target.closest('[data-fi]'); if (!r) return;
    var f = shown[Number(r.dataset.fi)]; if (!f) return;
    if (pick.forRecipe) { addIngredient(f); return; }
    openPortion(f, { qty: f.lastServings || 1 });
  });
  var searchT;
  function onSearch(v){
    pick.q = v.trim(); clearTimeout(searchT);
    if (!pick.q) { pick.results = null; renderPick(); return; }
    pick.searching = true; pick.results = null; renderPick();
    searchT = setTimeout(function(){ searchOFF(pick.q); }, 450);
  }
  $('fq').addEventListener('input', function(){ onSearch(this.value); });
  $('fq2').addEventListener('input', function(){
    var v = this.value; if (!v.trim()) return;
    openPicker(defaultMeal()); $('fq').value = v; this.value = ''; onSearch(v); $('fq').focus();
  });

  /* ---------- Open Food Facts ---------- */
  function fromOFF(p){
    var n = p.nutriments || {}, name = p.product_name_en || p.product_name || '';
    if (Array.isArray(name)) name = name[0] || '';
    if (!name) return null;
    var per100 = { cal: n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : (n.energy_100g ? n.energy_100g / 4.184 : null), p: n.proteins_100g, c: n.carbohydrates_100g,
      f: n.fat_100g, fib: n.fiber_100g, sug: n.sugars_100g, na: n.sodium_100g != null ? n.sodium_100g * 1000 : null };
    if (per100.cal == null && n['energy-kcal_serving'] == null) return null;
    var sq = Number(p.serving_quantity) || 0;
    var brand = Array.isArray(p.brands) ? p.brands[0] || '' : String(p.brands || '').split(',')[0];
    var f = { name: String(name).trim(), brand: String(brand).replace(/^[a-z]{2}:/, '').trim(), barcode: p.code || '', img: p.image_front_thumb_url || '', src: 'off', per100: per100 };
    if (sq > 0 && per100.cal != null) {
      f.serving = String(p.serving_size || (sq + ' g')).slice(0, 40); f.grams = sq;
      ['cal', 'p', 'c', 'f', 'fib', 'sug', 'na'].forEach(function(k){ f[k] = (Number(per100[k]) || 0) * sq / 100; });
    } else if (n['energy-kcal_serving'] != null) {
      f.serving = String(p.serving_size || '1 serving').slice(0, 40);
      f.cal = n['energy-kcal_serving']; f.p = n.proteins_serving || 0; f.c = n.carbohydrates_serving || 0; f.f = n.fat_serving || 0;
      f.fib = n.fiber_serving || 0; f.sug = n.sugars_serving || 0; f.na = (n.sodium_serving || 0) * 1000;
    } else {
      f.serving = '100 g'; f.grams = 100;
      ['cal', 'p', 'c', 'f', 'fib', 'sug', 'na'].forEach(function(k){ f[k] = Number(per100[k]) || 0; });
    }
    return f;
  }
  // Search: Open Food Facts' search service first, the older search as a backup.
  function searchOFF(q){
    var fields = 'code,product_name,product_name_en,brands,nutriments,serving_size,serving_quantity,image_front_thumb_url';
    var a = 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(q) + '&langs=en&page_size=24&fields=' + fields;
    var b = OFF + '/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=24&fields=' + fields;
    var getJ = function(u){ return fetch(u).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); };
    getJ(a).then(function(j){ return j.hits || []; }).catch(function(){ return getJ(b).then(function(j){ return j.products || []; }); }).then(function(list){
      if (pick.q !== q) return;
      var seen = {};
      pick.results = list.map(fromOFF).filter(function(f){ if (!f) return false; var k = (f.name + f.brand).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    }).catch(function(){ if (pick.q === q) pick.results = []; toast('Food search isn’t reachable right now.'); })
      .then(function(){ if (pick.q === q) { pick.searching = false; renderPick(); } });
  }
  function lookupBarcode(code){
    code = String(code || '').replace(/\D/g, '');
    if (code.length < 6) { toast('That barcode looks too short.'); return; }
    closeModal('scanModal');
    var mine = (S.data.foods || []).filter(function(f){ return f.barcode && (f.barcode === code || f.barcode.replace(/^0+/, '') === code.replace(/^0+/, '')); })[0];
    if (mine) { var f = Object.assign({}, mine); f.src = 'mine'; return afterFound(f); }
    toast('Looking up ' + code + '…');
    fetch(OFF + '/api/v2/product/' + code + '.json?fields=' + OFF_FIELDS).then(function(r){ return r.json(); }).then(function(j){
      var f = j && j.status === 1 && j.product ? fromOFF(Object.assign({ code: code }, j.product)) : null;
      if (f) afterFound(f);
      else openFoodForm({ barcode: code, note: 'That barcode isn’t in the food database yet. Type in the numbers from the label once and it’ll scan for both of you from now on.' });
    }).catch(function(){ toast('Couldn’t look that up. Check your connection.'); });
  }
  function afterFound(f){
    if (pick.forRecipe && !$('recModal').hidden) { addIngredient(f); return; }
    if ($('pickModal').hidden) { pick.meal = defaultMeal(); pick.forRecipe = false; }
    openPortion(f, { qty: 1 });
  }

  /* ---------- barcode scanner ---------- */
  var scan = { stream: null, timer: null, reader: null, controls: null, busy: false };
  document.addEventListener('click', function(e){ if (e.target.closest('[data-scan]')) openScanner(); });
  function openScanner(){
    openModal('scanModal'); $('manualCode').value = '';
    $('scanMsg').textContent = 'Starting the camera…';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('scanMsg').textContent = 'This browser can’t use the camera. Type the numbers below.'; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then(function(stream){
      if ($('scanModal').hidden) { stream.getTracks().forEach(function(t){ t.stop(); }); return; }
      scan.stream = stream; var v = $('scanVid'); v.srcObject = stream; v.play();
      $('scanMsg').textContent = 'Point the camera at the barcode';
      if ('BarcodeDetector' in window) {
        var det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        scan.timer = setInterval(function(){
          if (scan.busy || v.readyState < 2) return; scan.busy = true;
          det.detect(v).then(function(codes){ if (codes && codes[0]) found(codes[0].rawValue); }).catch(function(){}).then(function(){ scan.busy = false; });
        }, 220);
      } else zxing(v);
    }).catch(function(){ $('scanMsg').textContent = 'Camera blocked. Allow camera access for this site, or type the numbers below.'; });
  }
  function zxing(v){
    function go(){
      try {
        var reader = new window.ZXingBrowser.BrowserMultiFormatReader();
        reader.decodeFromVideoElement(v, function(res){ if (res) found(res.getText()); }).then(function(c){ scan.controls = c; }).catch(function(){});
      } catch (e) { $('scanMsg').textContent = 'Scanning isn’t supported here. Type the numbers below.'; }
    }
    if (window.ZXingBrowser) return go();
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js';
    s.onload = go; s.onerror = function(){ $('scanMsg').textContent = 'Scanning isn’t available. Type the numbers below.'; };
    document.head.appendChild(s);
  }
  function found(code){
    if (!code || $('scanModal').hidden) return;
    if (navigator.vibrate) navigator.vibrate(60);
    stopScan(); lookupBarcode(code);
  }
  function stopScan(){
    clearInterval(scan.timer); scan.timer = null;
    if (scan.controls) { try { scan.controls.stop(); } catch (e) {} scan.controls = null; }
    if (scan.stream) { scan.stream.getTracks().forEach(function(t){ t.stop(); }); scan.stream = null; }
    var v = $('scanVid'); if (v) v.srcObject = null;
  }
  $('manualForm').addEventListener('submit', function(e){ e.preventDefault(); lookupBarcode($('manualCode').value); });

  /* ---------- portion ---------- */
  var por = { food: null, edit: null, units: [] };
  function unitsFor(f){
    var u = [{ label: f.serving || '1 serving', factor: 1, serving: f.serving || '1 serving' }];
    var grams = f.grams || (/\((\d+(?:\.\d+)?)\s*g\)/i.exec(f.serving || '') || [])[1] || (/^(\d+(?:\.\d+)?)\s*g$/i.exec(f.serving || '') || [])[1];
    grams = Number(grams) || 0;
    if (grams > 0 && !/^1 g$/.test(f.serving)) {
      u.push({ label: 'grams', factor: 1 / grams, serving: '1 g', perUnit: true });
      u.push({ label: 'ounces', factor: 28.35 / grams, serving: '1 oz', perUnit: true });
    }
    return u;
  }
  function openPortion(f, opt){
    opt = opt || {};
    por.food = f; por.edit = opt.edit || null; por.units = unitsFor(f);
    $('pName').textContent = f.name; $('pBrand').textContent = [f.brand, f.src === 'common' ? 'USDA average' : ''].filter(Boolean).join(' · ');
    $('pUnit').innerHTML = por.units.map(function(u, i){ return '<option value="' + i + '">' + esc(u.label) + '</option>'; }).join('');
    $('pUnit').value = '0';
    $('pQty').value = r1(opt.edit ? opt.edit.servings : (opt.qty || 1));
    $('pMeal').value = opt.edit ? opt.edit.meal : pick.meal || defaultMeal();
    $('pDate').value = opt.edit ? opt.edit.date : S.date;
    $('pGo').textContent = opt.edit ? 'Save' : 'Add to diary';
    $('pDelete').hidden = !opt.edit;
    closeModal('pickModal'); openModal('porModal'); porCalc();
  }
  function porNow(){
    var u = por.units[Number($('pUnit').value) || 0], q = num($('pQty').value), f = por.food, out = { servings: q, serving: u.serving };
    ['cal', 'p', 'c', 'f', 'fib', 'sug', 'na'].forEach(function(k){ out[k] = (f[k] || 0) * u.factor; });
    return out;
  }
  function porCalc(){
    var n = porNow(), q = n.servings;
    $('pCal').textContent = fmt(n.cal * q); $('pP').textContent = r1(n.p * q); $('pC').textContent = r1(n.c * q); $('pF').textContent = r1(n.f * q);
    $('pMore').textContent = 'Fiber ' + r1(n.fib * q) + ' g · Sugar ' + r1(n.sug * q) + ' g · Sodium ' + fmt(n.na * q) + ' mg';
  }
  $('pQty').addEventListener('input', porCalc);
  $('pUnit').addEventListener('change', function(){
    var u = por.units[Number(this.value)];
    if (u.perUnit && num($('pQty').value) <= 5) $('pQty').value = u.serving === '1 g' ? r0(por.food.grams || 100) : r1((por.food.grams || 100) / 28.35);
    if (!u.perUnit && num($('pQty').value) > 20) $('pQty').value = 1;
    porCalc();
  });
  $('pGo').onclick = function(){
    var n = porNow(), f = por.food, b = this;
    if (!(n.servings > 0)) { toast('Enter how much you had.'); return; }
    b.disabled = true;
    var p;
    if (por.edit) {
      p = authed('fitUpdate', por.edit.id, { servings: n.servings, meal: $('pMeal').value, date: $('pDate').value });
    } else {
      p = authed('fitAdd', { date: $('pDate').value || S.date, meal: $('pMeal').value, name: f.name, brand: f.brand || '', servings: n.servings, serving: n.serving,
        cal: n.cal, p: n.p, c: n.c, f: n.f, fib: n.fib, sug: n.sug, na: n.na, barcode: f.barcode || '', source: f.src === 'recipe' ? 'recipe' : f.src || 'food' });
    }
    p.then(function(){ closeModal('porModal'); toast(por.edit ? 'Saved' : 'Added to ' + $('pMeal').value); return load(); })
      .catch(function(err){ toast(err.message); }).then(function(){ b.disabled = false; });
  };
  $('pDelete').onclick = function(){
    if (!por.edit) return; var b = this; b.disabled = true;
    authed('fitDelete', por.edit.id).then(function(){ closeModal('porModal'); toast('Removed'); return load(); })
      .catch(function(err){ toast(err.message); }).then(function(){ b.disabled = false; });
  };

  /* ---------- create a food / quick add ---------- */
  var ff = { mode: 'food', id: null };
  function openFoodForm(o){
    o = o || {}; ff.mode = o.quick ? 'quick' : 'food'; ff.id = o.id || null;
    $('foodTitle').textContent = o.quick ? 'Quick add' : o.id ? 'Edit food' : 'Create a food';
    $('foodNote').textContent = o.note || (o.quick ? 'Just the numbers, for when you know them (e.g. from a restaurant menu).' : 'Type it in from the nutrition label, for one serving.');
    $('foodNameRow').hidden = false;
    document.querySelectorAll('.nfMore').forEach(function(el){ el.hidden = !!o.quick; });
    $('nfName').value = o.name || ''; $('nfBrand').value = o.brand || ''; $('nfServ').value = o.serving || (o.quick ? '1 serving' : '');
    ['Cal', 'P', 'C', 'F', 'Fib', 'Sug', 'Na'].forEach(function(k){ var v = o[k.toLowerCase()]; $('nf' + k).value = v ? r1(v) : ''; });
    $('nfCode').value = o.barcode || '';
    $('nfGo').textContent = o.quick ? 'Add to diary' : 'Save food';
    $('nfDelete').hidden = !o.id;
    closeModal('pickModal'); openModal('foodModal');
    setTimeout(function(){ (o.barcode && !o.name ? $('nfName') : $('nfName')).focus(); }, 60);
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-quick]')) openFoodForm({ quick: true, name: 'Quick add' });
    if (e.target.closest('[data-newfood]')) openFoodForm({});
  });
  $('foodForm').addEventListener('submit', function(e){
    e.preventDefault();
    var f = { name: $('nfName').value.trim(), brand: $('nfBrand').value.trim(), serving: $('nfServ').value.trim() || '1 serving',
      cal: num($('nfCal').value), p: num($('nfP').value), c: num($('nfC').value), f: num($('nfF').value), fib: num($('nfFib').value), sug: num($('nfSug').value), na: num($('nfNa').value),
      barcode: $('nfCode').value.replace(/\D/g, '') };
    if (!f.name) { toast('Give it a name.'); return; }
    if (!f.cal && !f.p && !f.c && !f.f) { toast('Enter at least the calories.'); return; }
    var b = $('nfGo'); b.disabled = true;
    var p = ff.mode === 'quick'
      ? authed('fitAdd', Object.assign({ date: S.date, meal: pick.meal || defaultMeal(), servings: 1, source: 'quick' }, f)).then(function(){ toast('Added'); })
      : authed('fitSaveFood', Object.assign({ id: ff.id }, f)).then(function(saved){
          toast(ff.id ? 'Saved' : 'Saved to My foods');
          if (!ff.id && !$('recModal').hidden && pick.forRecipe) { var x = Object.assign({}, saved); x.src = 'mine'; addIngredient(x); return; }
          if (!ff.id) { var y = Object.assign({}, saved); y.src = 'mine'; closeModal('foodModal'); return load().then(function(){ openPortion(y, { qty: 1 }); }); }
        });
    p.then(function(){ closeModal('foodModal'); return load(); }).catch(function(err){ toast(err.message); }).then(function(){ b.disabled = false; });
  });
  $('nfDelete').onclick = function(){
    if (!ff.id || !confirm('Delete this food from My foods?')) return;
    authed('fitDeleteFood', ff.id).then(function(){ closeModal('foodModal'); toast('Deleted'); return load(); }).catch(function(err){ toast(err.message); });
  };
  function renderMyFoods(){
    var mine = (S.data.foods || []).filter(function(f){ return f.owner === S.data.me; });
    $('myFoods').innerHTML = mine.length ? mine.map(function(f, i){
      return '<div class="rec"><div class="em mf">' + (f.barcode ? '📷' : '✍️') + '</div><div class="r1" data-mf="' + esc(f.id) + '"><div class="nm">' + esc(f.name) + '</div><div class="tsub">' +
        esc([fmt(f.cal) + ' cal · P ' + r0(f.p) + ' C ' + r0(f.c) + ' F ' + r0(f.f), f.serving, f.brand].filter(Boolean).join(' · ')) + '</div></div>' +
        '<button type="button" class="btn sm primary" data-mlog="' + esc(f.id) + '">Log</button></div>';
    }).join('') : '<div class="empty" style="padding:16px">Foods you type in from a label show up here, ready to log again.</div>';
  }
  $('myFoods').addEventListener('click', function(e){
    var lg = e.target.closest('[data-mlog]'), r = e.target.closest('[data-mf]'); if (!lg && !r) return;
    var id = lg ? lg.dataset.mlog : r.dataset.mf, f = (S.data.foods || []).filter(function(x){ return x.id === id; })[0]; if (!f) return;
    if (lg) { pick.meal = defaultMeal(); var x = Object.assign({}, f); x.src = 'mine'; openPortion(x, { qty: 1 }); }
    else openFoodForm(f);
  });
  $('fdSeg').addEventListener('click', function(e){ var b = e.target.closest('[data-l]'); if (!b) return; setLib(b.dataset.l); });
  function setLib(l){ store('fitLib_v1', l); $('fdSeg').dataset.l = l; [].forEach.call($('fdSeg').children, function(x){ x.classList.toggle('on', x.dataset.l === l); }); }
  setLib(store('fitLib_v1') || 'all');

  /* ---------- recipes ---------- */
  var rec = { id: null, ing: [], url: '', lines: [], matching: -1, changed: false, mine: true };
  function renderRecipes(){
    var list = S.data.recipes || [];
    var nf = (S.data.foods || []).filter(function(f){ return f.owner === S.data.me; }).length;
    $('recCount').textContent = [list.length ? list.length + (list.length === 1 ? ' recipe' : ' recipes') : '', nf ? nf + (nf === 1 ? ' food' : ' foods') : ''].filter(Boolean).join(' · ');
    $('recList').innerHTML = list.length ? list.map(function(r){
      var mine = r.owner === S.data.me;
      return '<div class="rec"><div class="em">🍲</div><div class="r1" data-redit="' + esc(r.id) + '"><div class="nm">' + esc(r.name) + '</div><div class="tsub">' +
        fmt(r.cal) + ' cal · P ' + r0(r.p) + ' C ' + r0(r.c) + ' F ' + r0(r.f) + ' per serving · makes ' + r1(r.servings) + (mine ? '' : ' · shared') + (r.url ? ' · 🔗' : '') + '</div></div>' +
        '<button type="button" class="btn sm primary" data-rlog="' + esc(r.id) + '">Log</button></div>';
    }).join('') : '<div class="empty" style="padding:16px"><b>No recipes yet</b>Make your go-to meals once and log them in one tap.</div>';
  }
  $('recList').addEventListener('click', function(e){
    var l = e.target.closest('[data-rlog]'), ed = e.target.closest('[data-redit]');
    var id = (l || ed || {}).dataset; if (!id) return;
    var r = (S.data.recipes || []).filter(function(x){ return x.id === (id.rlog || id.redit); })[0]; if (!r) return;
    if (l) { pick.meal = defaultMeal(); openPortion({ name: r.name, brand: 'Recipe', serving: '1 serving', cal: r.cal, p: r.p, c: r.c, f: r.f, fib: r.fib, sug: 0, na: 0, src: 'recipe' }, { qty: 1 }); }
    else openRecipe(r);
  });
  function openRecipe(r){
    r = r || null; rec.id = r ? r.id : null;
    rec.ing = r ? r.ingredients.map(function(x){ return Object.assign({}, x); }) : [];
    rec.url = r && r.url || ''; rec.lines = (r && r.lines || []).slice(); rec.matching = -1; rec.changed = false; rec.mine = !r || r.owner === S.data.me;
    renderSrc(r && r.image, r && r.site); renderLines();
    var mine = !r || r.owner === S.data.me;
    $('recTitle').textContent = r ? (mine ? 'Edit recipe' : r.name) : 'New recipe';
    $('rName').value = r ? r.name : ''; $('rServ').value = r ? r1(r.servings) : 4; $('rShared').checked = r ? r.shared : true;
    $('rDelete').hidden = !r || !mine; $('rSave').hidden = !mine; $('addIng').hidden = !mine;
    renderIng(); openModal('recModal');
  }
  $('newRecipe').onclick = function(){ openRecipe(null); };
  $('addIng').onclick = function(){ openPicker('', true); };
  function addIngredient(f){
    var line = '';
    if (rec.matching >= 0) { line = rec.lines.splice(rec.matching, 1)[0] || ''; rec.matching = -1; }
    else rec.changed = true;
    rec.ing.push({ name: f.name, brand: line || f.brand || '', serving: f.serving || '1 serving', qty: 1, cal: f.cal || 0, p: f.p || 0, c: f.c || 0, f: f.f || 0, fib: f.fib || 0, sug: f.sug || 0, na: f.na || 0 });
    closeModal('pickModal'); closeModal('foodModal'); renderIng(); renderLines(); toast('Added ' + f.name);
  }
  function renderIng(){
    $('ingList').innerHTML = rec.ing.length ? rec.ing.map(function(x, i){
      var site = /^Nutrition from /.test(x.name);
      return '<div class="ingRow"><div class="i1"><div class="nm">' + esc(x.name) + '</div><div class="tsub">' + (site ? 'per serving × ' + r1(x.qty) + ' servings' : esc([x.brand, x.serving].filter(Boolean).join(' · ')) + ' · ' + fmt(x.cal) + ' cal each') + '</div></div>' +
        (site ? '' : '<input data-iq="' + i + '" inputmode="decimal" value="' + r1(x.qty) + '" aria-label="How many servings of ' + esc(x.name) + '"' + (rec.mine ? '' : ' disabled') + '>') +
        (rec.mine ? '<button type="button" data-ix="' + i + '" aria-label="Remove ' + esc(x.name) + '">✕</button>' : '') + '</div>';
    }).join('') : '<div class="mealEmpty">Add the ingredients for the whole batch.</div>';
    recPer();
  }
  function recPer(){
    var sv = Math.max(1, num($('rServ').value) || 1), t = { cal: 0, p: 0, c: 0, f: 0 };
    rec.ing.forEach(function(x){ Object.keys(t).forEach(function(k){ t[k] += x[k] * x.qty; }); });
    $('rPer').innerHTML = '<div><b>' + fmt(t.cal / sv) + '</b><span>Calories</span></div><div><b>' + r1(t.p / sv) + '</b><span>Protein g</span></div><div><b>' + r1(t.c / sv) + '</b><span>Carbs g</span></div><div><b>' + r1(t.f / sv) + '</b><span>Fat g</span></div>';
  }
  $('ingList').addEventListener('input', function(e){ var i = e.target.dataset.iq; if (i != null) { rec.ing[i].qty = num(e.target.value); recPer(); } });
  $('ingList').addEventListener('click', function(e){
    var x = e.target.closest('[data-ix]'); if (!x) return;
    var gone = rec.ing.splice(Number(x.dataset.ix), 1)[0];
    if (gone && !/^Nutrition from /.test(gone.name)) rec.changed = true;
    renderIng(); renderLines();
  });
  $('rServ').addEventListener('input', function(){
    // The site's nutrition is per serving, so it always counts once per serving of the batch.
    var sv = num($('rServ').value);
    rec.ing.forEach(function(x){ if (/^Nutrition from /.test(x.name) && sv > 0) x.qty = sv; });
    if (rec.ing.some(function(x){ return /^Nutrition from /.test(x.name); })) renderIng(); else recPer();
  });
  $('rSave').onclick = function(){
    var name = $('rName').value.trim();
    if (!name) { toast('Give the recipe a name.'); return; }
    if (!rec.ing.length) { toast('Add at least one ingredient.'); return; }
    var b = this; b.disabled = true;
    authed('fitSaveRecipe', { id: rec.id, name: name, servings: num($('rServ').value) || 1, shared: $('rShared').checked, url: rec.url, lines: rec.lines.map(function(l){ return String(l).trim(); }).filter(Boolean), ingredients: rec.ing.filter(function(x){ return x.qty > 0; }) })
      .then(function(){ closeModal('recModal'); toast('Recipe saved'); return load(); }).catch(function(err){ toast(err.message); }).then(function(){ b.disabled = false; });
  };
  // ----- import from a link -----
  function renderSrc(img, site){
    var el = $('recSrc');
    if (!rec.url) { el.hidden = true; el.innerHTML = ''; return; }
    site = site || ((/^https?:\/\/(?:www\.)?([^\/]+)/i.exec(rec.url) || [])[1] || 'the recipe page');
    el.hidden = false;
    el.innerHTML = (img ? '<img src="' + esc(img) + '" alt="" referrerpolicy="no-referrer">' : '') + '<div>From <a href="' + esc(rec.url) + '" target="_blank" rel="noopener">' + esc(site) + '</a></div>';
  }
  function hasSite(){ return rec.ing.some(function(x){ return /^Nutrition from /.test(x.name); }); }
  function renderLines(){
    var w = $('recLinesWrap'), site = hasSite();
    w.hidden = !(rec.url || rec.lines.length);
    $('ingLbl').textContent = w.hidden ? 'Ingredients' : 'Counted toward nutrition';
    $('siteWarn').hidden = !(site && rec.changed && rec.mine);
    if (w.hidden) return;
    $('lineAdd').hidden = !rec.mine;
    $('recLinesNote').textContent = !rec.lines.length
      ? (rec.mine ? 'Every ingredient is counted. Add more below if you like.' : '')
      : site ? 'Nutrition comes from the site. Remove ingredients you won’t use or add your own; matching them to foods is optional.'
      : 'These aren’t counted yet. Tap Match to pick the food for each one, then set how much the batch uses.';
    $('recLines').innerHTML = rec.lines.map(function(l, i){
      return '<div class="line"><input data-li="' + i + '" value="' + esc(l) + '" aria-label="Ingredient"' + (rec.mine ? '' : ' disabled') + '>' +
        (rec.mine ? '<button type="button" data-match="' + i + '">Match</button><button type="button" class="lx" data-lx="' + i + '" aria-label="Remove ' + esc(l) + '">✕</button>' : '') + '</div>';
    }).join('');
  }
  $('recLines').addEventListener('input', function(e){ var i = e.target.dataset.li; if (i != null) rec.lines[i] = e.target.value; });
  $('recLines').addEventListener('click', function(e){
    var x = e.target.closest('[data-lx]'); if (!x) return;
    rec.lines.splice(Number(x.dataset.lx), 1); rec.changed = true; renderLines();
  });
  $('lineAdd').addEventListener('submit', function(e){
    e.preventDefault(); var v = $('lineIn').value.trim(); if (!v) return;
    rec.lines.push(v); $('lineIn').value = ''; rec.changed = true; renderLines(); $('lineIn').focus();
  });
  $('useMine').onclick = function(){
    rec.ing = rec.ing.filter(function(x){ return !/^Nutrition from /.test(x.name); });
    renderIng(); renderLines();
    toast(rec.lines.length ? 'Now match each ingredient so it’s counted.' : 'Now counting your ingredients.');
  };
  function searchText(line){
    return String(line).replace(/\(.*?\)/g, ' ').split(',')[0]
      .replace(/^[\s\d\/½¼¾⅓⅔⅛.\-–]+/, '')
      .replace(/^(?:(?:heaping|level|scant|about|large|medium|small|whole|fresh|cups?|c\.|tablespoons?|tbsps?|tbs|teaspoons?|tsps?|pounds?|lbs?|ounces?|oz|grams?|g|kg|ml|liters?|cloves?|cans?|packages?|pkgs?|sticks?|slices?|pinch(?:es)?|dash(?:es)?|of)\b\.?\s*)+/i, '')
      .trim().slice(0, 60);
  }
  $('recLines').addEventListener('click', function(e){
    var b = e.target.closest('[data-match]'); if (!b) return;
    rec.matching = Number(b.dataset.match);
    openPicker('', true);
    var q = searchText(rec.lines[rec.matching]);
    if (q) { $('fq').value = q; onSearch(q); }
  });
  function importRecipe(url){
    url = String(url || '').trim();
    if (!/https?:\/\//i.test(url)) { toast('Paste the full link, starting with https://'); return; }
    var b = $('impGo'); b.disabled = true; b.textContent = 'Reading…';
    authed('fitImportRecipe', url).then(function(r){
      $('impUrl').value = '';
      openRecipe(null);
      $('rName').value = r.name; $('rServ').value = r1(r.servings);
      rec.url = r.url; rec.lines = r.ingredients || [];
      if (r.nutrition) {
        var n = r.nutrition;
        rec.ing = [{ name: 'Nutrition from ' + r.site, brand: '', serving: '1 serving' + (r.servingSize ? ' (' + r.servingSize + ')' : ''), qty: r.servings,
          cal: n.cal, p: n.p, c: n.c, f: n.f, fib: n.fib, sug: n.sug, na: n.na }];
      }
      $('recTitle').textContent = 'Imported recipe';
      renderSrc(r.image, r.site); renderIng(); renderLines();
      toast(r.nutrition ? 'Imported, with nutrition from ' + r.site : 'Imported. Match the ingredients to add up the nutrition.');
    }).catch(function(err){ toast(err.message); }).then(function(){ b.disabled = false; b.textContent = 'Import'; });
  }
  $('impForm').addEventListener('submit', function(e){ e.preventDefault(); importRecipe($('impUrl').value); });

  $('rDelete').onclick = function(){
    if (!rec.id || !confirm('Delete this recipe?')) return;
    authed('fitDeleteRecipe', rec.id).then(function(){ closeModal('recModal'); toast('Deleted'); return load(); }).catch(function(err){ toast(err.message); });
  };

  /* ---------- progress ---------- */
  function renderProgress(){
    if (!S.hist) {
      $('calBars').innerHTML = '<div class="empty" style="width:100%">Loading…</div>';
      authed('fitHistory', 30).then(function(h){ S.hist = h.days || {}; renderProgress(); }).catch(function(err){ toast(err.message); });
    } else drawProgress();
    drawWeight();
  }
  function drawBars(el, key, goal, unit){
    var days = [], today = ymd(new Date());
    for (var i = S.range - 1; i >= 0; i--) days.push(addDays(today, -i));
    var vals = days.map(function(d){ return S.hist[d] ? S.hist[d][key] : 0; });
    var max = Math.max(goal || 0, Math.max.apply(null, vals)) * 1.12 || 1;
    $(el).innerHTML = days.map(function(d, i){
      var v = vals[i], lab = S.range <= 7 ? parse(d).toLocaleDateString('en-US', { weekday: 'narrow' }) : (i % 5 === 4 || i === days.length - 1 ? parse(d).getDate() : '');
      return '<div class="b' + (!v ? ' none' : goal && v > goal * 1.1 ? ' over' : '') + '" title="' + esc(dayLabel(d) + ': ' + fmt(v) + ' ' + unit) + '"><i style="height:' + Math.max(1, v / max * 100) + '%"></i><span>' + lab + '</span></div>';
    }).join('') + (goal ? '<div class="goal" style="bottom:calc(24px + ' + (goal / max) + ' * (100% - 46px))"><span>goal ' + fmt(goal) + '</span></div>' : '');
    return vals;
  }
  function drawProgress(){
    var g = goals() || {};
    var cals = drawBars('calBars', 'cal', g.cal, 'cal'), pros = drawBars('proBars', 'p', g.p, 'g protein');
    var logged = cals.filter(function(v){ return v > 0; });
    var avg = function(a){ var x = a.filter(function(v){ return v > 0; }); return x.length ? x.reduce(function(s, v){ return s + v; }, 0) / x.length : 0; };
    $('avgStats').innerHTML = '<div><b>' + fmt(avg(cals)) + '</b><span>avg calories</span></div><div><b>' + r0(avg(pros)) + ' g</b><span>avg protein</span></div><div><b>' + logged.length + '/' + S.range + '</b><span>logged</span></div>';
    var hit = g.p ? pros.filter(function(v){ return v >= g.p * 0.9; }).length : 0;
    $('proNote').textContent = g.p ? 'You hit your protein goal (within 10%) on ' + hit + ' of the last ' + S.range + ' days.' : 'Set a protein goal in Goals to track it here.';
  }
  $('rangeSeg').addEventListener('click', function(e){
    var b = e.target.closest('[data-r]'); if (!b) return;
    S.range = Number(b.dataset.r); [].forEach.call(this.children, function(x){ x.classList.toggle('on', x === b); });
    if (S.hist) drawProgress();
  });
  function drawWeight(){
    var w = (S.data.weights || []).slice(-60);
    $('wNow').textContent = w.length ? r1(w[w.length - 1].lb) + ' lb' : '';
    if (w.length < 2) { $('wChart').innerHTML = '<div class="muted" style="font-size:14px;margin-bottom:4px">' + (w.length ? 'Log another day to see your trend.' : 'Log your weight now and then to see the trend.') + '</div>'; return; }
    var W = 320, H = 140, pad = 22, lo = Math.min.apply(null, w.map(function(x){ return x.lb; })) - 1, hi = Math.max.apply(null, w.map(function(x){ return x.lb; })) + 1;
    var t0 = parse(w[0].date).getTime(), t1 = parse(w[w.length - 1].date).getTime() || t0 + 1;
    var pts = w.map(function(x){ return [pad + (parse(x.date).getTime() - t0) / Math.max(1, t1 - t0) * (W - pad * 2), H - pad - (x.lb - lo) / (hi - lo) * (H - pad * 2)]; });
    $('wChart').innerHTML = '<svg class="wline" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="M' + pts.map(function(p){ return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + '"/>' +
      pts.map(function(p){ return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3"/>'; }).join('') +
      '<text x="' + pad + '" y="' + (H - 4) + '">' + parse(w[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</text>' +
      '<text x="' + (W - pad) + '" y="' + (H - 4) + '" text-anchor="end">' + parse(w[w.length - 1].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</text></svg>';
  }
  $('wForm').addEventListener('submit', function(e){
    e.preventDefault(); var lb = num($('wIn').value);
    if (!(lb > 50 && lb < 1000)) { toast('Enter your weight in pounds.'); return; }
    authed('fitLogWeight', ymd(new Date()), lb).then(function(){ $('wIn').value = ''; toast('Weight logged'); return load(); }).catch(function(err){ toast(err.message); });
  });

  /* ---------- goals ---------- */
  var sex = 'm';
  function renderGoals(){
    var g = S.data.goals || {}, p = g.profile || {};
    sex = p.sex || 'm'; [].forEach.call($('gSex').children, function(b){ b.classList.toggle('on', b.dataset.v === sex); });
    $('gAge').value = p.age || ''; $('gLb').value = p.lb || ''; $('gFt').value = p.ft || ''; $('gIn').value = p.inch != null && p.ft ? p.inch : '';
    if (p.act) $('gAct').value = p.act; if (p.aim) $('gAim').value = p.aim;
    $('gCal').value = g.cal || ''; $('gP').value = g.p || ''; $('gC').value = g.c || ''; $('gF').value = g.f || ''; $('gFib').value = g.fib || '';
    if (!$('gLb').value && S.data.weights && S.data.weights.length) $('gLb').value = r1(S.data.weights[S.data.weights.length - 1].lb);
    gHint();
  }
  $('gSex').addEventListener('click', function(e){ var b = e.target.closest('[data-v]'); if (!b) return; sex = b.dataset.v; [].forEach.call(this.children, function(x){ x.classList.toggle('on', x === b); }); });
  $('gSuggest').onclick = function(){
    var age = num($('gAge').value), lb = num($('gLb').value), inches = num($('gFt').value) * 12 + num($('gIn').value);
    if (!(age >= 14 && age <= 100) || !(lb >= 70) || !(inches >= 48)) { toast('Fill in your age, weight and height first.'); return; }
    var kg = lb / 2.2046, cm = inches * 2.54;
    var bmr = 10 * kg + 6.25 * cm - 5 * age + (sex === 'f' ? -161 : 5);
    var tdee = bmr * num($('gAct').value), cal = tdee + Number($('gAim').value);
    var floor = sex === 'f' ? 1200 : 1500;
    cal = Math.round(Math.max(cal, floor) / 10) * 10;
    var p = Math.round(Math.min(lb * 0.8, 220)), f = Math.round(cal * 0.3 / 9), c = Math.max(0, Math.round((cal - p * 4 - f * 9) / 4)), fib = Math.round(cal / 1000 * 14);
    $('gCal').value = cal; $('gP').value = p; $('gC').value = c; $('gF').value = f; $('gFib').value = fib;
    gHint(tdee); toast('Suggested goals filled in. Save to keep them.');
  };
  function gHint(tdee){
    var cal = num($('gCal').value), p = num($('gP').value), c = num($('gC').value), f = num($('gF').value), mk = p * 4 + c * 4 + f * 9, el = $('gHint');
    el.classList.remove('warn');
    if (!cal) { el.textContent = 'Tap “Suggest my goals”, or type your own.'; return; }
    var floor = sex === 'f' ? 1200 : 1500;
    if (cal < floor) { el.classList.add('warn'); el.textContent = 'That’s below ' + fmt(floor) + ' calories a day, which is generally too low without a doctor’s guidance.'; return; }
    el.textContent = (tdee ? 'You burn about ' + fmt(tdee) + ' calories a day. ' : '') + 'Protein, carbs and fat add up to ' + fmt(mk) + ' calories' + (Math.abs(mk - cal) > cal * 0.08 ? ', which doesn’t quite match your calorie goal.' : '.');
  }
  ['gCal', 'gP', 'gC', 'gF'].forEach(function(id){ $(id).addEventListener('input', function(){ gHint(); }); });
  $('gSave').onclick = function(){
    var g = { cal: num($('gCal').value), p: num($('gP').value), c: num($('gC').value), f: num($('gF').value), fib: num($('gFib').value),
      profile: { sex: sex, age: num($('gAge').value), lb: num($('gLb').value), ft: num($('gFt').value), inch: num($('gIn').value), act: $('gAct').value, aim: $('gAim').value } };
    if (!g.cal) { toast('Enter a calorie goal.'); return; }
    var b = this; b.disabled = true;
    authed('fitSaveGoals', g).then(function(saved){ S.data.goals = saved; toast('Goals saved'); go('today'); }).catch(function(err){ toast(err.message); }).then(function(){ b.disabled = false; });
  };


  /* ---------- calendar: day-by-day for the month ---------- */
  var COL = { hit: 'var(--accent)', over: '#e0904a', under: '#8a8f98' };
  function dayStatus(v, goal, metric){
    if (!v) return 'none';
    if (!goal) return 'logged';
    var r = v / goal;
    if (metric === 'p') return r >= 0.9 ? 'hit' : 'under';
    return r > 1.1 ? 'over' : r >= 0.9 ? 'hit' : 'under';
  }
  function renderCalendar(){
    var C = S.cal, now = new Date(), today = ymd(now);
    if (!C.m) C.m = new Date(now.getFullYear(), now.getMonth(), 1);
    var first = C.m, need = Math.ceil((now - first) / 864e5) + 2;
    if (!C.hist || C.span < need) {
      $('fcGrid').innerHTML = '<div class="empty" style="grid-column:1/-1">Loading…</div>';
      var span = Math.min(400, Math.max(need, 62));
      authed('fitHistory', span).then(function(h){ C.hist = h.days || {}; C.span = span; renderCalendar(); }).catch(function(err){ toast(err.message); });
      $('fcMonth').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      return;
    }
    var g = goals() || {}, metric = C.metric, goal = metric === 'p' ? g.p : g.cal;
    [].forEach.call($('fcSeg').children, function(b){ b.classList.toggle('on', b.dataset.m === metric); });
    $('fcMonth').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    $('fcNext').disabled = first.getFullYear() === now.getFullYear() && first.getMonth() === now.getMonth();
    $('fcPrev').disabled = Math.ceil((now - new Date(first.getFullYear(), first.getMonth() - 1, 1)) / 864e5) > 400;
    var weights = {}; (S.data.weights || []).forEach(function(w){ weights[w.date] = w.lb; });
    var dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), html = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(function(d){ return '<div class="dow">' + d + '</div>'; }).join('') + '<div></div>'.repeat(first.getDay());
    var logged = 0, hits = 0, sumC = 0, sumP = 0, past = 0, R = 15, CIRC = 2 * Math.PI * R;
    for (var d = 1; d <= dim; d++) {
      var key = ymd(new Date(first.getFullYear(), first.getMonth(), d)), h = C.hist[key], v = h ? h[metric] : 0, fut = key > today;
      if (!fut) past++;
      if (h && h.cal > 0) { logged++; sumC += h.cal; sumP += h.p; }
      var st = dayStatus(v, goal, metric); if (st === 'hit') hits++;
      var frac = goal ? Math.min(1, v / goal) : (v ? 1 : 0), col = COL[st] || 'var(--accent)';
      var val = v ? (metric === 'p' ? r0(v) + 'g' : (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : r0(v))) : '';
      html += '<button type="button" class="fcD' + (key === today ? ' today' : '') + (fut ? ' future' : '') + (C.sel === key ? ' sel' : '') + '" data-d="' + key + '"' + (fut ? ' disabled' : '') +
        ' aria-label="' + esc(dayLabel(key) + (v ? ': ' + fmt(v) + (metric === 'p' ? ' g protein' : ' calories') : ': nothing logged')) + '"><span class="n">' + d + '</span>' +
        '<svg viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="' + R + '"/>' + (frac ? '<circle class="fg" cx="20" cy="20" r="' + R + '" stroke="' + col + '" stroke-dasharray="' + (CIRC * frac).toFixed(1) + ' ' + CIRC.toFixed(1) + '"/>' : '') + '</svg>' +
        (st === 'hit' ? '<span class="ok">✓</span>' : '') + '<span class="v">' + val + '</span>' + (weights[key] ? '<span class="wt" title="Weight logged"></span>' : '') + '</button>';
    }
    $('fcGrid').innerHTML = html;
    // streak of logged days ending today (or yesterday if today isn't logged yet)
    var streak = 0, k = today; if (!(C.hist[k] && C.hist[k].cal > 0)) k = addDays(k, -1);
    while (C.hist[k] && C.hist[k].cal > 0) { streak++; k = addDays(k, -1); }
    $('fcStats').innerHTML = '<div><b>' + logged + '/' + past + '</b><span>logged</span></div>' +
      '<div><b>' + (goal ? hits : '—') + '</b><span>' + (metric === 'p' ? 'goal hit' : 'on target') + '</span></div>' +
      '<div><b>' + (logged ? (metric === 'p' ? r0(sumP / logged) + 'g' : fmt(sumC / logged)) : '—') + '</b><span>avg ' + (metric === 'p' ? 'protein' : 'cal') + '</span></div>' +
      '<div><b>' + streak + '🔥</b><span>streak</span></div>';
    $('fcKey').innerHTML = goal ? (metric === 'p'
      ? '<span><i style="background:' + COL.hit + '"></i>Hit goal (90%+)</span><span><i style="background:' + COL.under + '"></i>Under</span><span><i style="background:#5b8def"></i>Weight logged</span>'
      : '<span><i style="background:' + COL.hit + '"></i>On target (±10%)</span><span><i style="background:' + COL.under + '"></i>Under</span><span><i style="background:' + COL.over + '"></i>Over</span><span><i style="background:#5b8def"></i>Weight logged</span>')
      : '<span>Set your goals to see which days you hit them. <button type="button" class="btn sm" data-go="goals">Set goals</button></span>';
    renderCalDay();
  }
  function renderCalDay(){
    var C = S.cal, box = $('fcDay');
    if (!C.sel) { box.hidden = true; return; }
    var h = C.hist[C.sel], g = goals() || {}, w = (S.data.weights || []).filter(function(x){ return x.date === C.sel; })[0];
    box.hidden = false;
    box.innerHTML = '<h3>' + esc(parse(C.sel).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })) + '</h3>' +
      (h && h.cal > 0
        ? '<div class="mac"><div><b>' + fmt(h.cal) + '</b><span>' + (g.cal ? 'of ' + fmt(g.cal) + ' cal' : 'calories') + '</span></div><div><b>' + r0(h.p) + 'g</b><span>' + (g.p ? 'of ' + r0(g.p) + 'g protein' : 'protein') + '</span></div><div><b>' + r0(h.c) + 'g</b><span>carbs</span></div><div><b>' + r0(h.f) + 'g</b><span>fat</span></div></div>' +
          '<p>' + h.n + ' item' + (h.n === 1 ? '' : 's') + ' logged' + (w ? ' · weighed ' + r1(w.lb) + ' lb' : '') + '</p>'
        : '<p>Nothing logged this day' + (w ? ' · weighed ' + r1(w.lb) + ' lb' : '') + '.</p>') +
      '<button type="button" class="btn primary" id="fcOpen">' + (h && h.cal > 0 ? 'Open this day' : 'Log food for this day') + '</button>';
    $('fcOpen').onclick = function(){ var d = C.sel; go('today'); load(d); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }
  $('fcGrid').addEventListener('click', function(e){
    var b = e.target.closest('[data-d]'); if (!b || b.disabled) return;
    S.cal.sel = S.cal.sel === b.dataset.d ? null : b.dataset.d; renderCalendar();
    if (S.cal.sel) setTimeout(function(){ $('fcDay').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 30);
  });
  $('fcSeg').addEventListener('click', function(e){ var b = e.target.closest('[data-m]'); if (!b) return; S.cal.metric = b.dataset.m; store('fitCalMetric_v1', b.dataset.m); renderCalendar(); });
  function shiftMonth(n){ var m = S.cal.m; S.cal.m = new Date(m.getFullYear(), m.getMonth() + n, 1); S.cal.sel = null; renderCalendar(); }
  $('fcPrev').onclick = function(){ shiftMonth(-1); };
  $('fcNext').onclick = function(){ shiftMonth(1); };

  /* ---------- tabs ---------- */
  function go(t){
    if (t === 'recipes') t = 'foods';   // recipes now live on the Foods page
    S.tab = t; document.body.dataset.tab = t;
    ['today', 'foods', 'progress', 'calendar', 'goals'].forEach(function(k){ $('tab-' + k).classList.toggle('hidden', k !== t); });
    document.querySelectorAll('.tabs button').forEach(function(b){ b.classList.toggle('on', b.dataset.tab === t); });
    document.querySelectorAll('.bnav [data-k]').forEach(function(b){ b.classList.toggle('on', b.dataset.k === t); });
    store('fitTab_v1', t); render();
  }
  document.querySelectorAll('.tabs button').forEach(function(b){ b.addEventListener('click', function(){ go(b.dataset.tab); }); });
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-go]'); if (b) { go(b.dataset.go); window.scrollTo({ top: 0, behavior: 'smooth' }); } });

  /* ---------- colors & theme (shared with the other apps) ---------- */
  $('jenniBtn').addEventListener('click', function(){ var on = !document.documentElement.classList.contains('jenni'); document.documentElement.classList.toggle('jenni', on); store('jenni_v1', on ? '1' : '0'); });
  function applyTheme(){
    var t = store('theme_v1') || 'auto';
    var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.querySelectorAll('#themeSeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.theme === t); });
  }
  document.querySelectorAll('#themeSeg button').forEach(function(b){ b.addEventListener('click', function(){ store('theme_v1', b.dataset.theme); applyTheme(); }); });
  applyTheme();

  /* ---------- start ---------- */
  var startTab = store('fitTab_v1');
  go(['today', 'foods', 'recipes', 'progress', 'calendar', 'goals'].indexOf(startTab) >= 0 ? startTab : 'today');
  // A recipe link shared to the app (Android "Share" → this app), or opened as …/fitness/?url=<link>
  var sharedLink = (function(){
    var q = new URLSearchParams(location.search), t = [q.get('url'), q.get('text'), q.get('title')].join(' ');
    var m = /https?:\/\/[^\s]+/.exec(t); return m ? m[0] : '';
  })();
  if (sharedLink) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  function boot(){
    if (!API || !window.FA || FA.missing) { $('loading').hidden = true; $('setupNeeded').hidden = false; return; }
    $('loading').hidden = false;
    FA.onChange(start);
  }
  if (window.FA) boot(); else window.addEventListener('fa-ready', boot, { once: true });
  window.FIT = S;
})();
