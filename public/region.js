/* The5th regional experience: choose a country on the main site, see every USD amount in that currency.
   Product prices are set per region; other amounts (client results, comparisons) use live indicative rates. Checkout is charged in USD. */
(function () {
  'use strict';
  var KEY = 'the5th_region';
  var R = {
    us: { name: 'United States', code: 'US', cur: 'USD', sym: '$', loc: 'en-US', flag: '/flags/us.svg' },
    in: { name: 'India', code: 'IN', cur: 'INR', sym: '₹', loc: 'en-IN', flag: '/flags/in.svg' },
    eu: { name: 'Europe', code: 'EU', cur: 'EUR', sym: '€', loc: 'en-IE', flag: '/flags/eu.svg' },
    au: { name: 'Australia', code: 'AU', cur: 'AUD', sym: 'A$', loc: 'en-AU', flag: '/flags/au.svg' },
    nz: { name: 'New Zealand', code: 'NZ', cur: 'NZD', sym: 'NZ$', loc: 'en-NZ', flag: '/flags/nz.svg' },
    gl: { name: 'Global', code: 'GL', cur: 'USD', sym: '$', loc: 'en-US', flag: '/flags/gl.svg' }
  };
  var ORDER = ['us', 'in', 'eu', 'au', 'nz', 'gl'];
  var rates = null, region = 'us', suggested = null;
  var isHome = location.pathname === '/' || location.pathname === '/index.html';

  function get() { try { var v = localStorage.getItem(KEY); return R[v] ? v : null; } catch (e) { return null; } }
  function set(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    try { document.cookie = KEY + '=' + v + ';path=/;max-age=31536000;SameSite=Lax'; } catch (e) {}
  }

  /* ---------- price conversion ---------- */
  /* Our own prices per region (set by us, not converted). USD is the base price on the page. */
  var FIXED = { in: { ff: 200000, col: 59000 }, eu: { ff: 5500, col: 1997 }, au: { ff: 7500, col: 2697 }, nz: { ff: 8000, col: 2897 } };
  var TOKENS = /\$\s?(\d[\d,]*(?:\.\d+)?)([KkMm]\b)?(\+?)/g;
  var BRAND_K = '10'; /* "$10K" is part of the brand (10K Roadmap, $10K months): never converted */
  function fixedFor(reg, key) {
    var f = FIXED[reg]; if (!f || !key) return null;
    if (key === '5,500' || key === '5500') return f.ff;
    if (key === '1,997' || key === '1997') return f.col;
    if (key === '38') return Math.round(f.col / 52);
    if (key === '166') return Math.round(f.col / 12);
    if (key === '5.47') return f.col / 365 < 10 && reg !== 'in' ? Math.round(f.col / 365 * 100) / 100 : Math.round(f.col / 365);
    return null;
  }
  function sig(v) {
    if (v < 10) return Math.round(v * 100) / 100;
    if (v < 100) return Math.round(v);
    return Number(v.toPrecision(3));
  }
  /* usd: amount in USD; key: the literal digits when it is a plain price (no K/M/+), else null */
  function fmt(usd, reg, key) {
    var m = R[reg];
    if (reg === 'us' || reg === 'gl') return null;
    var fx = fixedFor(reg, key);
    if (fx != null) return m.sym + fx.toLocaleString(m.loc, { maximumFractionDigits: fx < 10 ? 2 : 0 });
    if (reg === 'in' && usd === 15000000) return '\u20B9145Cr';
    if (!rates || !rates[m.cur]) return null;
    var v = usd * rates[m.cur];
    if (reg === 'in') {
      if (v >= 1e7) { var c = v / 1e7; return m.sym + (c >= 100 ? Math.round(c) : Number(c.toPrecision(3))) + 'Cr'; }
      return m.sym + sig(v).toLocaleString('en-IN', { maximumFractionDigits: v < 10 ? 2 : 0 });
    }
    if (v >= 1e6) return m.sym + Number((v / 1e6).toPrecision(3)) + 'M';
    return m.sym + sig(v).toLocaleString(m.loc, { maximumFractionDigits: v < 10 ? 2 : 0 });
  }
  function convertText(s, reg) {
    return s.replace(TOKENS, function (all, amt, unit, plus) {
      var n = parseFloat(amt.replace(/,/g, ''));
      if (!n) return all;
      if (amt === '29' && !unit && !plus) return all; /* $29 Private Business Audit stays in USD everywhere */
      if (unit && /^k$/i.test(unit) && amt === BRAND_K) return all;
      var mult = unit ? (/^k$/i.test(unit) ? 1e3 : 1e6) : 1;
      var out = fmt(n * mult, reg, unit || plus ? null : amt);
      return out ? out + plus : all;
    });
  }
  var SKIP = 'script,style,noscript,textarea,blockquote,[data-geo-skip],.t5cc-overlay,#t5-region';
  var orig = new WeakMap();
  function walk(root, reg) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return /\$|₹|€/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      if (!orig.has(t)) orig.set(t, t.nodeValue);
      var base = orig.get(t);
      var next = convertText(base, reg);
      if (t.nodeValue !== next) t.nodeValue = next;
    });
  }
  function counters(reg) {
    var els = document.querySelectorAll('[data-count][data-prefix="$"], [data-region-counter]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], static_ = el.hasAttribute('data-region-counter');
      if (!static_) {
        if (reg === 'us' || reg === 'gl') continue;
        var c = el.cloneNode(true); c.removeAttribute('data-count');
        c.setAttribute('data-region-counter', '1');
        c.setAttribute('data-usd-text', (el.getAttribute('data-prefix') || '') + Number(el.getAttribute('data-count')).toLocaleString('en-US') + (el.getAttribute('data-suffix') || ''));
        c.textContent = c.getAttribute('data-usd-text');
        el.parentNode.replaceChild(c, el); el = c;
      }
      var want = el.getAttribute('data-usd-text');
      if (el.textContent !== want && !orig.has(el.firstChild)) el.textContent = want;
      if (el.firstChild) orig.set(el.firstChild, want);
    }
  }
  var busy = false, mo = null;
  function apply() {
    if (busy) return; busy = true;
    try {
      counters(region);
      walk(document.body, region);
      var pe = document.querySelectorAll('[data-usd-price]');
      for (var j = 0; j < pe.length; j++) {
        var el = pe[j]; if (!el.dataset.origHtml) el.dataset.origHtml = el.innerHTML;
        var loc = fmt(parseFloat(el.dataset.usdPrice), region, el.dataset.usdPrice);
        if (!loc) { el.innerHTML = el.dataset.origHtml; continue; }
        var small = el.querySelector('small'); var tail = small ? small.outerHTML : '';
        var sym = R[region].sym; el.innerHTML = '<span>' + sym + '</span>' + loc.slice(sym.length) + tail;
      }
      var notes = document.querySelectorAll('[data-geo-note]');
      for (var i = 0; i < notes.length; i++) {
        var approx = false;
        notes[i].textContent = '';
        notes[i].style.display = approx ? '' : 'none';
      }
      var chip = document.getElementById('t5-region-chip');
      if (chip) chip.innerHTML = '<img src="' + R[region].flag + '" alt="" width="20" height="15"><span>' + R[region].code + ' · ' + R[region].cur + '</span><i aria-hidden="true">▾</i>';
      document.documentElement.setAttribute('data-region', region);
    } finally { busy = false; }
  }
  function observe() {
    if (mo || !window.MutationObserver) return;
    var t = null;
    mo = new MutationObserver(function () { if (busy) return; clearTimeout(t); t = setTimeout(apply, 60); });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* ---------- UI ---------- */
  function css() {
    if (document.getElementById('t5-region-css')) return;
    var s = document.createElement('style'); s.id = 't5-region-css';
    s.textContent =
      '#t5-region{position:fixed;inset:0;z-index:2147482500;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(20,12,24,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:"Instrument Sans",system-ui,sans-serif;opacity:0;transition:opacity .3s}' +
      '#t5-region.on{opacity:1}' +
      '#t5-region .box{width:100%;max-width:520px;background:linear-gradient(180deg,#2E1A35,#231029);border:1px solid rgba(201,168,76,.45);border-radius:20px;padding:30px 26px;color:#fff;box-shadow:0 30px 80px rgba(0,0,0,.5);text-align:center;max-height:92vh;overflow:auto}' +
      '#t5-region h2{font-family:"Instrument Serif",Georgia,serif;font-weight:500;font-size:1.9rem;line-height:1.15;margin:0 0 8px;color:#fff}' +
      '#t5-region p{margin:0 0 22px;font-size:.95rem;line-height:1.55;color:rgba(255,255,255,.72)}' +
      '#t5-region .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}' +
      '#t5-region button.opt{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:18px 10px 14px;border-radius:14px;border:1px solid rgba(201,168,76,.35);background:rgba(255,255,255,.05);color:#fff;cursor:pointer;font:inherit;transition:transform .15s,border-color .15s,background .15s}' +
      '#t5-region button.opt:hover,#t5-region button.opt:focus-visible{transform:translateY(-2px);border-color:#E4C879;background:rgba(228,200,121,.12);outline:none}' +
      '#t5-region button.opt img{width:56px;height:42px;border-radius:5px;object-fit:cover;box-shadow:0 2px 8px rgba(0,0,0,.35)}' +
      '#t5-region button.opt b{font-size:1rem;font-weight:600}' +
      '#t5-region button.opt span{font-size:.78rem;color:rgba(255,255,255,.6);letter-spacing:.04em}' +
      '#t5-region button.opt em{position:absolute;top:-9px;left:50%;transform:translateX(-50%);font-style:normal;font-size:.62rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:#E4C879;color:#2E1A35;border-radius:99px;padding:3px 9px;white-space:nowrap}' +
      '#t5-region small{display:block;margin-top:18px;font-size:.74rem;line-height:1.5;color:rgba(255,255,255,.5)}' +
      '#t5-region .x{position:absolute;top:14px;right:16px;background:none;border:0;color:rgba(255,255,255,.7);font-size:1.5rem;cursor:pointer;line-height:1}' +
      '#t5-region .box{position:relative}' +
      '#t5-region-chip{display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border-radius:99px;border:1px solid rgba(176,144,47,.55);background:#FBF8F1;color:#231029;font:600 12px/1 "Instrument Sans",system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;white-space:nowrap}' +
      '#t5-region-chip img{border-radius:2px;display:block}#t5-region-chip i{font-style:normal;font-size:10px;opacity:.7}' +
      '.globalNav #t5-region-chip{background:#FBF8F1;color:#231029;border-color:#C9A84C;margin-left:14px;flex:none}' +
      '@media(max-width:1099px){.globalNav #t5-region-chip{margin-left:auto;margin-right:12px}}' +
      '#t5-region.sg .box{max-width:480px;background:#fff;color:#1A1A2E;border:0;border-radius:14px;padding:44px 34px 34px;box-shadow:0 30px 80px rgba(0,0,0,.45)}' +
      '#t5-region.sg h2{color:#2E1A35;font-size:2.4rem;margin:0 0 14px}' +
      '#t5-region.sg p{color:#403A47;font-size:1.08rem;line-height:1.55;margin:0 0 24px}' +
      '#t5-region.sg .x{color:#403A47;top:12px;right:16px;font-size:1.9rem}' +
      '#t5-region.sg button.go{display:flex;align-items:center;justify-content:center;gap:14px;width:100%;padding:15px 18px;background:#fff;border:1px solid #2E1A35;border-radius:4px;font:600 1.05rem "Instrument Sans",system-ui,sans-serif;color:#2E1A35;cursor:pointer;transition:background .15s,color .15s}' +
      '#t5-region.sg button.go:hover,#t5-region.sg button.go:focus-visible{background:#2E1A35;color:#fff;outline:none}' +
      '#t5-region.sg button.go img{width:30px;height:22px;border-radius:2px;object-fit:cover}' +
      '#t5-region.sg button.stay{display:block;margin:22px auto 0;background:none;border:0;font:500 1rem "Instrument Sans",system-ui,sans-serif;color:#2E1A35;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
      '#t5-region.sg button.more{display:block;margin:12px auto 0;background:none;border:0;font:400 .85rem "Instrument Sans",system-ui,sans-serif;color:#7a7283;cursor:pointer;text-decoration:underline;text-underline-offset:3px}' +
      '@media(max-width:520px){#t5-region .box{padding:26px 16px}#t5-region h2{font-size:1.55rem}#t5-region .grid{gap:10px}#t5-region-chip span{display:none}}';
    document.head.appendChild(s);
  }
  function closeModal() { var m = document.getElementById('t5-region'); if (m) { m.classList.remove('on'); setTimeout(function () { m.remove(); }, 300); } }
  function choose(v) {
    region = v; set(v); apply(); closeModal();
    try { window.dispatchEvent(new CustomEvent('the5th:region', { detail: { region: v, currency: R[v].cur } })); } catch (e) {}
  }
  function openModal(dismissible) {
    if (document.getElementById('t5-region')) return;
    css();
    var m = document.createElement('div'); m.id = 't5-region'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Choose your country');
    var h = '<div class="box">' + (dismissible ? '<button class="x" type="button" aria-label="Close">×</button>' : '') +
      '<h2>Where are you joining from?</h2><p>Choose your country and we will show prices and details for your region.</p><div class="grid">';
    ORDER.forEach(function (k) {
      var r = R[k];
      h += '<button class="opt" type="button" data-r="' + k + '">' + (suggested === k ? '<em>Suggested</em>' : '') + '<img src="' + r.flag + '" alt="" width="56" height="42"><b>' + r.name + '</b><span>' + r.sym + ' · ' + r.cur + '</span></button>';
    });
    h += '</div></div>';
    m.innerHTML = h; document.body.appendChild(m);
    requestAnimationFrame(function () { m.classList.add('on'); });
    m.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (b && b.dataset.r) choose(b.dataset.r);
      else if (b && b.className === 'x') closeModal();
    });
    var first = m.querySelector('button.opt[data-r="' + (suggested || region) + '"]') || m.querySelector('button.opt'); if (first) first.focus();
    if (dismissible) document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { closeModal(); document.removeEventListener('keydown', esc); } });
  }
  function openSuggest() {
    if (document.getElementById('t5-region')) return;
    var r = R[suggested]; if (!r) { openModal(false); return; }
    if (suggested === 'us') { choose('us'); return; }
    css();
    var m = document.createElement('div'); m.id = 't5-region'; m.className = 'sg'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Choose your region');
    var where = suggested === 'gl' ? 'outside our listed regions' : r.name;
    var what = suggested === 'gl' ? 'the Global site' : 'prices and details for ' + r.name;
    m.innerHTML = '<div class="box"><button class="x" type="button" aria-label="Close" data-a="stay">×</button>' +
      '<h2>Welcome</h2><p>It looks like you are visiting from ' + where + '. Would you like to see ' + what + '?</p>' +
      '<button class="go" type="button" data-a="go"><img src="' + r.flag + '" alt="" width="30" height="22"><span>Go to ' + r.name + '</span></button>' +
      '<button class="stay" type="button" data-a="stay">No thanks, stay here</button>' +
      '<button class="more" type="button" data-a="more">Choose another country</button></div>';
    document.body.appendChild(m);
    requestAnimationFrame(function () { m.classList.add('on'); });
    m.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'go') choose(suggested);
      else if (a === 'stay') choose('us');
      else if (a === 'more') { m.remove(); openModal(true); }
    });
    var g = m.querySelector('button.go'); if (g) g.focus();
  }
  function chip() {
    if (document.getElementById('t5-region-chip')) return;
    var host = document.querySelector('.globalNav .layout');
    if (!host) return;
    css();
    var b = document.createElement('button'); b.id = 't5-region-chip'; b.type = 'button'; b.setAttribute('aria-label', 'Change country and currency');
    b.addEventListener('click', function () { openModal(true); });
    var tg = host.querySelector('.gn__toggle');
    if (tg) host.insertBefore(b, tg); else host.appendChild(b);
  }
  function whenNoConsentOverlay(fn) {
    var tries = 0;
    (function tick() {
      if (!document.querySelector('.t5cc-overlay') || tries++ > 600) fn(); else setTimeout(tick, 400);
    })();
  }

  function boot() {
    var saved = get();
    if (saved) region = saved;
    fetch('/api/fx').then(function (r) { return r.json(); }).then(function (j) { rates = j.rates; apply(); }).catch(function () {});
    chip(); apply(); observe();
    if (!saved && isHome) {
      fetch('/api/geo').then(function (r) { return r.json(); }).then(function (j) { if (j && R[j.region]) suggested = j.region; }).catch(function () {})
        .then(function () { whenNoConsentOverlay(function () { if (!get()) openSuggest(); }); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.The5thRegion = { get: function () { return region; }, set: choose };
})();
