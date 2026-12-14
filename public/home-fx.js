/* The5th home: motion layer. Progressive enhancement; does nothing with reduced motion. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia && matchMedia('(pointer: fine)').matches;
  if (RM) return;
  var D = document, root = D.documentElement;
  root.classList.add('fx');

  /* 1. Split headings into masked words */
  function split(el) {
    var i = 0;
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = D.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(D.createTextNode(' ')); return; }
            var w = D.createElement('span'); w.className = 'kW';
            var inner = D.createElement('span'); inner.className = 'kWi'; inner.textContent = p;
            inner.style.transitionDelay = (i++ * 0.07) + 's';
            w.appendChild(inner); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'SUP' && n.tagName !== 'SVG') walk(n);
      });
    })(el);
  }
  D.querySelectorAll('.kH, .kH2').forEach(split);
  var hero = D.querySelector('.kHero .kH');
  if (hero) { (D.fonts && D.fonts.ready ? D.fonts.ready : Promise.resolve()).then(function () { setTimeout(function () { hero.classList.add('go'); }, 120); }); }
  var hio = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('go'); hio.unobserve(e.target); } }); }, { threshold: 0.3 });
  D.querySelectorAll('.kH2, .kBars, .kWall, .kRail, .kOffers, .kStats, .kSteps, .kFinal, .kTL').forEach(function (el) { hio.observe(el); });

  /* 2. Hero embers (canvas) + cursor glow */
  var hs = D.querySelector('.kHero');
  if (hs) {
    var cv = D.createElement('canvas'); cv.className = 'kEmbers'; cv.setAttribute('aria-hidden', 'true'); hs.insertBefore(cv, hs.firstChild);
    var cx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), P = [], on = true;
    function size() { W = hs.clientWidth; H = hs.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function mk(y) { return { x: Math.random() * W, y: y == null ? Math.random() * H : y, r: Math.random() * 2.2 + 0.6, v: Math.random() * 0.6 + 0.25, w: Math.random() * 2 * Math.PI, a: Math.random() * 0.6 + 0.25 }; }
    size(); var N = Math.round(Math.min(90, W / 14)); for (var k = 0; k < N; k++) P.push(mk());
    addEventListener('resize', size, { passive: true });
    function tick() {
      if (on) {
        cx.clearRect(0, 0, W, H);
        for (var j = 0; j < P.length; j++) {
          var p = P[j]; p.y -= p.v; p.w += 0.02; p.x += Math.sin(p.w) * 0.35;
          if (p.y < -10) P[j] = p = mk(H + 10);
          var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          g.addColorStop(0, 'rgba(255,226,150,' + p.a + ')'); g.addColorStop(1, 'rgba(228,200,121,0)');
          cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 4, 0, 6.283); cx.fill();
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    new IntersectionObserver(function (en) { on = en[0].isIntersecting; }).observe(hs);
    if (FINE) hs.addEventListener('pointermove', function (e) { var r = hs.getBoundingClientRect(); hs.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hs.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
  }

  /* 3. Magnetic buttons */
  if (FINE) D.querySelectorAll('.kBtn, .kForm button').forEach(function (b) {
    b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; b.style.transform = 'translate(' + x * 0.22 + 'px,' + y * 0.32 + 'px)'; });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  /* 4. 3D tilt + glare */
  if (FINE) D.querySelectorAll('.kOffer, .kPhoto, .kStats > div, .kSteps li').forEach(function (c) {
    c.classList.add('kTilt');
    c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; c.style.transform = 'perspective(900px) rotateY(' + (px - 0.5) * 14 + 'deg) rotateX(' + (0.5 - py) * 12 + 'deg) translateY(-6px)'; c.style.setProperty('--gx', px * 100 + '%'); c.style.setProperty('--gy', py * 100 + '%'); });
    c.addEventListener('pointerleave', function () { c.style.transform = ''; });
  });

  /* 5. Count-up on stat cards (non-currency) */
  var cio = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      var el = e.target, m = el.textContent.match(/^(\D*)(\d+)(\D*)$/); if (!m) return;
      var pre = m[1], tg = +m[2], suf = m[3], st = null;
      (function step(ts) { if (!st) st = ts; var q = Math.min((ts - st) / 1600, 1); el.textContent = pre + Math.round(tg * (1 - Math.pow(1 - q, 4))) + suf; if (q < 1) requestAnimationFrame(step); })(performance.now());
      requestAnimationFrame(function s(ts) {});
    });
  }, { threshold: 0.6 });
  D.querySelectorAll('.kStats b').forEach(function (b) { if (b.textContent.indexOf('$') < 0 && !/[₹€]/.test(b.textContent)) cio.observe(b); });

  /* 6. Case rail: gentle auto-advance, pauses on interaction */
  var rail = D.querySelector('.kRail');
  if (rail) {
    var hold = false, t;
    ['pointerenter', 'touchstart', 'focusin'].forEach(function (ev) { rail.addEventListener(ev, function () { hold = true; }, { passive: true }); });
    ['pointerleave', 'focusout'].forEach(function (ev) { rail.addEventListener(ev, function () { hold = false; }, { passive: true }); });
    t = setInterval(function () {
      if (hold || rail.getBoundingClientRect().bottom < 0 || rail.getBoundingClientRect().top > innerHeight) return;
      var card = rail.querySelector('.kPhoto'); if (!card) return;
      var stepW = card.getBoundingClientRect().width + 18;
      if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8) rail.scrollTo({ left: 0, behavior: 'smooth' });
      else rail.scrollBy({ left: stepW, behavior: 'smooth' });
    }, 2800);
  }

  /* 7. Cursor follower */
  if (FINE) {
    var dot = D.createElement('div'), ring = D.createElement('div'); dot.className = 'kCur'; ring.className = 'kCurR';
    D.body.appendChild(ring); D.body.appendChild(dot);
    var mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)'; }, { passive: true });
    (function loop() { rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16; ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)'; requestAnimationFrame(loop); })();
    D.addEventListener('pointerover', function (e) { ring.classList.toggle('big', !!(e.target.closest && e.target.closest('a,button,input,summary,.kTilt'))); });
    D.addEventListener('pointerleave', function () { mx = my = -100; });
  }

  /* 8. Scroll-velocity marquee boost + parallax */
  var mq = D.querySelector('.kMarq__t'), last = scrollY, boost = 0, anim = mq && mq.getAnimations ? mq.getAnimations()[0] : null;
  var globe = D.querySelector('.kGlobe');
  addEventListener('scroll', function () {
    var dy = scrollY - last; last = scrollY; boost = Math.min(6, Math.abs(dy) / 8);
    if (globe) globe.style.translate = '0 ' + (globe.parentNode.getBoundingClientRect().top * -0.15) + 'px';
  }, { passive: true });
  if (anim) (function sp() { boost *= 0.92; anim.playbackRate = 1 + boost; requestAnimationFrame(sp); })();
})();
