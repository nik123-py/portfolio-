/* The intro: this site's own source streaming past, with the name cut out of it. */
function createWall(canvas, files) {
  // files: [[path, function], ...]. The wall prints the real functions.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  const layer = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const [dim, dimCtx] = layer(), [lit, litCtx] = layer(), [name, nameCtx] = layer();
  const [mask, maskCtx] = layer(), [mix, mixCtx] = layer();
  const TOKEN = /(\/\/[^\n]*)|('[^'\n]*'|`[^`\n]*`)|\b(\d[\d.]*)\b|\b(const|let|function|return|if|else|for|while|of|new|true|false|null)\b|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;
  let W, H, dpr, cell, line, rows, cols, starts = [], tile, grid = [], offset = 0, running = false, t0 = 0, last = 0;
  const mouse = { x: -999, y: -999, r: 0 };

  function tokens() {
    const out = [];
    for (const [path, fn] of files) {
      starts.push([out.reduce((n, t) => n + t[0].length, 0), path]);
      for (const m of String(fn).matchAll(TOKEN)) {
        const kind = m.slice(1).findIndex(Boolean);
        out.push([kind === 5 ? ' ' : m[0], kind]);
      }
      out.push(['  ', 5]);
    }
    return out;
  }

  function build() {
    const css = getComputedStyle(document.documentElement);
    const v = n => css.getPropertyValue('--' + n).trim();
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    const size = W < 700 ? 9 : 12;
    const font = `${size}px "Plex Mono", monospace`;
    line = Math.round(size * 1.25);
    rows = Math.ceil(H / line) + 1; tile = rows * line;
    for (const [c, h] of [[canvas, H], [dim, tile], [lit, tile], [name, H], [mask, H], [mix, H]]) {
      c.width = W * dpr; c.height = h * dpr;
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    dimCtx.font = litCtx.font = font;
    dimCtx.textBaseline = litCtx.textBaseline = 'top';
    cell = litCtx.measureText('M').width;
    cols = Math.ceil(W / cell);

    // Print the source as one unbroken stream, repeated until the wall is full.
    const colour = [v('dim'), v('ok'), v('num'), v('accent'), v('ink'), v('ink'), v('dim')];
    starts = []; grid = [];
    const source = tokens();
    dimCtx.fillStyle = v('faint'); dimCtx.globalAlpha = 0.62;
    for (let at = 0, i = 0; at < rows * cols; i++) {
      let [text, kind] = source[i % source.length];
      litCtx.fillStyle = colour[kind];
      while (text) {
        const x = at % cols, part = text.slice(0, cols - x), y = Math.floor(at / cols) * line;
        dimCtx.fillText(part, x * cell, y);
        litCtx.fillText(part, x * cell, y);
        for (const ch of part) grid.push([ch, colour[kind]]);
        at += part.length; text = text.slice(part.length);
      }
    }

    // The name, as large as the window allows.
    const pad = Math.max(16, Math.min(64, W * 0.04));
    const face = s => `700 ${s}px "Plex Condensed", "Arial Narrow", sans-serif`;
    nameCtx.font = face(100);
    const wide = Math.max(nameCtx.measureText('NIKHILESH').width, nameCtx.measureText('SHARMA').width) / 100;
    const s = Math.min((W - pad * 2) / wide, (H - 210) / 1.62);
    nameCtx.font = face(s); nameCtx.fillStyle = '#000';
    const top = Math.max(64, (H - 110 - s * 1.56) / 2 + 10);
    nameCtx.fillText('NIKHILESH', pad - s * 0.05, top + s * 0.72);
    nameCtx.fillText('SHARMA', pad - s * 0.05, top + s * 1.54);
    build.tint = v('ink');
  }

  const stream = (c, img, y) => { c.drawImage(img, 0, -y, W, tile); c.drawImage(img, 0, tile - y, W, tile); };

  function draw(t) {
    if (!W) return;
    const y = offset = still ? 0 : (t * 0.011) % tile;
    const open = still ? 1 : 1 - (1 - Math.min(1, t / 1100)) ** 3;

    // What is lit: the name (wiped in from the left) plus a pool of light at the pointer.
    maskCtx.clearRect(0, 0, W, H);
    maskCtx.save();
    maskCtx.beginPath(); maskCtx.rect(0, 0, W * open, H); maskCtx.clip();
    maskCtx.drawImage(name, 0, 0, W, H);
    maskCtx.restore();
    if (mouse.r > 1) {
      const g = maskCtx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, mouse.r);
      g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      maskCtx.fillStyle = g;
      maskCtx.fillRect(mouse.x - mouse.r, mouse.y - mouse.r, mouse.r * 2, mouse.r * 2);
    }
    mixCtx.clearRect(0, 0, W, H);
    stream(mixCtx, lit, y);
    mixCtx.globalCompositeOperation = 'destination-in';
    mixCtx.drawImage(mask, 0, 0, W, H);
    // A thin tint behind the letters keeps the name readable between the characters.
    mixCtx.globalCompositeOperation = 'destination-over';
    mixCtx.globalAlpha = W < 700 ? 0.5 : 0.24;
    mixCtx.save();
    mixCtx.beginPath(); mixCtx.rect(0, 0, W * open, H); mixCtx.clip();
    mixCtx.drawImage(tinted(), 0, 0, W, H);
    mixCtx.restore();
    mixCtx.globalAlpha = 1;
    mixCtx.globalCompositeOperation = 'source-over';

    ctx.clearRect(0, 0, W, H);
    stream(ctx, dim, y);
    ctx.drawImage(mix, 0, 0, W, H);

    const row = Math.floor((y + H / 2) / line) % rows, total = row * cols;
    const file = [...starts].reverse().find(([n]) => n <= total) || starts[0];
    if (api.onfile && file) api.onfile(file[1], row + 1);
  }

  // The name recoloured in the theme's ink, made once per build.
  const [ink, inkCtx] = layer();
  function tinted() {
    if (ink.key === build.tint + W + H) return ink;
    ink.width = name.width; ink.height = name.height;
    inkCtx.drawImage(name, 0, 0);
    inkCtx.globalCompositeOperation = 'source-in';
    inkCtx.fillStyle = build.tint; inkCtx.fillRect(0, 0, ink.width, ink.height);
    ink.key = build.tint + W + H;
    return ink;
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (now - last < 30) return;
    last = now; t0 ||= now;
    mouse.r += ((mouse.x > -900 ? 190 : 0) - mouse.r) * 0.12;
    draw(now - t0);
  }

  const rebuild = () => { ink.key = ''; build(); draw(running && t0 ? last - t0 : 1e5); };
  const api = {
    start() { if (running) return; running = true; t0 = 0; rebuild(); if (still) { running = false; draw(1e5); } else requestAnimationFrame(frame); },
    stop() { running = false; }, rebuild,
    // Every character currently inside the name, with its place on screen.
    letters() {
      if (!W || !grid.length) return [];
      const { data, width } = nameCtx.getImageData(0, 0, name.width, name.height), out = [];
      grid.forEach(([ch, colour], i) => {
        if (ch === ' ') return;
        const x = (i % cols) * cell, y = (Math.floor(i / cols) * line - offset + tile) % tile;
        const alpha = data[(Math.floor((y + line / 2) * dpr) * width + Math.floor((x + cell / 2) * dpr)) * 4 + 3];
        if (alpha > 128) out.push({ ch, colour, x, y, size: line / 1.25 });
      });
      return out;
    },
  };
  canvas.parentElement.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = -999; mouse.r = 0; });
  addEventListener('resize', () => { if (document.body.classList.contains('at-intro')) rebuild(); });
  return api;
}
