/* Characters that stream from where they are into one point on the page. */
function fly(bits, target, done = () => {}, ms = 1000) {
  if (STILL || !bits.length) return done();
  const c = el('canvas', { className: 'fly' }), ctx = c.getContext('2d');
  const d = Math.min(devicePixelRatio || 1, 1.75), W = innerWidth, H = innerHeight;
  c.width = W * d; c.height = H * d; document.body.append(c);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.font = `${bits[0].size || 13}px "Plex Mono", monospace`; ctx.textBaseline = 'top';
  // Nearest characters leave first, so the shape unravels towards the target.
  const far = Math.max(1, ...bits.map(b => Math.hypot(b.x - target.x, b.y - target.y)));
  for (const b of bits) {
    const dx = target.x - b.x, dy = target.y - b.y, bend = 0.25 + Math.random() * 0.35;
    b.wait = Math.hypot(dx, dy) / far * 0.42 + Math.random() * 0.1;
    b.cx = b.x + dx * 0.3 - dy * bend; b.cy = b.y + dy * 0.3 + dx * bend * 0.5;
  }
  const t0 = performance.now();
  (function frame(now) {
    const t = (now - t0) / ms;
    ctx.clearRect(0, 0, W, H);
    for (const b of bits) {
      const p = Math.min(1, Math.max(0, (t - b.wait) / 0.48)), e = p * p * (3 - 2 * p), u = 1 - e;
      if (p >= 1) continue;
      ctx.fillStyle = b.colour;
      ctx.fillText(b.ch, u * u * b.x + 2 * u * e * b.cx + e * e * target.x, u * u * b.y + 2 * u * e * b.cy + e * e * target.y);
    }
    if (t < 1) requestAnimationFrame(frame); else { c.remove(); done(); }
  })(t0);
}
