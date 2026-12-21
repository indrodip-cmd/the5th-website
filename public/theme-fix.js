/* Keeps accent-coloured text black on light backgrounds; leaves it orange on dark ones. */
(function () {
  var TARGET = /^rgba?\(\s*253,\s*125,\s*82/;
  function lum(c) { var m = c.match(/[\d.]+/g); if (!m) return null; var a = m.length > 3 ? +m[3] : 1; if (a < 0.4) return null; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; }
  function bgLum(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var cs = getComputedStyle(n), l = lum(cs.backgroundColor);
      if (l !== null) return l;
      var bi = cs.backgroundImage;
      if (bi && bi !== 'none') {
        var cols = bi.match(/rgba?\([^)]*\)/g);
        if (cols) { var s = 0, k = 0; cols.forEach(function (c) { var v = lum(c); if (v !== null) { s += v; k++; } }); if (k) return s / k; }
        return 0;
      }
    }
    return 1;
  }
  function run(root) {
    var els = (root || document.body).querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.closest('svg') || e.tagName === 'SCRIPT' || e.tagName === 'STYLE') continue;
      if (!e.firstChild || !Array.prototype.some.call(e.childNodes, function (c) { return c.nodeType === 3 && c.textContent.trim(); })) continue;
      var cs = getComputedStyle(e);
      if (TARGET.test(cs.color) && bgLum(e) > 0.6) e.style.setProperty('color', '#0A0A0A', 'important');
    }
  }
  function go() { run(); setTimeout(run, 1200); setTimeout(run, 3500); }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
