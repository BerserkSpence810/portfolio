/*
 * 1031gigi portfolio: progressive enhancements only.
 * All page content is static HTML. This script never writes HTML strings
 * (no innerHTML / insertAdjacentHTML / document.write), so the site can run
 * under a strict CSP with Trusted Types enforced. It stores nothing and
 * makes no network requests.
 */
(function () {
  'use strict';

  // Loaded in <head> without defer so this class is set before first paint.
  document.documentElement.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* ---------- Packet anatomy figure ---------- */
  // A valid Ethernet/IPv4/TCP frame (checksums verified) carrying an HTTP request line.
  // Addresses: locally administered MACs, 192.168.0.0/16 and 203.0.113.0/24 (TEST-NET-3).
  var LAYERS = [
    { key: 'eth', name: 'Ethernet', hex: '02 00 5e 10 00 aa 02 00 5e 10 00 bb 08 00',
      summary: '02:00:5e:10:00:bb to 02:00:5e:10:00:aa, type IPv4' },
    { key: 'ip', name: 'IPv4', hex: '45 00 00 38 1c 46 40 00 40 06 20 bd c0 a8 01 0a cb 00 71 0a',
      summary: '192.168.1.10 to 203.0.113.10, TTL 64, protocol TCP' },
    { key: 'tcp', name: 'TCP', hex: 'c3 52 00 50 6a 2f 1e 90 9b 04 11 e2 50 18 fa f0 ec 2e 00 00',
      summary: 'port 50002 to 80, flags PSH ACK, window 64240' },
    { key: 'pay', name: 'HTTP', hex: '47 45 54 20 2f 20 48 54 54 50 2f 31 2e 31 0d 0a',
      summary: 'GET / HTTP/1.1' }
  ];

  function initPacket() {
    var fig = document.getElementById('packet');
    var hex = document.getElementById('hex');
    var layerGroup = document.getElementById('layers');
    var decoded = document.getElementById('decoded');
    if (!fig || !hex || !layerGroup || !decoded) return;

    var buttons = [];
    var rows = [];
    var narrow = window.matchMedia('(max-width: 600px)');

    LAYERS.forEach(function (layer) {
      var btn = el('button', '');
      btn.type = 'button';
      btn.dataset.layer = layer.key;
      btn.setAttribute('aria-pressed', 'false');
      btn.appendChild(el('i', 'swatch c-' + layer.key));
      btn.appendChild(document.createTextNode(layer.name));
      layerGroup.appendChild(btn);
      buttons.push(btn);

      var dt = el('dt', '', layer.name);
      var dd = el('dd', '', layer.summary);
      dt.dataset.layer = dd.dataset.layer = layer.key;
      decoded.appendChild(dt);
      decoded.appendChild(dd);
      rows.push(dt, dd);
    });

    function renderHex() {
      var perRow = narrow.matches ? 8 : 16;
      var bytes = [];
      LAYERS.forEach(function (layer) {
        layer.hex.split(' ').forEach(function (b) { bytes.push({ b: b, key: layer.key }); });
      });
      var frag = document.createDocumentFragment();
      for (var i = 0; i < bytes.length; i += perRow) {
        var row = el('div', 'hex-row');
        row.appendChild(el('span', 'hex-off', i.toString(16).padStart(4, '0')));
        var cells = el('span', 'hex-bytes');
        bytes.slice(i, i + perRow).forEach(function (item, j) {
          var span = el('span', 'b l-' + item.key, item.b);
          span.style.setProperty('--i', String(i + j));
          cells.appendChild(span);
        });
        row.appendChild(cells);
        frag.appendChild(row);
      }
      hex.replaceChildren(frag);
    }
    renderHex();
    narrow.addEventListener('change', renderHex);

    function setActive(key) {
      if (key) fig.dataset.active = key; else delete fig.dataset.active;
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.layer === key)); });
      rows.forEach(function (r) { r.classList.toggle('on', r.dataset.layer === key); });
    }

    // Auto-cycle through the layers while the figure is visible, until the visitor takes over.
    var idx = -1, timer = null, visible = false, hovering = false, userChose = false;
    function canCycle() {
      return visible && !hovering && !userChose && !reduceMotion.matches && document.visibilityState === 'visible';
    }
    function tick() { idx = (idx + 1) % LAYERS.length; setActive(LAYERS[idx].key); }
    function update() {
      if (canCycle() && !timer) { timer = window.setInterval(tick, 2600); }
      else if (!canCycle() && timer) { window.clearInterval(timer); timer = null; }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        userChose = true;
        var key = btn.dataset.layer;
        setActive(fig.dataset.active === key ? null : key);
        update();
      });
    });
    hex.addEventListener('mouseover', function (e) {
      var target = e.target.closest && e.target.closest('.b');
      if (!target) return;
      var match = /l-(\w+)/.exec(target.className);
      if (match) setActive(match[1]);
    });
    fig.addEventListener('mouseenter', function () { hovering = true; update(); });
    fig.addEventListener('mouseleave', function () { hovering = false; update(); });
    fig.addEventListener('focusin', function () { hovering = true; update(); });
    fig.addEventListener('focusout', function (e) {
      if (!fig.contains(e.relatedTarget)) { hovering = false; update(); }
    });
    document.addEventListener('visibilitychange', update);
    reduceMotion.addEventListener('change', update);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        update();
      }, { threshold: 0.4 }).observe(fig);
    }
  }

  /* ---------- Hero entrance ---------- */
  function initReveal() {
    var items = document.querySelectorAll('.hero .pre');
    window.requestAnimationFrame(function () {
      items.forEach(function (node, i) {
        node.style.transitionDelay = (i * 90) + 'ms';
        node.classList.add('in');
      });
    });
  }

  /* ---------- Section headings: short scramble when first scrolled into view ---------- */
  var GLYPHS = '01<>/\\[]{}=+*#%';
  function scramble(node, duration) {
    var text = node.dataset.text;
    var reveal = Array.prototype.map.call(text, function (_, i) {
      return (i / text.length) * 0.55 + Math.random() * 0.45;
    });
    var start = performance.now();
    function frame(now) {
      var p = Math.min((now - start) / duration, 1);
      var out = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        out += (ch === ' ' || p >= reveal[i]) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      node.textContent = out;
      if (p < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }
  function initHeadings() {
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        scramble(entry.target.querySelector('.scramble'), 650);
      });
    }, { threshold: 0.8 });
    document.querySelectorAll('[data-decrypt]').forEach(function (h) {
      // Screen readers get the real text; the animated copy is hidden from them.
      var text = h.textContent;
      var visual = el('span', 'scramble', text);
      visual.setAttribute('aria-hidden', 'true');
      visual.dataset.text = text;
      h.replaceChildren(el('span', 'sr', text), visual);
      io.observe(h);
    });
  }

  /* ---------- Nav: background on scroll, current section ---------- */
  function initNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 16); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (!('IntersectionObserver' in window)) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('nav a[href^="#"]'));
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = map[entry.target.id];
        if (link) link.classList.toggle('is-active', entry.isIntersecting);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) io.observe(section);
    });
  }

  /* ---------- Background dot grid that brightens near the pointer ---------- */
  function initGrid() {
    var canvas = document.getElementById('grid');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var GAP = 30, RADIUS = 180;
    var w = 0, h = 0, raf = 0;
    var target = { x: -1e4, y: -1e4 }, pos = { x: -1e4, y: -1e4 };
    var interactive = !reduceMotion.matches && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var x = GAP / 2; x < w; x += GAP) {
        for (var y = GAP / 2; y < h; y += GAP) {
          var d = Math.hypot(x - pos.x, y - pos.y);
          var t = d < RADIUS ? 1 - d / RADIUS : 0;
          if (t > 0) {
            var e = t * t, s = 1.4 + e * 1.4;
            ctx.fillStyle = 'rgba(166,140,255,' + (0.05 + e * 0.38).toFixed(3) + ')';
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.035)';
            ctx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
          }
        }
      }
    }
    // The loop only runs while the glow is still easing toward the pointer.
    function step() {
      var dx = target.x - pos.x, dy = target.y - pos.y;
      if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) { raf = 0; return; }
      pos.x += dx * 0.14; pos.y += dy * 0.14;
      draw();
      raf = window.requestAnimationFrame(step);
    }
    function kick() { if (!raf) raf = window.requestAnimationFrame(step); }

    window.addEventListener('resize', resize, { passive: true });
    resize();
    if (!interactive) return;
    window.addEventListener('pointermove', function (e) {
      if (pos.x < -9000) { pos.x = e.clientX; pos.y = e.clientY; }
      target.x = e.clientX; target.y = e.clientY;
      kick();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () {
      target.x = target.y = pos.x = pos.y = -1e4;
      draw();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initPacket();
    initReveal();
    initHeadings();
    initNav();
    initGrid();
  });
})();
