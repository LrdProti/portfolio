// Blitze nur zeigen, wenn ein Reiter ganz unten steht.
document.querySelectorAll('.feed-panel').forEach(panel => {
  const check = () => panel.classList.toggle('feed-at-end', panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 4);
  panel.addEventListener('scroll', check, { passive: true });
  check();
});
