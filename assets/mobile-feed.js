(() => {
  const feed = document.querySelector('.mobile-feed');
  const nav = feed.querySelector('.feed-nav');
  const buttons = Array.from(nav.querySelectorAll('button'));
  const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  const surface = feed.querySelector('.feed-panels');
  surface.append(...panels);
  const ending = feed.querySelector('.feed-ending-template');
  const claimSize = new ResizeObserver(entries => {
    entries.forEach(({ target, borderBoxSize }) => {
      const height = borderBoxSize[0].blockSize;
      if (height) target.closest('.feed-panel').style.setProperty('--feed-claim-height', `${height}px`);
    });
  });
  const footerSize = new ResizeObserver(entries => {
    entries.forEach(({ target, borderBoxSize }) => {
      const height = borderBoxSize[0].blockSize;
      if (height) target.closest('.feed-panel').style.setProperty('--feed-footer-height', `${height}px`);
    });
  });
  panels.forEach(panel => {
    const content = document.createElement('div');
    content.className = 'feed-content';
    content.append(...panel.children);
    const { content: endingCopy } = ending.cloneNode(true);
    const claim = endingCopy.querySelector('.feed-claim');
    content.append(claim);
    const footer = endingCopy.querySelector('.feed-footer');
    panel.append(content, endingCopy);
    footerSize.observe(footer);
    claimSize.observe(claim);
  });
  const work = panels[0];
  const films = Array.from(work.querySelectorAll('.feed-film'));
  const detail = feed.querySelector('.feed-project');
  const detailVideo = detail.querySelector('video');
  const detailCopy = detail.querySelector('.feed-project-copy');
  const visibleVideos = new Set();
  const phone = () => document.documentElement.classList.contains('is-m');
  let active = 0;

  function syncPlayback() {
    syncStudio();
    const canPlay = active === 0 && phone() && !document.hidden && !detail.open;
    films.forEach(film => {
      const video = film.querySelector('video');
      if (canPlay && visibleVideos.has(video)) {
        if (video.paused) video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  // Studio- und Use-Case-Film laufen nur, solange ihr Reiter sichtbar ist.
  const panelVideos = Array.from(feed.querySelectorAll('.feed-studio-video, .feed-cases-video'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function syncStudio() {
    panelVideos.forEach(video => {
      const on = phone() && !document.hidden && video.closest('.feed-panel') === panels[active] && !calm.matches;
      if (on) video.play().catch(() => {});
      else video.pause();
    });
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const video = entry.target.querySelector('video');
      if (entry.intersectionRatio >= 0.6) visibleVideos.add(video);
      else visibleVideos.delete(video);
    });
    syncPlayback();
  }, { root: work, threshold: 0.6 });

  films.forEach(film => observer.observe(film.closest('.feed-post')));
  const detailImg = detail.querySelector('.feed-project-img');

  // Bild, Film oder Text antippen oeffnet die Projektansicht mit dem ganzen Text.
  function openPost(post) {
    const video = post.querySelector('.feed-film video');
    const still = post.querySelector(':scope > img');
    detailCopy.replaceChildren(post.querySelector('template.feed-project-copy').content.cloneNode(true));
    detailVideo.hidden = !video;
    detailImg.hidden = !!video;
    if (video) {
      detailVideo.poster = video.poster;
      detailVideo.src = video.src;
      detailVideo.muted = true;
    } else {
      detailImg.src = still.currentSrc || still.src;
      detailImg.alt = still.alt;
    }
    detail.showModal();
    detail.scrollTop = 0;
    syncPlayback();
    if (video) detailVideo.play().catch(() => {});
  }

  work.querySelectorAll('.feed-post').forEach(post => {
    if (!post.querySelector('template.feed-project-copy')) return;
    const caption = post.querySelector('.feed-caption');
    const targets = [post.querySelector('.feed-film') || post.querySelector(':scope > img'), caption];
    targets.forEach(target => target?.addEventListener('click', event => {
      if (!event.target.closest('.feed-case-link')) openPost(post);
    }));
  });

  detail.addEventListener('close', () => {
    detailVideo.pause();
    detailVideo.removeAttribute('src');
    detailVideo.load();
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('sg:view', () => {
    if (!phone() && detail.open) detail.close();
    syncPlayback();
  });

  // Alle Reiter zeigen dieselbe Stelle des Laufbands, kein Sprung beim Wechsel.
  function syncTicker() {
    feed.querySelectorAll('.feed-ticker').forEach(ticker => ticker.getAnimations().forEach(animation => { animation.startTime = 0; }));
  }

  function show(index) {
    panels[index].inert = false;
    surface.scrollTo({ left: index * step(), behavior: calm.matches ? 'instant' : 'smooth' });
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => show(index));
  });
  feed.querySelector('.feed-brand').addEventListener('click', () => {
    show(0);
    panels[0].scrollTop = 0;
  });

  const casesPanel = document.getElementById('feed-cases');
  const strips = Array.from(feed.querySelectorAll('.feed-strip'));
  // Kacheln weich auf- und zuklappen: Hoehe gleitet, Inhalt baut sich auf (Keyframes in mobile-feed.css).
  const stripEase = 'cubic-bezier(.65, 0, .25, 1)';
  // Bild-Geometrie: das Bild hat zu und offen dieselbe feste Groesse (so hoch wie die offene Kachel, mind. cover)
  // und gleitet nur per translateY mit. Kein Zoom, kein Neuzeichnen, und es deckt in jedem Frame die ganze Kachel.
  function openHeight(strip) {
    const c = strip.cloneNode(true);
    c.removeAttribute('name'); c.open = true;
    c.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;height:auto;width:' + strip.clientWidth + 'px';
    strip.parentElement.appendChild(c);
    const h = c.getBoundingClientRect().height; c.remove(); return h;
  }
  function geo(strip, force) {
    const img = strip.querySelector('summary img');
    if (!img || !img.naturalWidth || strip.classList.contains('feed-strip-learn')) return null;
    const W = strip.clientWidth;
    if (!force && strip._g && strip._g.W === W) return strip._g;
    const h0 = strip.querySelector('summary').offsetHeight, hOpen = openHeight(strip), ar = img.naturalWidth / img.naturalHeight;
    const H = Math.ceil(Math.max(hOpen + 2, W / ar)), IW = Math.ceil(Math.max(W + 2, H * ar));
    const sy = strip.dataset.useCase === 'plan' ? 0.34 : 0.4; // Plan: Augen im geschlossenen Zustand
    strip._g = { W, H, IW, hOpen, shut: -(H - h0) * sy, open: Math.min(0, -(H - hOpen) * 0.4) };
    img.style.cssText = 'top:0;left:50%;right:auto;bottom:auto;width:' + IW + 'px;height:' + H + 'px;max-width:none;object-fit:cover';
    strip.style.setProperty('--mh', H + 'px');
    img.style.transform = 'translate(-50%,' + (strip.open ? strip._g.open : strip._g.shut).toFixed(1) + 'px)';
    return strip._g;
  }
  // Auf/Zu nur mit Transforms (laeuft auf der GPU, auch auf dem iPhone ohne Ruckeln):
  // Das Layout springt einmal auf den Endzustand, danach gleiten die Kacheln per translateY
  // von der alten an die neue Stelle (FLIP). Die naechste Kachel deckt dabei den noch
  // verborgenen Teil der aufgehenden Kachel ab. Keine Hoehenanimation, kein Neuberechnen pro Bild.
  const DUR = () => (calm.matches ? 0 : 560);
  const box = strips[0] && strips[0].parentElement;
  const cover = document.createElement('div');
  cover.className = 'feed-strip-cover'; cover.setAttribute('aria-hidden', 'true');
  if (box) box.appendChild(cover);
  // alles, was im Panel unter den Kacheln liegt (z. B. Kontakt), gleitet mit
  const after = [];
  for (let el = box; el && el !== casesPanel; el = el.parentElement) {
    for (let n = el.nextElementSibling; n; n = n.nextElementSibling) after.push(n);
  }
  const movers = strips.concat(cover, after);
  after.forEach(n => n.classList.add('mf-mover'));
  strips.forEach(s => s.removeAttribute('name')); // eigenes Akkordeon, kein natives Mitschliessen
  let run = null;
  function imgRun(strip, opening) {
    const g = geo(strip); if (!g) return;
    const img = strip.querySelector('summary img');
    const y0 = opening ? g.shut : g.open, y1 = opening ? g.open : g.shut;
    const t = y => 'translate(-50%,' + y.toFixed(1) + 'px)';
    if (img._a) img._a.cancel();
    img.style.transform = t(y1);
    img._a = img.animate([{ transform: t(y0) }, { transform: t(y1) }], { duration: DUR(), easing: stripEase });
  }
  function settleRun() {
    if (!run) return;
    const r = run; run = null;
    r.anims.forEach(a => a.cancel());
    r.closing.forEach(c => { c.open = false; c.classList.remove('is-closing'); });
  }
  function change(target, closing) {
    const tops = () => movers.map(m => m.getBoundingClientRect().top);
    const s0 = casesPanel.scrollTop;
    const first = tops();            // sichtbare Lage jetzt (inkl. laufender Bewegung)
    settleRun();
    if (target) target.open = true;
    closing.forEach(c => { c.open = false; });
    const s1 = casesPanel.scrollTop; // wird der Inhalt kuerzer, klemmt der Browser die Scrollposition
    const last = tops();             // Endzustand
    closing.forEach(c => { c.open = true; c.classList.add('is-closing'); });
    casesPanel.scrollTop = s0;
    const now = tops();              // waehrend der Bewegung: alte Inhalte noch offen
    const anims = [];
    movers.forEach((m, k) => {
      const a = first[k] - now[k], b = last[k] - now[k] + (s1 - s0);
      if (Math.abs(a) < 0.5 && Math.abs(b) < 0.5) return;
      anims.push(m.animate([{ transform: `translateY(${a}px)` }, { transform: `translateY(${b}px)` }], { duration: DUR(), easing: stripEase, fill: 'forwards' }));
    });
    if (target) imgRun(target, true);
    closing.forEach(c => imgRun(c, false));
    const r = { anims, closing };
    run = r;
    const done = () => { if (run === r) settleRun(); };
    if (anims.length) anims[0].onfinish = done; else done();
    // Ziel-Scrollposition: geklemmt (s1) bzw. Anfang der geoeffneten Kachel, falls der oben aus dem Bild ist
    let goal = s1;
    if (target) {
      const topC = last[strips.indexOf(target)] - casesPanel.getBoundingClientRect().top + s1;
      if (topC < goal) goal = topC;
    }
    if (Math.abs(goal - s0) > 0.5) casesPanel.scrollTo({ top: goal, behavior: calm.matches ? 'instant' : 'smooth' });
  }
  function openStrip(strip) {
    change(strip, strips.filter(o => o !== strip && o.open && !(run && run.closing.includes(o))));
  }
  function closeStrip(strip) {
    if (!strip.open || (run && run.closing.includes(strip))) return;
    change(null, [strip]);
  }
  strips.forEach(strip => strip.querySelector('summary').addEventListener('click', event => {
    event.preventDefault();
    if (strip.open && !(run && run.closing.includes(strip))) closeStrip(strip); else openStrip(strip);
  }));

  // Pager: Position kommt aus dem nativen Scrollen.
  let settle;
  const step = () => panels[1].offsetLeft - panels[0].offsetLeft;
  function setActive(index) {
    if (index === active) return;
    buttons[active].removeAttribute('aria-current');
    active = index;
    buttons[active].setAttribute('aria-current', 'page');
    syncPlayback();
  }
  function settled() {
    // Fokus und Screenreader bleiben auf dem sichtbaren Reiter.
    const moveFocus = panels.some((panel, index) => index !== active && panel.contains(document.activeElement));
    panels.forEach((panel, index) => { panel.inert = index !== active; });
    if (moveFocus) panels[active].focus({ preventScroll: true });
  }
  surface.addEventListener('scroll', () => {
    if (!step()) return;
    const position = Math.min(panels.length - 1, Math.max(0, surface.scrollLeft / step()));
    nav.style.setProperty('--pager-pos', position);
    setActive(Math.round(position));
    clearTimeout(settle);
    settle = setTimeout(settled, 120);
  }, { passive: true });
  // Drehen oder Groessenwechsel: auf demselben Reiter bleiben.
  let width = 0;
  new ResizeObserver(() => {
    if (surface.clientWidth === width) return;
    width = surface.clientWidth;
    if (!width) return;
    surface.scrollTo({ left: active * step(), behavior: 'instant' });
    nav.style.setProperty('--pager-pos', active);
    syncTicker();
  }).observe(surface);
  // Direct links include the specific Use Case selected in Work.
  function openHash() {
    const hash = location.hash.slice(1);
    const strip = strips.find(item => item.dataset.useCase && hash === `use-case-${item.dataset.useCase}`);
    const target = strip ? 1 : { '': 0, work: 0, 'use-cases': 1, learn: 1, studio: 2, about: 3 }[hash];
    if (target === undefined || !phone()) return;
    if (detail.open && strip) detail.close();
    panels[target].inert = false;
    surface.scrollTo({ left: target * step(), behavior: 'instant' });
    if (strip || hash === 'learn') {
      const section = strip || feed.querySelector('.feed-strip-learn');
      strips.forEach(o => { if (o !== section) o.open = false; });
      section.open = true; geo(section, true);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const heading = strip ? section.querySelector('summary') : feed.querySelector('.feed-guides-head');
        const top = heading.getBoundingClientRect().top - casesPanel.getBoundingClientRect().top + casesPanel.scrollTop;
        casesPanel.scrollTo({ top, behavior: 'instant' });
        if (strip) heading.focus({ preventScroll: true });
      }));
    }
  }
  feed.addEventListener('click', event => {
    const link = event.target.closest('.feed-case-link');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    openHash();
  });
  settled();
  syncTicker();
  openHash();
  window.addEventListener('hashchange', openHash);
})();
