/* Edgine Studio — shared behaviour. No dependencies, no tracking. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- language ---------- */
  function setLang(l) {
    root.setAttribute('data-lang', l);
    root.lang = l;
    try { localStorage.setItem('edgine-lang', l); } catch (e) {}
    document.querySelectorAll('.lang-btn').forEach(function (b) { b.textContent = l === 'it' ? 'EN' : 'IT'; });
  }
  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', function () { setLang(root.getAttribute('data-lang') === 'en' ? 'it' : 'en'); });
  });
  setLang(root.getAttribute('data-lang') || 'it');

  /* ---------- header ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var menu = document.querySelector('.menu-btn');
  if (menu) menu.addEventListener('click', function () {
    var open = document.body.classList.toggle('nav-open');
    menu.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  });

  /* ---------- reveal + counters ---------- */
  function count(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = (el.getAttribute('data-count').split('.')[1] || '').length;
    var pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = pre + target.toFixed(dec) + suf; return; }
    var t0 = null, dur = 1600;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (target * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var targets = document.querySelectorAll('.reveal, [data-count]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.hasAttribute('data-count')) count(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('in'); if (t.hasAttribute('data-count')) count(t); });
  }

  /* ---------- work filter ---------- */
  var chips = document.querySelectorAll('.chip[data-filter]');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var f = c.getAttribute('data-filter');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c); });
      document.querySelectorAll('.work').forEach(function (w) {
        var tags = (w.getAttribute('data-tags') || '').split(' ');
        w.classList.toggle('hide', f !== 'all' && tags.indexOf(f) === -1);
      });
    });
  });

  /* ---------- footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });

  /* ---------- embedding-space canvas ----------
     Points from different data sources (orders, defects, customers, products)
     drift into shared clusters: a visual metaphor for one embedding space. */
  document.querySelectorAll('canvas[data-embed]').forEach(function (cv) {
    var ctx = cv.getContext('2d');
    var cols = ['#4652E4', '#528FD0', '#59D1B5', '#8FA2FF'];
    var W, H, dpr, pts = [], centers = [], mouse = { x: -999, y: -999 };
    var dense = cv.getAttribute('data-embed') === 'dense';

    function layout() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var right = W > 860 ? 0.62 : 0.15;
      centers = [
        { x: W * (right + 0.06), y: H * 0.3 }, { x: W * (right + 0.26), y: H * 0.42 },
        { x: W * (right + 0.1), y: H * 0.72 }, { x: W * (right + 0.3), y: H * 0.78 }
      ];
      var n = Math.round(Math.min(W * H / (dense ? 5200 : 7000), 220));
      pts = [];
      for (var i = 0; i < n; i++) {
        var c = i % 4;
        pts.push({
          x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, c: c,
          ox: (Math.random() - 0.5) * W * 0.17, oy: (Math.random() - 0.5) * H * 0.2,
          r: 1.2 + Math.random() * 2.2, ph: Math.random() * 6.28
        });
      }
    }

    var t = 0, visible = true;
    function frame() {
      if (!visible) { requestAnimationFrame(frame); return; }
      t += 0.004;
      ctx.clearRect(0, 0, W, H);
      // settle factor oscillates slowly: scattered raw data -> organised space -> back
      var settle = reduce ? 1 : 0.5 + 0.5 * Math.sin(t * 0.9 - 1.2);
      settle = Math.max(0, Math.min(1, settle * 1.3));
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], ce = centers[p.c];
        var tx = ce.x + p.ox + Math.cos(t * 3 + p.ph) * 14;
        var ty = ce.y + p.oy + Math.sin(t * 3 + p.ph) * 14;
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14000) { p.vx += dx / Math.sqrt(d2 + 1) * 0.6; p.vy += dy / Math.sqrt(d2 + 1) * 0.6; }
        p.vx += (tx - p.x) * 0.0025 * settle + Math.cos(t * 2 + p.ph * 3) * 0.04 * (1 - settle);
        p.vy += (ty - p.y) * 0.0025 * settle + Math.sin(t * 2 + p.ph * 2) * 0.04 * (1 - settle);
        p.vx *= 0.94; p.vy *= 0.94;
        if (!reduce) { p.x += p.vx; p.y += p.vy; } else { p.x = tx; p.y = ty; }
      }
      // links between near neighbours of the same cluster
      ctx.lineWidth = 0.7;
      for (var a = 0; a < pts.length; a++) {
        for (var b = a + 1; b < pts.length; b++) {
          var A = pts[a], B = pts[b];
          var ddx = A.x - B.x, ddy = A.y - B.y, dd = ddx * ddx + ddy * ddy;
          if (dd < 3600) {
            var al = (1 - dd / 3600) * (A.c === B.c ? 0.35 : 0.08);
            ctx.strokeStyle = 'rgba(120,160,230,' + al + ')';
            ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
          }
        }
      }
      for (var k = 0; k < pts.length; k++) {
        var q = pts[k];
        ctx.fillStyle = cols[q.c];
        ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduce) requestAnimationFrame(frame);
    }
    layout();
    window.addEventListener('resize', function () { clearTimeout(cv._rt); cv._rt = setTimeout(layout, 200); });
    cv.parentElement.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    cv.parentElement.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(cv);
    }
    if (reduce) { for (var s = 0; s < 1; s++) frame(); } else requestAnimationFrame(frame);
  });
})();
