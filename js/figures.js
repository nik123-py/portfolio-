/* Live figures. Each takes its host element and returns a function that stops it. */
const el = (tag, props = {}, ...kids) => {
  const { data, ...rest } = props, n = Object.assign(document.createElement(tag), rest);
  if (data) Object.assign(n.dataset, data);
  n.append(...kids.filter(k => k != null));
  return n;
};
const themeColour = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;

// A canvas that knows its size and redraws on resize and theme change.
function plate(canvas, height, paint) {
  const ctx = canvas.getContext('2d');
  canvas.style.height = height + 'px';
  let colour = {};
  const read = () => { for (const n of ['bg', 'panel', 'rule', 'ink', 'dim', 'faint', 'accent', 'ok', 'num']) colour[n] = themeColour(n); };
  const draw = () => {
    const w = canvas.clientWidth, d = Math.min(devicePixelRatio || 1, 2);
    if (!w) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== height * d) { canvas.width = Math.round(w * d); canvas.height = height * d; }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, height);
    ctx.font = '13px "Plex Mono", monospace';
    paint(ctx, w, height, colour);
  };
  const retheme = () => { read(); draw(); };
  const watch = new ResizeObserver(draw);
  read(); watch.observe(canvas);
  addEventListener('themechange', retheme);
  return { draw, stop() { watch.disconnect(); removeEventListener('themechange', retheme); } };
}

const every = (ms, fn) => { const id = setInterval(() => document.hidden || fn(), ms); return () => clearInterval(id); };
const button = (label, onclick) => el('button', { type: 'button', textContent: label, onclick });

const FIGURES = {
  /* whoami: everything on one axis */
  timeline(host, { go }) {
    const month = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };
    const today = new Date(), now = today.getFullYear() * 12 + today.getMonth() + today.getDate() / 31;
    // Anything that began before 2026 runs in from the left edge.
    const from = month('2026-01') - 0.6, to = Math.max(now, month('2026-12')) + 2.5;
    const pc = m => Math.min(100, Math.max(0, (m - from) / (to - from) * 100));
    const box = el('div', { className: 'time' });
    CONTENT.timeline.forEach(([label, id, a, b], i) => {
      const start = pc(month(a)), end = b ? pc(month(b) + 1) : pc(now);
      const live = !b || month(b) > now;
      const bar = el('i'), text = el('span', { textContent: label });
      bar.style.cssText = `left:${start}%;width:${end - start}%;animation-delay:${i * 60}ms`;
      // Bars that run to the right-hand side carry their label on the left of the start.
      if (start > 55) text.style.right = 100 - start + '%'; else text.style.left = (end - start < 25 ? end : start) + '%';
      const row = button('', () => go(id));
      row.className = live ? 'live' : '';
      row.append(bar, text);
      box.append(row);
    });
    const line = el('u'); line.style.left = pc(now) + '%';
    box.append(line);
    const step = host.clientWidth < 520 ? 6 : 3;
    for (let m = month('2026-01'); m < to - 1; m += step) {
      const tick = el('em', { textContent: new Date(Math.floor(m / 12), m % 12).toLocaleString('en', { month: 'short' }) + (m % 12 ? '' : ' ' + Math.floor(m / 12)) });
      tick.style.left = pc(m) + '%';
      if (pc(m) < 8) { tick.style.left = 0; tick.style.transform = 'none'; }
      box.append(tick);
    }
    host.append(box);
  },

  /* AuthWho: the visitor's own typing rhythm */
  authwho(host, { rhythm }) {
    const status = el('b'), score = el('span');
    const input = el('input', { id: 'rhythm-input', type: 'text', spellcheck: false, autocomplete: 'off', placeholder: 'Type a sentence or two here' });
    input.setAttribute('aria-label', 'Type here to teach the model your rhythm');
    const canvas = el('canvas', { role: 'img', ariaLabel: 'Hold time and gap of your recent keystrokes against your baseline' });
    let stopTakeover = () => {};
    const takeover = button('Let someone else type', () => {
      stopTakeover();
      let n = 0;
      stopTakeover = every(STILL ? 10 : 90, () => { rhythm.impostor(); if (++n >= 34) stopTakeover(); });
    });
    host.append(
      el('div', { className: 'top' }, status, score), input, canvas,
      el('div', { className: 'controls' }, takeover, button('Forget me', () => { stopTakeover(); rhythm.reset(); input.value = ''; })),
      el('p', { className: 'note', textContent: 'A toy version of the idea, running in this tab on key timings only. Nothing is stored or sent. The other typist is synthetic, as is the baseline if you have not typed one.' + (matchMedia('(pointer: coarse)').matches ? ' Touch keyboards hide their timings, so typing needs a physical keyboard.' : '') }));
    const p = plate(canvas, 170, (c, w, h, k) => {
      const { samples, base } = rhythm.state, mid = h * 0.56, n = Math.floor(w / 9);
      const up = ms => Math.min(1, ms / 260) * (mid - 18), dn = ms => Math.min(1, ms / 600) * (h - mid - 18);
      if (base) {
        const band = (p, f, sign) => {
          const a = f(Math.exp(p.mean - p.sd)), b = f(Math.exp(p.mean + p.sd));
          c.fillRect(0, sign < 0 ? mid - b : mid + a, w, b - a);
        };
        c.fillStyle = k.rule;
        band(base[0], up, -1); band(base[1], dn, 1);
      }
      c.fillStyle = k.faint; c.fillRect(0, mid, w, 1);
      samples.slice(-n).forEach((s, i, all) => {
        const x = w - (all.length - i) * 9;
        c.fillStyle = s.other ? k.accent : k.ok;
        c.fillRect(x, mid - up(s.hold), 5, up(s.hold));
        c.globalAlpha = 0.55; c.fillRect(x, mid + 1, 5, dn(s.gap)); c.globalAlpha = 1;
      });
      c.fillStyle = k.dim;
      c.fillText('key held', 0, 12); c.fillText('gap before it', 0, h - 4);
    });
    const show = () => {
      const s = rhythm.state;
      status.textContent = s.base ? { monitor: 'Looks like you: keep monitoring', 'ask for a code': 'Not sure: ask for a one-time code', 'end session': 'Not you: end the session' }[s.action] : 'Learning your rhythm';
      status.style.color = s.base && s.action !== 'monitor' ? 'var(--accent)' : 'var(--ok)';
      score.textContent = s.base ? `confidence ${Math.round(s.trust * 100)}%` : `${s.learned} of ${s.need} keystrokes`;
      p.draw();
    };
    const off = rhythm.onchange(show);
    show();
    return () => { stopTakeover(); off(); p.stop(); };
  },

  /* ART-AI: a Q-learning agent finding its way in */
  agent(host, { agent }) {
    const title = el('b'), score = el('span');
    const canvas = el('canvas', { role: 'img', ariaLabel: 'Network of ten hosts. The agent learns a route from the internet to the vault.' });
    const chart = el('canvas', { role: 'img', ariaLabel: 'Attempts needed per episode, falling as the agent learns' });
    const train = el('div', { className: 'controls' });
    const priors = button('Known vectors first', () => { agent.priors = !agent.priors; sync(); });
    // The race: you and the trained agent take turns on the same network with the same odds.
    let race = null;
    const raceBox = el('div', { className: 'race' }), say = el('p'), picks = el('div', { className: 'controls' });
    say.setAttribute('role', 'status');
    raceBox.append(say, picks);
    const attempt = m => {
      m.heat = 1; m.landed = Math.random() < m.p;
      return m.landed ? m.to : m.from;
    };
    function startRace() {
      if (agent.episode < 40) agent.train(40);
      agent.moves.forEach(m => { m.heat = 0; });
      race = { you: 'internet', it: 'internet', turns: 0, over: false };
      say.textContent = 'You go first. Pick a host to attack; the number is your chance of getting in.';
      showRace();
    }
    function pick(m) {
      if (!race || race.over) return;
      const was = race.you; race.turns++;
      race.you = attempt(m);
      const yours = race.you === was ? `${m.to} held.` : `You are in ${m.to}.`;
      if (race.you === 'vault') {
        race.over = true;
        say.textContent = `You beat the agent in ${race.turns} turns. Your flag: nik{human_in_the_loop}`;
      } else {
        const a = agent.best(race.it), next = attempt(a);
        const its = next === race.it ? `${a.to} held against the agent.` : `The agent is in ${next}.`;
        race.it = next;
        race.over = next === 'vault';
        say.textContent = race.over ? `The agent reached the vault in ${race.turns} turns. You got as far as ${race.you}.` : `${yours} ${its}`;
      }
      showRace();
    }
    function showRace() {
      raceBox.hidden = !race; chart.hidden = !!race; train.hidden = !!race;
      if (!race) return show();
      picks.replaceChildren(...(race.over ? [button('Race again', startRace)] : agent.moves.filter(m => m.from === race.you).map(m => button(`${m.to} ${Math.round(m.p * 100)}%`, () => pick(m)))),
        button('Back to training', () => { race = null; showRace(); }));
      picks.firstChild.focus({ preventScroll: true });
      show();
    }
    const sync = () => { priors.setAttribute('aria-pressed', agent.priors); show(); };
    host.append(
      el('div', { className: 'top' }, title, score), canvas, chart,
      raceBox, train,
      el('p', { className: 'note', textContent: 'A toy network with made-up odds, learning live in your browser. Line weight is how much the agent values a move; the solid route is its current best plan.' }));
    train.append(button('Race the agent', startRace), priors, button('Train 50 more', () => { agent.train(50); show(); }), button('Start over', () => { agent.reset(); show(); }));
    train.firstChild.className = 'main';
    raceBox.hidden = true;
    canvas.onclick = e => {
      if (!race) return;
      const r = canvas.getBoundingClientRect(), near = agent.moves.filter(m => m.from === race.you).find(m => {
        const [x, y] = agent.hosts[m.to];
        return Math.hypot(x * (r.width - 60) + 30 - (e.clientX - r.left), y * (r.height - 50) + 22 - (e.clientY - r.top)) < 30;
      });
      if (near) pick(near);
    };
    const net = plate(canvas, 250, (c, w, h, k) => {
      const at = n => [agent.hosts[n][0] * (w - 60) + 30, agent.hosts[n][1] * (h - 50) + 22];
      const plan = new Set();
      for (let n = 'internet', i = 0; n !== 'vault' && i < 9; i++) { const m = agent.best(n); plan.add(m); n = m.to; }
      for (const m of agent.moves) {
        const [ax, ay] = at(m.from), [bx, by] = at(m.to), on = race ? m.from === race.you && !race.over : plan.has(m);
        c.beginPath(); c.moveTo(ax, ay); c.bezierCurveTo((ax + bx) / 2, ay, (ax + bx) / 2, by, bx, by);
        c.strokeStyle = on ? (race ? k.ok : k.accent) : k.faint;
        c.lineWidth = on ? 3 : 1 + Math.max(0, m.q) / 8;
        c.setLineDash(on ? [] : [3, 4]); c.stroke(); c.setLineDash([]);
        if (m.heat > 0.05) {
          const t = m.landed ? 1 - m.heat : 0.45 * (1 - m.heat), u = 1 - t, mx = (ax + bx) / 2;
          const px = u ** 3 * ax + 3 * u * u * t * mx + 3 * u * t * t * mx + t ** 3 * bx;
          const py = u ** 3 * ay + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * by;
          c.globalAlpha = m.heat; c.fillStyle = m.landed ? k.ok : k.accent;
          c.beginPath(); c.arc(px, py, 5, 0, 7); c.fill(); c.globalAlpha = 1;
        }
      }
      c.textAlign = 'center';
      for (const n in agent.hosts) {
        const [x, y] = at(n);
        c.beginPath(); c.arc(x, y, 7, 0, 7);
        c.fillStyle = !race && n === agent.at ? k.ok : n === 'vault' ? k.accent : k.panel; c.fill();
        c.strokeStyle = n === 'vault' ? k.accent : k.ink; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = k.ink; c.fillText(n, x, y + (race ? 31 : 24));
        // In a race, both players wear a ring and a name.
        if (race) [['you', k.ok, 11, -20], ['agent', k.accent, 15, -22]].forEach(([p, hue, r, dy]) => {
          if (n !== (p === 'you' ? race.you : race.it)) return;
          c.strokeStyle = c.fillStyle = hue; c.lineWidth = 2.5;
          c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); 
          if (race.you !== race.it) c.fillText(p, x, Math.max(11, y + dy));
          else if (p === 'agent') { c.fillStyle = k.ink; c.fillText('you + agent', x, Math.max(11, y + dy)); }
        });
      }
      c.textAlign = 'left';
    });
    const learn = plate(chart, 84, (c, w, h, k) => {
      const all = agent.history, step = Math.max(4, (w - 4) / 120), top = Math.max(20, ...all);
      c.fillStyle = k.num;
      all.forEach((n, i) => { const b = n / top * (h - 24); c.fillRect(i * step, h - b, step - 1.5, b); });
      c.fillStyle = k.dim; c.fillText('attempts per episode', 0, 12);
    });
    function show() {
      const last = agent.history.slice(-10);
      if (race) { title.textContent = 'You against the agent'; score.textContent = `turn ${race.turns + (race.over ? 0 : 1)}`; net.draw(); return; }
      title.textContent = `Episode ${agent.episode}`;
      score.textContent = last.length ? `${(last.reduce((a, b) => a + b, 0) / last.length).toFixed(1)} attempts to reach the vault, last ${last.length}` : 'looking for a way in';
      net.draw(); learn.draw();
    }
    sync();
    if (STILL) { agent.train(40); show(); return () => { net.stop(); learn.stop(); }; }
    const a = every(110, () => { if (!race) { agent.step(); show(); } });
    const b = every(33, () => { agent.moves.forEach(m => { m.heat *= 0.86; }); net.draw(); });
    return () => { a(); b(); net.stop(); learn.stop(); };
  },

  /* FraudShield: what the two false-positive rates mean, drawn to scale */
  gate(host) {
    const stops = [];
    const field = (flagged, hue) => {
      const canvas = el('canvas', { role: 'img', ariaLabel: `10,000 dots, ${flagged} of them flagged` });
      // Pick which bookings light up, evenly at random but the same every visit.
      const hit = new Set(); let seed = 7;
      while (hit.size < flagged) { seed = (seed * 48271) % 2147483647; hit.add(seed % 10000); }
      const order = [...hit];
      let shown = STILL ? flagged : 0;
      const p = plate(canvas, 200, (c, w, h, k) => {
        const cols = Math.ceil(Math.sqrt(10000 * w / h)), rows = Math.ceil(10000 / cols), sx = w / cols, sy = h / rows, r = Math.min(sx, sy);
        c.fillStyle = k.faint;
        for (let i = 0; i < 10000; i++) c.fillRect((i % cols) * sx, Math.floor(i / cols) * sy, r * 0.45, r * 0.45);
        c.fillStyle = k[hue];
        for (const i of order.slice(0, shown)) c.fillRect((i % cols) * sx - 1, Math.floor(i / cols) * sy - 1, 4, 4);
      });
      if (!STILL) { const s = every(30, () => { shown = Math.min(flagged, shown + Math.ceil(flagged / 40)); p.draw(); if (shown === flagged) s(); }); stops.push(s); }
      stops.push(p.stop);
      return canvas;
    };
    const side = (n, label, verdict, hue, bad) => el('div', {}, el('b', { textContent: n, className: bad ? 'bad' : '' }), el('p', { textContent: label }), field(n === '0.51%' ? 51 : 248, hue), el('p', { textContent: verdict, className: bad ? 'bad' : '' }));
    host.append(
      el('div', { className: 'pair' },
        side('0.51%', 'model in production', 'stays live', 'ok'),
        side('2.48%', 'retrained model', 'blocked by the gate', 'accent', true)),
      el('p', { className: 'note', textContent: 'Each field is 10,000 honest bookings. Lit dots are the ones wrongly flagged: 51 against 248.' }));
    return () => stops.forEach(s => s());
  },

  /* Experience: lining up recordings that started at different moments */
  signals(host) {
    const N = 420, MAX = 60, names = ['wheel force', 'IMU', 'GPS speed'];
    const bump = (t, at, w) => Math.exp(-(((t - at) / w) ** 2));
    const road = t => bump(t, 110, 9) - 0.6 * bump(t, 135, 12) + 0.7 * bump(t, 240, 16) + bump(t, 330, 7) - 0.5 * bump(t, 350, 10);
    let lag, shift, traces, goal, found = false, stop = () => {};
    const status = el('b'), canvas = el('canvas', { role: 'img', ariaLabel: 'Three sensor traces sliding into alignment' });

    // Cross-correlation: try every lag, keep the one where the traces agree most.
    function findLag(a, b) {
      let best = 0, top = -Infinity;
      for (let d = -MAX; d <= MAX; d++) {
        let sum = 0;
        for (let i = MAX; i < N - MAX; i++) sum += a[i] * b[i + d];
        if (sum > top) { top = sum; best = d; }
      }
      return best;
    }
    function record() {
      stop();
      lag = [0, 1, 2].map(i => i ? Math.round((Math.random() * 0.6 + 0.4) * MAX * (i === 1 ? 1 : -1)) : 0);
      traces = lag.map((d, i) => Array.from({ length: N }, (_, t) => road(t - d) * (1 - i * 0.15) + (Math.random() - 0.5) * [0.1, 0.35, 0.08][i]));
      shift = [0, 0, 0]; found = false;
      status.textContent = 'Three recorders, three start times';
      p.draw();
    }
    function align() {
      stop();
      goal = traces.map(t => findLag(traces[0], t)); found = true;
      status.textContent = `Offsets found: ${goal[1]} and ${goal[2]} samples`;
      const move = () => { shift = shift.map((s, i) => STILL ? goal[i] : s + (goal[i] - s) * 0.14); p.draw(); if (shift.every((s, i) => Math.abs(s - goal[i]) < 0.2)) stop(); };
      stop = every(30, move);
    }
    const p = plate(canvas, 190, (c, w, h, k) => {
      const lane = h / 3, sx = w / (N - 1);
      if (found) { c.fillStyle = k.rule; for (const t of [110, 240, 330]) c.fillRect(t * sx - 1, 0, 2, h); }
      traces.forEach((tr, i) => {
        c.beginPath();
        tr.forEach((v, t) => c.lineTo((t - shift[i]) * sx, lane * (i + 0.72) - v * lane * 0.5));
        c.strokeStyle = [k.accent, k.ok, k.num][i]; c.lineWidth = 1.6; c.stroke();
        c.fillStyle = k.dim; c.fillText(names[i], 0, lane * i + 14);
      });
    });
    host.append(el('div', { className: 'top' }, status), canvas,
      el('div', { className: 'controls' }, button('Align', align), button('New recording', record)),
      el('p', { className: 'note', textContent: 'Signal alignment, the first step of the Apollo Tyres pipeline, shown on synthetic data with a cross-correlation that runs here.' }));
    record();
    const first = setTimeout(align, 1300);
    return () => { clearTimeout(first); stop(); p.stop(); };
  },

  /* CTF: the flags hidden around this site */
  flags(host) {
    const count = el('span'), answer = el('p', { className: 'answer' }), board = el('ul', { className: 'board' });
    answer.setAttribute('role', 'status');
    const input = el('input', { id: 'flag-input', type: 'text', spellcheck: false, autocomplete: 'off', placeholder: 'nik{...}' });
    input.setAttribute('aria-label', 'Your flag');
    const form = el('form', {}, input, el('div', { className: 'controls' }, el('button', { textContent: 'Submit flag' }), answer));
    form.onsubmit = e => { e.preventDefault(); answer.textContent = flags.submit(input.value); };
    const show = () => {
      count.textContent = flags.root ? 'all found, you have root' : `${flags.count} of ${CONTENT.flags.length} found`;
      board.replaceChildren(...CONTENT.flags.map(f => {
        const got = flags.has(f.id), row = el('li', { className: got ? 'got' : '' }, el('b', { textContent: f.name }));
        if (got) row.append(el('span', { textContent: 'found' }));
        else { const hint = button('Hint', () => hint.replaceWith(el('span', { textContent: f.hint }))); row.append(hint); }
        if (f.hex) row.append(el('code', { className: 'hex', textContent: f.hex }));
        return row;
      }));
    };
    host.append(el('div', { className: 'top' }, el('b', { textContent: 'This site is a CTF' }), count), board, form);
    show();
    return flags.onchange(show);
  },
};
