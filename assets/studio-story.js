// Studio: Story "Inside the software". Tippen links/rechts, Balken anklickbar, laeuft von selbst, solange sie sichtbar ist.
(() => {
  const story = document.querySelector('.studio-story');
  if (!story) return;
  const slides = Array.from(story.querySelectorAll('.studio-story-slide'));
  const bars = Array.from(story.querySelectorAll('.studio-story-bar'));
  const count = story.querySelector('.studio-story-count');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let visible = false;

  const show = next => {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== index; });
    slides.forEach((slide, i) => {
      const video = slide.querySelector('video');
      if (!video) return;
      if (i === index) video.currentTime = 0; else video.pause();
    });
    bars.forEach((bar, i) => {
      bar.classList.toggle('is-done', i < index);
      bar.classList.remove('is-current');
      if (i === index) { void bar.offsetWidth; bar.classList.add('is-current'); }
      bar.setAttribute('aria-current', i === index ? 'step' : 'false');
    });
    if (count) count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    pause();
  };
  const pause = () => {
    const paused = !visible || document.hidden || calm.matches;
    story.classList.toggle('is-paused', paused);
    const video = slides[index].querySelector('video');
    if (video) { if (paused) video.pause(); else video.play().catch(() => {}); }
  };

  story.querySelector('.studio-story-prev').addEventListener('click', () => show(index - 1));
  story.querySelector('.studio-story-next').addEventListener('click', () => show(index + 1));
  bars.forEach((bar, i) => bar.addEventListener('click', () => show(i)));
  story.addEventListener('animationend', event => {
    if (event.target.classList.contains('is-current') && !calm.matches) show(index + 1);
  });
  new IntersectionObserver(([entry]) => { visible = entry.intersectionRatio > .6; pause(); }, { threshold: [0, .6, 1] }).observe(story);
  document.addEventListener('visibilitychange', pause);
  show(0);
  pause();
})();
