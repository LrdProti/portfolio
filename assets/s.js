/* Besucherzaehler SKINGEN STUDIO (Sammelstelle t.skingen.studio, siehe Datenschutz).
   Ohne Cookies, ohne Speicher im Browser, ohne IP: Besuche, Herkunft, Ansichten, Ziele, Ladezeiten.
   Klickpositionen und Scrolltiefe (Heatmap) nur mit Einwilligung "Analytics" (window.sgConsent.stat). */
(function () {
  var me = document.currentScript, EP = (me && me.dataset.endpoint) || 'https://t.skingen.studio/api/e', SITE = (me && me.dataset.site) || 'skingen';
  if (navigator.webdriver || /^(localhost|127\.|192\.168\.)/.test(location.hostname) && !(me && me.dataset.test)) return;
  var q = [], sent = {}, view = null, depth = 0, vis = 0, visT = document.visibilityState === 'visible' ? Date.now() : 0;
  var LABEL = { '': 'Work', work: 'Work', 'use-cases': 'Use cases', studio: 'Studio', about: 'About' };
  function viewName() {
    var path = location.pathname.replace(/\/index\.html$/, '/');
    if (path !== '/') return path;
    var h = location.hash.replace('#', '');
    if (/^use-case/.test(h)) h = 'use-cases';
    return '/ · ' + (LABEL[h] || 'Work');
  }
  function consent() { return !!(window.sgConsent && window.sgConsent.stat); }
  function push(e) { q.push(e); if (q.length >= 20) flush(); }
  function flush(beacon) {
    if (!q.length) return;
    var body = JSON.stringify({ s: SITE, u: location.href.split('#')[0].split('?')[0], w: innerWidth, e: q.splice(0, 40) });
    try {
      if (beacon && navigator.sendBeacon) navigator.sendBeacon(EP, new Blob([body], { type: 'text/plain' }));
      else fetch(EP, { method: 'POST', body: body, keepalive: true, mode: 'no-cors', headers: { 'content-type': 'text/plain' } });
    } catch (x) {}
  }
  function leaveView() { if (view && consent() && depth > 0) push({ k: 'scr', p: view, v: Math.min(100, Math.round(depth)) }); depth = 0; }
  function checkView(first) {
    var v = viewName(); if (v === view) return;
    leaveView(); view = v;
    var e = { k: 'pv', p: v };
    if (first) {
      e.l = 1; e.r = document.referrer || '';
      var sp = new URLSearchParams(location.search), u = {};
      ['source', 'medium', 'campaign', 'content'].forEach(function (k) { var x = sp.get('utm_' + k); if (x) u[k] = x; });
      if (!u.source && sp.get('ref')) u.source = sp.get('ref');
      if (u.source || u.campaign) e.u = u;
    }
    push(e); if (first) flush();
  }
  checkView(true);
  setInterval(function () { checkView(false); }, 1000);
  setInterval(function () { flush(); }, 8000);

  // Ziele (anonym gezaehlt)
  function label(el) {
    var t = el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.getAttribute('alt') || '';
    t = t.replace(/\s+/g, ' ').trim(); return t.slice(0, 48) || el.tagName.toLowerCase();
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target, a = t.closest && t.closest('a,button,summary,[data-src],[data-use-case],[role=button]');
    if (a) {
      var href = a.getAttribute('href') || '';
      if (/^mailto:/.test(href)) push({ k: 'ev', n: /workshop/i.test(href) ? 'Workshop inquiry (mail)' : 'Contact mail', p: view });
      else if (/instagram\.com|tiktok\.com|linkedin\.com|youtube\.com/.test(href)) push({ k: 'ev', n: 'Social: ' + href.match(/(instagram|tiktok|linkedin|youtube)/)[1], p: view });
      else if (/training\//.test(href)) push({ k: 'ev', n: 'Opened a free guide', p: view });
      else if (a.hasAttribute('data-src') || /^View:/.test(a.getAttribute('aria-label') || '')) push({ k: 'ev', n: 'Opened a work', p: view });
      else if (a.closest('[data-use-case]') && a.tagName === 'SUMMARY') push({ k: 'ev', n: 'Opened use case: ' + a.closest('[data-use-case]').getAttribute('data-use-case'), p: view });
    }
    if (consent()) {
      var dk = document.documentElement.classList.contains('is-d'), W = innerWidth;
      push({ k: 'clk', p: view, x: +(ev.clientX / W).toFixed(4), y: +((dk ? ev.clientY : ev.pageY) / W).toFixed(4), n: a ? label(a) : null });
    }
  }, true);
  window.addEventListener('sg:consent', function (e) { push({ k: 'ev', n: e.detail && e.detail.stat ? 'Cookie banner: accepted' : 'Cookie banner: rejected', p: view }); });

  // Scrolltiefe der aktuellen Ansicht (nur mit Einwilligung gesendet)
  document.addEventListener('scroll', function (ev) {
    var el = ev.target === document ? document.scrollingElement : ev.target;
    if (!el || !el.scrollHeight) return;
    var max = el.scrollHeight - el.clientHeight; if (max < 40) return;
    var d = 100 * (el.scrollTop + el.clientHeight) / el.scrollHeight; if (d > depth) depth = d;
  }, { capture: true, passive: true });

  // Ladezeiten (Core Web Vitals, Messung im Browser des Besuchers)
  var lcp = 0, cls = 0, inp = 0, vitDone = false;
  try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { lcp = e.startTime; }); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (x) {}
  try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (!e.hadRecentInput) cls += e.value; }); }).observe({ type: 'layout-shift', buffered: true }); } catch (x) {}
  try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.interactionId && e.duration > inp) inp = e.duration; }); }).observe({ type: 'event', buffered: true, durationThreshold: 16 }); } catch (x) {}

  function hidden() {
    if (visT) { vis += Date.now() - visT; visT = 0; }
    if (!vitDone) {
      vitDone = true;
      if (lcp) push({ k: 'vit', n: 'LCP', v: Math.round(lcp), p: view });
      push({ k: 'vit', n: 'CLS', v: +cls.toFixed(3), p: view });
      if (inp) push({ k: 'vit', n: 'INP', v: Math.round(inp), p: view });
    }
    leaveView(); depth = 0;
    push({ k: 'eng', v: Math.round(vis / 1000), p: view });
    flush(true);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') hidden(); else visT = Date.now(); });
  window.addEventListener('pagehide', hidden);
})();
