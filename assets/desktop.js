/* SKINGEN STUDIO · Desktop-Ansicht (Stand 09.12.2026)
   Startseite: Reiter Work / Use Cases / Studio / About, Videos laufen stumm, sobald sichtbar,
   Klick oeffnet Film oder Bild gross.
   Guides und Rechtsseiten: auf dem Desktop Kopfzeile, Laufband und Fusszeile wie auf der
   Startseite, Guide-Abschnitte als Text links und Bild rechts bzw. Bildreihen darunter.
   Auf dem Handy passiert hier nichts. */
// Kein Ton auf der ganzen Seite: jedes Video bleibt stumm, auch wenn jemand den Ton anschaltet.
document.addEventListener('volumechange', function (e) { var v = e.target; if (v && v.tagName === 'VIDEO' && !v.muted) v.muted = true; }, true);
(function () {
  var root = document.documentElement;
  function isPhone() {
    if (root.classList.contains('is-m')) return true;
    if (root.classList.contains('is-d')) return false;
    var w = window.innerWidth || root.clientWidth, s = Math.min(screen.width, screen.height);
    var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    return w < 640 || (coarse && s < 640);
  }

  var dk = document.getElementById('dk');
  /* Lenis (Smooth-Scroll der Mobil-Ansicht) darf hier keine Wischgesten abfangen */
  if (dk) dk.setAttribute('data-lenis-prevent', '');
  if (dk) home(); else if (!isPhone()) sub();

  /* ---------- Videos stumm abspielen, wenn sichtbar ---------- */
  function autoplay(scope) {
    var vids = scope.querySelectorAll('video.dk-auto');
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !isPhone()) {
          if (v.preload === 'none') v.preload = 'auto';
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else v.pause();
      });
    }, { threshold: 0.15 });
    vids.forEach(function (v) { io.observe(v); });
  }

  /* ---------- Startseite ---------- */
  function home() {
    var track = dk.querySelector('.dk-main');
    var panels = Array.prototype.slice.call(dk.querySelectorAll('[data-panel]'));
    var names = panels.map(function (p) { return p.dataset.panel; });
    var kickBars = function () {};
    var alias = { learn: 'use-cases', cases: 'use-cases', contact: 'about' };
    var cur = 0;

    /* Work-Raster: vorberechnete Anordnungen, passend zum Fensterformat gewaehlt */
    var J = dk.querySelector('.dk-j'), L = JSON.parse(J.dataset.layouts || '{}');
    var items = Array.prototype.slice.call(J.querySelectorAll(':scope > .dk-c'));
    var ars = items.map(function (c) { return +c.dataset.ar; });
    function arOf(t) { if (typeof t === 'number') return ars[t]; var a = arOf(t[1]), b = arOf(t[2]); return t[0] === 'h' ? a + b : 1 / (1 / a + 1 / b); }
    function build(t, parent) {
      var a = arOf(t), g = ((parent === 'h' ? a : 1 / a) * 1000).toFixed(3), el;
      if (typeof t === 'number') el = items[t];
      else { el = document.createElement('div'); el.className = 'dk-n dk-' + t[0]; el.appendChild(build(t[1], t[0])); el.appendChild(build(t[2], t[0])); }
      el.style.flex = g + ' ' + g + ' 0';
      return el;
    }
    var lastKey;
    function work() {
      var w = J.clientWidth - 12, h = J.clientHeight - 6;
      if (!w || !h) return;
      var target = w / h, key = null, best = 1e9;
      Object.keys(L).forEach(function (k) { var d = Math.abs(Math.log(+k / target)); if (d < best) { best = d; key = k; } });
      if (key === lastKey) return;
      lastKey = key;
      var t = L[key];
      J.className = 'dk-j dk-' + (typeof t === 'number' ? 'h' : t[0]);
      J.innerHTML = '';
      if (typeof t === 'number') J.appendChild(build(t, 'h'));
      else { J.appendChild(build(t[1], t[0])); J.appendChild(build(t[2], t[0])); }
    }

    /* Use Cases: sechs Panels, eins offen; Learn schiebt die anderen nach links weg */
    var casesReady = false;
    var openStrip = function () {}, closeStrip = function () {};
    function cases() {
      var c = dk.querySelector('.dk-cases');
      if (!c) return;
      var strips = c.querySelector('.feed-strips'), learnEl = c.querySelector('.feed-strip-learn');
      function finish(d) {
        clearTimeout(d._t1); clearTimeout(d._t2);
        d.classList.remove('is-closing'); strips.classList.remove('is-unlearn');
      }
      /* Learn: die Kachel wird ueber die wegfahrenden Panels breiter, nicht im Takt der anderen.
         Darum folgt das Bild pro Frame der echten Kachelbreite (nur Transform), so waechst es wie bei Create/Edit/Plan */
      function syncLearn(ms) {
        var im = learnEl && learnEl.querySelector('summary img'); if (!im || !learnEl._lw) return;
        var end = performance.now() + ms, id = ++syncLearn.n;
        im.style.setProperty('transition', 'none', 'important');
        (function f() {
          if (id !== syncLearn.n) return;
          var w = learnEl.getBoundingClientRect().width, sc = Math.max(w, learnEl._lmin) / learnEl._lw;
          im.style.transform = 'translateX(-50%) scale(' + Math.min(1, sc).toFixed(4) + ')';
          if (performance.now() < end) requestAnimationFrame(f); else { im.style.removeProperty('transition'); im.style.transform = ''; }
        })();
      }
      syncLearn.n = 0;
      /* Create/Extend/Edit/Plan/Grow: Karte und Bild wachsen mit verschiedenen Kurven. Beim ersten Oeffnen
         (alle zu) war die Karte zeitweise breiter als ihr Bild, dann blitzte am Rand eine Kante auf.
         Darum folgt das Bild beim Auf- und Zugehen pro Frame der echten Kartenbreite (nur Transform). */
      function syncStrips(ms) {
        var list = [].filter.call(c.querySelectorAll('.feed-strip'), function (d) { return d !== learnEl && d._rw && d.querySelector('summary img'); });
        var id = ++syncStrips.n, t0 = performance.now();
        list.forEach(function (d) {
          var im = d._img = d.querySelector('summary img'); d._pw = 0;
          d._from = new DOMMatrixReadOnly(getComputedStyle(im).transform).a || 1;
          d._m = parseFloat(getComputedStyle(d).getPropertyValue('--m')) || 1;
          d._to = (d.open && !d.classList.contains('is-closing')) ? d._m : d._k * d._m;
          im.style.setProperty('transition', 'none', 'important');
        });
        (function f() {
          if (id !== syncStrips.n) return;
          var p = Math.min(1, (performance.now() - t0) / ms), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
          /* erst alle Breiten lesen, dann alle schreiben: sonst rechnet der Browser pro Kachel das Layout neu */
          var ws = list.map(function (d) { return d.offsetWidth; });
          list.forEach(function (d, k) {
            var w = ws[k];
            /* Breite gilt erst im naechsten Frame: Vorlauf um die doppelte Wachstumsrate */
            var lead = d._pw ? Math.max(0, w - d._pw) * 2.2 : 0; d._pw = w;
            var cov = Math.max(w + 2 + lead, d._hmin) / d._rw;
            d._img.style.transform = 'translateX(-50%) scale(' + Math.max(d._from + (d._to - d._from) * e, cov).toFixed(4) + ')';
          });
          if (p < 1) requestAnimationFrame(f);
          else list.forEach(function (d) { d._pw = 0; var im = d.querySelector('summary img'); im.style.transform = ''; im.style.removeProperty('transition'); });
        })();
      }
      syncStrips.n = 0;
      openStrip = function (d) {
        c.querySelectorAll('.feed-strip[open]').forEach(function (o) { if (o !== d) closeStrip(o); });
        if (d.classList.contains('is-closing')) finish(d);
        d.open = true;
        if (d === learnEl) { strips.classList.add('is-learn'); syncLearn(1500); } else syncStrips(950);
      };
      closeStrip = function (d) {
        if (!d.open || d.classList.contains('is-closing')) return;
        d.classList.add('is-closing');
        if (d === learnEl) {
          /* erst Kacheln und Textblock zurueck, dann gleiten die anderen Panels wieder herein */
          d._t1 = setTimeout(function () { strips.classList.add('is-unlearn'); strips.classList.remove('is-learn'); syncLearn(1150); }, 420);
          d._t2 = setTimeout(function () { finish(d); d.open = false; }, 420 + 1100);
        } else {
          syncStrips(900);
          d._t2 = setTimeout(function () { finish(d); d.open = false; }, 900);
        }
      };
      if (!casesReady) {
        casesReady = true;
        c.querySelectorAll('.feed-hero h2 br').forEach(function (b) { b.replaceWith(' '); });
        c.querySelectorAll('.feed-strip').forEach(function (d) {
          var h3 = d.querySelector('h3'), body = d.querySelector('.feed-strip-body');
          if (h3 && body) body.dataset.t = h3.firstChild.textContent.trim();
          d.addEventListener('toggle', function () { if (d === learnEl && d.open) strips.classList.add('is-learn'); });
          /* Auf/Zu selbst steuern, damit das Schliessen genau rueckwaerts animiert */
          d.querySelector('summary').addEventListener('click', function (e) {
            e.preventDefault(); e.stopPropagation();
            if (d.open && !d.classList.contains('is-closing')) closeStrip(d); else openStrip(d);
          });
        });
        if (learnEl) {
          var side = document.createElement('div'); side.className = 'dk-lside';
          side.appendChild(learnEl.querySelector('.feed-learn'));
          /* Free-Guides-Ueberschrift sitzt rechts ueber der Leiste, links nur noch Workshops */
          learnEl.appendChild(learnEl.querySelector('.feed-guides-head'));
          learnEl.appendChild(side);
          var x = document.createElement('button'); x.type = 'button'; x.className = 'dk-learn-x'; x.setAttribute('aria-label', 'Close'); x.textContent = '\u2212';
          x.addEventListener('click', function () { closeStrip(learnEl); });
          learnEl.appendChild(x);
          var row = learnEl.querySelector('.feed-guides');
          ['prev', 'next'].forEach(function (k) {
            var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'dk-gnav ' + k; bt.setAttribute('aria-label', k === 'next' ? 'More guides' : 'Back');
            bt.textContent = k === 'next' ? '\u203a' : '\u2039';
            bt.addEventListener('click', function () { row.scrollBy({ left: (k === 'next' ? 1 : -1) * row.clientWidth * 0.6 }); });
            learnEl.appendChild(bt);
          });
          var nav = function () {
            var max = row.scrollWidth - row.clientWidth - 2;
            learnEl.querySelector('.dk-gnav.prev').disabled = row.scrollLeft < 2;
            learnEl.querySelector('.dk-gnav.next').disabled = row.scrollLeft >= max;
          };
          /* Kacheln: gleiche Hoehe, Breite nach Bildformat */
          row.querySelectorAll('a').forEach(function (a) {
            var im = a.querySelector('img'); if (!im) return;
            var set = function () { if (im.naturalWidth) a.style.setProperty('--ar', (im.naturalWidth / im.naturalHeight).toFixed(3)); };
            im.loading = 'eager'; if (im.complete) set(); else im.addEventListener('load', set);
          });
          /* Klick irgendwo ausserhalb von Kacheln, Buttons und Text schliesst Learn */
          learnEl.addEventListener('click', function (e) {
            if (!learnEl.open) return;
            if (e.target.closest('.feed-guides a, .dk-lside, .dk-gnav, .dk-learn-x')) return;
            e.preventDefault(); closeStrip(learnEl);
          });
          /* Trackpad: in der Reihe wird nur die Reihe bewegt, nie die Seite */
          /* Ist die Reihe am Anfang/Ende, gehoert die Geste der Seite (sonst kam man links nicht mehr weg).
             Eine Geste bleibt bei dem, der sie begonnen hat, bis 220 ms Ruhe ist (Trackpad-Nachlauf). */
          var wOwner = null, wT = 0;
          /* nach dem Blaettern den Rest der Geste (Nachlauf) schlucken, sonst springt die Seite zwei Panels */
          var swT = 0, swOn = false;
          /* Der Schlucker haengt nur kurz nach dem Blaettern am Fenster. Dauerhaft angemeldet zwang er JEDES
             Wischen auf der ganzen Seite durch den Haupt-Thread: das war das Haken beim Seitenwechsel. */
          function eat(e) {
            clearTimeout(swT); swT = setTimeout(unswallow, 260);
            e.preventDefault(); e.stopPropagation();
          }
          function unswallow() { swOn = false; window.removeEventListener('wheel', eat, { capture: true }); }
          function swallow() {
            if (!swOn) window.addEventListener('wheel', eat, { passive: false, capture: true });
            swOn = true; clearTimeout(swT); swT = setTimeout(unswallow, 260);
          }
          learnEl.addEventListener('wheel', function (e) {
            if (!learnEl.open) return;
            var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
            clearTimeout(wT); wT = setTimeout(function () { wOwner = null; }, 220);
            if (!wOwner) {
              var max = row.scrollWidth - row.clientWidth;
              var can = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? (dx < 0 ? row.scrollLeft > 1 : row.scrollLeft < max - 1) : true;
              wOwner = can ? 'row' : 'page';
              /* Safari haelt die Geste an der Reihe fest, auch am Rand: dann blaettern wir die Seite selbst */
              if (!can && Math.abs(dx) > 2) { go(cur + (dx > 0 ? 1 : -1), true, true); swallow(); }
            }
            if (wOwner === 'page') { e.preventDefault(); e.stopPropagation(); return; }
            e.preventDefault(); e.stopPropagation();
            row.style.scrollBehavior = 'auto'; row.scrollLeft += dx;
          }, { passive: false });
          row.addEventListener('scroll', nav); learnEl.addEventListener('toggle', function () { setTimeout(nav, 50); });
          /* Reihe mit der Maus ziehen */
          var gd = null;
          row.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') gd = { x: e.clientX, l: row.scrollLeft, m: false }; });
          window.addEventListener('pointermove', function (e) { if (!gd) return; var dx = e.clientX - gd.x; if (Math.abs(dx) > 6) gd.m = true; if (gd.m) { row.style.scrollBehavior = 'auto'; row.scrollLeft = gd.l - dx; } });
          window.addEventListener('pointerup', function () { if (gd) { row.style.scrollBehavior = ''; if (gd.m) row.dataset.dragged = '1'; gd = null; } });
          row.addEventListener('click', function (e) { if (row.dataset.dragged) { e.preventDefault(); delete row.dataset.dragged; } }, true);
          row.addEventListener('dragstart', function (e) { e.preventDefault(); });
        }
      }
      var SW = strips.clientWidth, SH = strips.clientHeight, all = c.querySelectorAll('.feed-strip'), n = all.length;
      var OW = Math.round(SW * 4.2 / (n - 1 + 4.2)), CW = SW / n;
      strips.style.setProperty('--ow', OW + 'px');
      /* Bildgroessen: offen = cover in der offenen Kachel, zu = cover in der schmalen Kachel (als Skalierung) */
      all.forEach(function (d) {
        var im = d.querySelector('summary img'); if (!im) return;
        var fit = function () {
          if (!im.naturalWidth || !SH) return;
          var ar = im.naturalWidth / im.naturalHeight, ow = OW;
          if (d === learnEl) {
            /* Learn: Bild offen auf voller Breite */
            var lw = Math.ceil(Math.max(SW + 4, (SH + 4) * ar)), lh = Math.ceil(lw / ar);
            d.style.setProperty('--iw', lw + 'px'); d.style.setProperty('--ih', lh + 'px');
            d.style.setProperty('--it', Math.floor(-(lh - SH) * 0.25) + 'px');
            /* zu = cover in der schmalen Kachel, offen = volle Breite: gleicher Zoom wie Create, Edit, Plan */
            d._lw = lw; d._lmin = (SH + 4) * ar;
            d.style.setProperty('--k', (Math.max(CW, (SH + 4) * ar) / lw).toFixed(4));
            return;
          }
          /* +4 px Zugabe, damit oben und unten nie ein Spalt bleibt: alle Kacheln schliessen buendig ab */
          var rw = Math.ceil(Math.max(ow + 6, (SH + 4) * ar)), rh = Math.ceil(rw / ar), cw = Math.max(CW + 4, (SH + 4) * ar);
          d.style.setProperty('--iw', rw + 'px');
          d.style.setProperty('--ih', rh + 'px');
          d.style.setProperty('--it', Math.floor(-(rh - SH) * 0.25) + 'px');
          d.style.setProperty('--k', (cw / rw).toFixed(4));
          d._rw = rw; d._k = cw / rw; d._hmin = (SH + 4) * ar;
        };
        if (im.complete) fit(); else im.addEventListener('load', fit, { once: true });
        /* einmal vorab dekodieren, damit das erste Aufklappen nicht auf das Bild wartet */
        if (im.decode) im.decode().catch(function () {});
      });
      if (learnEl) {
        var W = c.clientWidth;
        learnEl.style.setProperty('--side', Math.round(Math.max(340, Math.min(460, W * 0.3))) + 'px');
      }
    }
    /* Studio: Stories in voller Breite und moeglichst ganz, Film und Text darueber */
    function studio() {
      /* Studio: oben links der Film (16:9, randlos), rechts Titel und Text. Darunter die Leiste
         "Inside the Studio" als nahtloser Filmstreifen der vier Reels. Klick: von unten faehrt die Reihe
         der Reels hoch, nach oben in den Film abgeschattet (wie Learn). */
      var st = dk.querySelector('#dk-studio .dk-st');
      if (!st) return;
      var film = st.querySelector('.dk-film'), txt = st.querySelector('.dk-txt'), row = st.querySelector('.dk-row');
      var h2 = txt.querySelector('h2'), figs = [].slice.call(row.querySelectorAll('.dk-s'));
      if (!st._ins) {
        st.classList.add('dk-st2');
        var bar = document.createElement('button'); bar.type = 'button'; bar.className = 'dk-ins'; bar.setAttribute('aria-label', 'Inside the studio: open the four films');
        bar.innerHTML = '<span class="dk-ins-strips"></span><span class="dk-ins-t">Inside<br>the studio</span><span class="dk-ins-plus">+</span>';
        var strips = bar.querySelector('.dk-ins-strips');
        figs.forEach(function (f) {
          var v = f.querySelector('video'), s = document.createElement('span'); s.className = 'dk-ins-s';
          s.innerHTML = '<video class="dk-auto" muted loop playsinline preload="none" aria-hidden="true"></video><b></b>';
          s.querySelector('video').src = v.getAttribute('src'); s.querySelector('video').poster = v.getAttribute('poster');
          s.querySelector('b').textContent = (f.querySelector('.dk-bar').textContent || '').trim();
          strips.appendChild(s);
        });
        var ov = document.createElement('div'); ov.className = 'dk-ins-open';
        ov.innerHTML = '<div class="dk-ins-side"><span class="dk-ins-t">Inside the studio</span></div><button type="button" class="dk-ins-x" aria-label="Close">×</button>';
        ov.appendChild(row);
        [].forEach.call(row.querySelectorAll('.dk-s figcaption'), function (f, i) { f.setAttribute('data-n', '0' + (i + 1)); });
        st.appendChild(bar); st.appendChild(ov);
        bar.addEventListener('click', function () { st.classList.add('is-open'); });
        ov.querySelector('.dk-ins-x').addEventListener('click', function () { st.classList.remove('is-open'); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') st.classList.remove('is-open'); });
        st._ins = { bar: bar, ov: ov };
      }
      var bar = st._ins.bar, ov = st._ins.ov;
      var W = st.clientWidth, H = st.clientHeight;
      if (W <= 0 || H <= 0) return;
      function px(e, l, t, w, h) { e.style.left = Math.round(l) + 'px'; e.style.top = Math.round(t) + 'px'; e.style.width = Math.round(w) + 'px'; e.style.height = h == null ? 'auto' : Math.round(h) + 'px'; }
      /* Film: 60 % der Breite, aber die Leiste behaelt mindestens 22 % der Hoehe */
      var vw = Math.round(W * 0.6), vh = Math.round(vw * 9 / 16), minBar = Math.round(H * 0.22);
      if (vh > H - minBar) { vh = H - minBar; vw = Math.round(vh * 16 / 9); }
      px(film, 0, 0, vw, vh);
      px(bar, 0, vh, W, H - vh);
      bar.style.setProperty('--side', Math.round(Math.max(300, Math.min(400, W * 0.25))) + 'px');
      /* Text rechts neben dem Film */
      var pad = Math.round(Math.max(24, (W - vw) * 0.06)), cw = W - vw - 2 * pad;
      px(txt, vw + pad, 0, cw, null);
      h2.style.setProperty('font-size', '400px', 'important');
      h2.style.setProperty('font-size', Math.min(72, 400 * cw / (h2.scrollWidth || 1) * 0.995) + 'px', 'important');
      var top = Math.round(vh * 0.04), room = vh - top - Math.round(vh * 0.03);
      txt.style.columnCount = 'auto';
      var lo = 8, hi = 18;
      for (var i = 0; i < 12; i++) {
        var m = (lo + hi) / 2; txt.style.setProperty('--pf', m + 'px');
        if (txt.offsetHeight <= room) lo = m; else hi = m;
      }
      txt.style.setProperty('--pf', lo + 'px');
      txt.style.top = top + 'px';
      /* Aufgeklappt: Reels als Karten (4:5) unten, so gross, dass alle vier passen */
      var side = Math.round(Math.max(300, Math.min(380, W * 0.24))), gap = 10, fade = 150;
      var ch = Math.round(Math.min(H * 0.52, ((W - side - 40 - 3 * gap) / 4) / 0.8)), cwd = Math.round(ch * 0.8);
      ov.style.setProperty('--ch', ch + 'px'); ov.style.setProperty('--cw', cwd + 'px');
      ov.style.setProperty('--side', side + 'px'); ov.style.setProperty('--fade', fade + 'px');
      /* O3 Editorial: ganze Flaeche schwarz, Titel oben, Karten mit Text darunter */
      var top3 = Math.round(Math.max(70, H * 0.12)), capH = Math.round(Math.max(135, H * 0.2));
      ov.style.setProperty('--top', top3 + 'px');
      ov.style.setProperty('--ch', Math.max(160, H - top3 - capH) + 'px');
      ov.style.setProperty('--cw', Math.floor((W - 60 - 30) / 4) + 'px');
      ov.style.height = '';
    }
    function learn() { cases(); studio(); }

    /* Reels: Fortschrittsbalken laeuft weich mit dem Video */
    (function () {
      var bars = [].slice.call(dk.querySelectorAll('#dk-studio .dk-s')).map(function (f) { return [f.querySelector('video'), f.querySelector('.dk-bar i')]; });
      /* nur solange die Studio-Seite sichtbar ist: der Dauer-Loop hat sonst bei jedem Wischen mitgerechnet */
      var on = false;
      function tick() {
        if (names[cur] !== 'studio' || track.classList.contains('is-moving')) { on = false; return; }
        bars.forEach(function (b) { var v = b[0]; if (v && b[1] && v.duration) b[1].style.setProperty('--p', (v.currentTime / v.duration).toFixed(4)); });
        requestAnimationFrame(tick);
      }
      kickBars = function () { if (!on && bars.length && names[cur] === 'studio') { on = true; requestAnimationFrame(tick); } };
    })();

    function mark(i) {
      cur = i;
      dk.querySelectorAll('.dk-nav a').forEach(function (a) {
        if (a.dataset.tab === names[i]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      clearTimeout(mark.t);
      mark.t = setTimeout(function () { var h = '#' + names[cur]; if (location.hash !== h) history.replaceState(null, '', h); }, 400);
    }
    /* Eigene, weiche Seitenbewegung (statt Browser-Snap, der auf dem Trackpad hakt) */
    var anim = 0;
    function stopGlide(keep) { if (anim) cancelAnimationFrame(anim); anim = 0; if (!keep) track.classList.remove('is-glide'); }
    function glide(to, inOut) {
      stopGlide(true);   // Snap nicht kurz einschalten, sonst springt es zurueck
      var from = track.scrollLeft, d = to - from, t0 = 0;
      if (Math.abs(d) < 1) { track.scrollLeft = to; track.classList.remove('is-glide'); return; }
      track.classList.add('is-glide');
      var dur = Math.min(900, (inOut ? 520 : 460) + Math.abs(d) / track.clientWidth * 140);
      function step(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        var e = inOut ? (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2) : 1 - Math.pow(1 - p, 3);
        track.scrollLeft = from + d * e;
        anim = p < 1 ? requestAnimationFrame(step) : 0;
        if (!anim) track.classList.remove('is-glide');
      }
      anim = requestAnimationFrame(step);
    }
    function go(i, smooth, fromGesture) {
      i = Math.max(0, Math.min(names.length - 1, i));
      if (smooth) glide(i * track.clientWidth, !fromGesture); else { stopGlide(); track.scrollLeft = i * track.clientWidth; }
      mark(i);
    }
    function fromHash(smooth) {
      var h = (location.hash || '').replace('#', '');
      if (h.indexOf('use-case-') === 0) {
        var d = dk.querySelector('.dk-cases [data-use-case="' + h.slice(9) + '"]');
        if (d) { openStrip(d); setTimeout(function () { d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 450); }
      }
      if (h === 'learn') { var ln = dk.querySelector('.dk-cases .feed-strip-learn'); if (ln) { openStrip(ln); setTimeout(function () { ln.scrollIntoView({ block: 'start' }); }, 450); } }
      if (h.indexOf('use-case') === 0) h = 'use-cases';
      var i = names.indexOf(alias[h] || h);
      go(i < 0 ? 0 : i, smooth);
    }
    dk.querySelectorAll('[data-tab]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); go(names.indexOf(a.dataset.tab), true); });
    });
    var st;
    track.addEventListener('scroll', function () {
      var i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== cur) mark(i);
      track.classList.add('is-moving');
      clearTimeout(st); st = setTimeout(function () { track.classList.remove('is-moving'); kickBars(); }, 150);
    }, { passive: true });
    window.addEventListener('hashchange', function () { fromHash(true); });
    document.addEventListener('keydown', function (e) {
      if (lb.open || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1, true); }
    });

    /* Trackpad: natives Scrollen mit Schwung und Einrasten (CSS scroll-snap). Die Adresszeile (#name)
       wird erst gesetzt, wenn die Bewegung steht: history.replaceState mitten im Wischen bremst Safari aus. */

    /* Mit der Maus ziehen wie Wischen */
    var drag = null, moved = false;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest('.feed-guides')) return;
      stopGlide();
      drag = { x: e.clientX, left: track.scrollLeft }; moved = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 8) { moved = true; track.classList.add('is-drag'); }
      if (moved) track.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, start = cur; drag = null;
      if (!moved) return;
      track.classList.remove('is-drag');
      go(Math.abs(dx) > track.clientWidth * 0.12 ? start - Math.sign(dx) : start, true);
    });
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { work(); learn(); track.scrollLeft = cur * track.clientWidth; }, 100);
    });
    work(); learn(); fromHash(false);
    setTimeout(kickBars, 300);
    autoplay(dk);

    var lb = dk.querySelector('.dk-lb'), box = lb.querySelector('.dk-lb-in'), copy = lb.querySelector('.feed-project-copy');
    var back = lb.querySelector('.dk-lb-x');
    dk.addEventListener('click', function (e) {
      var b = e.target.closest('.dk-open');
      if (!b) return;
      box.innerHTML = ''; copy.innerHTML = '';
      if (b.dataset.src) {
        var v = document.createElement('video');
        v.src = b.dataset.src; v.poster = b.dataset.poster || ''; v.controls = true; v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.autoplay = true; v.playsInline = true; v.loop = true;
        box.appendChild(v);
      } else {
        var i = document.createElement('img'); i.src = b.dataset.img; i.alt = ''; box.appendChild(i);
      }
      var tpl = b.parentNode.querySelector('template.dk-copy');
      if (tpl) copy.appendChild(tpl.content.cloneNode(true));
      copy.hidden = !tpl;
      back.textContent = b.closest('#dk-studio') ? 'Back to Studio' : 'Back to Work';
      if (lb.open) lb.close(); lb.show();
      lb.scrollTop = 0;
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.open) lb.close(); });
    document.addEventListener('click', function (e) { if (lb.open && e.target.closest('.dk-head a, .dk-foot a')) lb.close(); });
    lb.addEventListener('close', function () { box.innerHTML = ''; copy.innerHTML = ''; });
    lb.addEventListener('click', function (e) {
      var cl = e.target.closest('.feed-case-link');
      if (cl) { e.preventDefault(); lb.close(); location.hash = cl.getAttribute('href'); }
    });
  }

  /* ---------- Guides und Rechtsseiten ---------- */
  function sub() {
    root.classList.add('gd');
    var base = /\/training\//.test(location.pathname) ? '../' : '';
    var A = base + 'assets/';
    var mail = 'mailto:contact@skingen.studio?subject=Project%20inquiry';
    var fm = document.querySelector('.feed-mail'); if (fm) mail = fm.getAttribute('href');
    var soc = document.querySelector('.feed-social');
    var tick = '';
    for (var k = 0; k < 8; k++) tick += '<span>SKINGEN STUDIO</span><i></i><span>At the forefront of technology and visual storytelling</span><i></i>';
    var active = base ? 'use-cases' : '';
    var nav = [['work', 'Work'], ['use-cases', 'Use Cases'], ['studio', 'Studio'], ['about', 'About']].map(function (n) {
      return '<a href="' + base + './#' + n[0] + '"' + (n[0] === active ? ' aria-current="page"' : '') + '>' + n[1] + '</a>';
    }).join('');
    var head = document.createElement('div');
    head.className = 'dk';
    head.innerHTML = '<header class="dk-head"><a class="dk-brand" href="' + base + './#work" aria-label="SKINGEN STUDIO"><img src="' + A + 'logo-skingen.png" alt="SKINGEN STUDIO"></a>' +
      '<p class="dk-label"><b>SKINGEN STUDIO</b><span>AIGC Creative Studio</span></p><nav class="dk-nav" aria-label="Main">' + nav + '</nav>' +
      '<a class="dk-btn dk-contact" href="' + mail + '">contact</a></header>';
    document.body.insertBefore(head, document.body.firstChild);
    var foot = document.createElement('div');
    foot.className = 'dk';
    foot.innerHTML = '<div class="dk-bottom"><div class="dk-tick" aria-hidden="true"><div>' + tick + '</div></div>' +
      '<footer class="dk-foot"><img src="' + A + 'logo-skingen-white.png" alt="SKINGEN STUDIO"><a class="dk-mail" href="' + mail + '"><span>Business Inquiries</span><b>contact@skingen.studio</b></a>' +
      '<span class="dk-soc">' + (soc ? soc.innerHTML : '') + '</span><span class="dk-meta"><a href="' + base + 'imprint.html">Imprint</a><a href="' + base + 'privacy.html">Privacy</a>' +
      '<a href="#cookie-settings" data-cookie-settings>Cookie settings</a><span>&#169; 2026 SKINGEN STUDIO</span></span></footer></div>';
    var main = document.querySelector('main');
    main.parentNode.insertBefore(foot, main.nextSibling);

    /* Back-Knopf wie in den Work-Pop-ups ("back to work"): Guides fuehren zurueck zu den Use Cases, ohne Pfeil */
    var fb = document.querySelector('.feed-float-back');
    if (fb) fb.textContent = /\/training\//.test(location.pathname) ? 'back to use cases' : 'back';
    var legal = document.querySelector('main.legal');
    if (legal) {
      var h1 = legal.querySelector('h1'), wrap = document.createElement('div');
      wrap.className = 'dk-lg';
      while (h1 && h1.nextSibling) wrap.appendChild(h1.nextSibling);
      legal.appendChild(wrap);
      /* Ueberschrift bleibt immer mit ihrem ersten Absatz zusammen (nie allein am Spaltenende) */
      [].slice.call(wrap.querySelectorAll(':scope > h2')).forEach(function (h) {
        var g = document.createElement('div'); g.className = 'dk-lgh';
        wrap.insertBefore(g, h); g.appendChild(h);
        if (g.nextElementSibling && g.nextElementSibling.tagName !== 'H2') g.appendChild(g.nextElementSibling);
      });
      /* Alles auf eine Bildschirmseite: groesste Schrift, bei der nichts gescrollt werden muss */
      var fitLegal = function () {
        var de = document.documentElement, lo = 8, hi = 15;
        for (var i = 0; i < 10; i++) {
          var m = (lo + hi) / 2; legal.style.setProperty('--lf', m + 'px');
          if (de.scrollHeight <= innerHeight) lo = m; else hi = m;
        }
        legal.style.setProperty('--lf', lo + 'px');
      };
      fitLegal();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLegal);
      var lt; window.addEventListener('resize', function () { clearTimeout(lt); lt = setTimeout(fitLegal, 120); });
    }
    var art = document.querySelector('article');
    if (art) guide(art);
  }

  function ratioOf(m) {
    if (m.tagName === 'VIDEO') return m.videoWidth ? m.videoWidth / m.videoHeight : 16 / 9;
    var w = +m.getAttribute('width'), h = +m.getAttribute('height');
    return w && h ? w / h : (m.naturalWidth ? m.naturalWidth / m.naturalHeight : 1);
  }

  function guide(art) {
    var cv = art.querySelector('.cv'), ht = art.querySelector('.ht');
    if (cv && ht) {
      var hero = document.createElement('div'); hero.className = 'g8-hero';
      art.insertBefore(hero, cv); hero.appendChild(ht); hero.appendChild(cv);
    }
    var toc = art.querySelector('.toc'), cta = art.querySelector('.cta');
    var secs = art.querySelectorAll(':scope > section.sl'), multi = [];
    secs.forEach(function (s, k) {
      if (k % 2 === 0 && !s.classList.contains('faq')) s.classList.add('dk-dark');
      var media = Array.prototype.filter.call(s.children, function (c) { return c.tagName === 'IMG' || c.tagName === 'VIDEO'; });
      var t = document.createElement('div'); t.className = 'g8-t';
      media.forEach(function (m) { m.remove(); if (m.tagName === 'IMG') m.loading = 'eager'; });
      while (s.firstChild) t.appendChild(s.firstChild);
      s.appendChild(t);
      if (s.classList.contains('sh')) {
        var side = document.createElement('div'); side.className = 'g8-side';
        if (toc) side.appendChild(toc);
        if (cta) side.appendChild(cta);
        s.appendChild(side);
      } else if (media.length === 1) {
        var box = document.createElement('div'); box.className = 'g8-m';
        box.appendChild(media[0]); s.appendChild(box);
        var fit = function () { box.classList.toggle('g8-tall', ratioOf(media[0]) < 1.1); };
        fit(); media[0].addEventListener('loadedmetadata', fit);
      } else if (media.length > 1) {
        s.classList.add('g8-multi');
        var h = document.createElement('div'), b = document.createElement('div');
        h.className = 'g8-h'; b.className = 'g8-b';
        Array.prototype.slice.call(t.childNodes).forEach(function (n) {
          var head = n.nodeType === 1 && (n.tagName === 'H2' || (n.classList && n.classList.contains('kt') && !h.querySelector('h2')));
          (head || (!h.querySelector('h2') && n.nodeType !== 1) ? h : b).appendChild(n);
        });
        t.appendChild(h); t.appendChild(b);
        var rows = document.createElement('div'); rows.className = 'g8-rows'; s.appendChild(rows);
        multi.push({ s: s, rows: rows, media: media });
        media.forEach(function (m) { if (m.tagName === 'VIDEO') m.addEventListener('loadedmetadata', layout); });
      } else {
        s.classList.add('g8-one');
      }
    });
    var end = document.createElement('div'); end.className = 'g8-end';
    var faq = art.querySelector(':scope > section.faq');
    var rest = Array.prototype.filter.call(art.children, function (c) { return c.matches('.cta, .nx, .au'); });
    if (rest.length) { art.insertBefore(end, rest[0]); rest.forEach(function (c) { end.appendChild(c); }); }

    function layout() {
      multi.forEach(function (o) {
        var width = o.s.clientWidth - 144, target = 430, gap = 12, html = [], row = [];
        var ars = o.media.map(ratioOf);
        o.rows.innerHTML = '';
        function flush() {
          var S = row.reduce(function (a, i) { return a + ars[i]; }, 0);
          var h = (width - gap * (row.length - 1)) / S;
          if (h > target * 1.35) h = target * 1.15;
          var r = document.createElement('div'); r.className = 'g8-r'; r.style.height = h.toFixed(1) + 'px';
          row.forEach(function (i) { var c = document.createElement('div'); c.style.width = (h * ars[i]).toFixed(1) + 'px'; c.appendChild(o.media[i]); r.appendChild(c); });
          o.rows.appendChild(r); row = [];
        }
        for (var i = 0; i < o.media.length; i++) {
          row.push(i);
          var S = row.reduce(function (a, j) { return a + ars[j]; }, 0);
          if ((width - gap * (row.length - 1)) / S <= target) flush();
        }
        if (row.length) flush();
      });
    }
    layout();
    var t0; window.addEventListener('resize', function () { clearTimeout(t0); t0 = setTimeout(layout, 120); });
  }
})();
