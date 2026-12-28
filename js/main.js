/* Routing, navigation, the command line, themes and the polygraph strip. */
const THEMES = ['plum', 'moss', 'mono', 'paper'];
const $ = s => document.querySelector(s);
const body = document.body, page = $('#page'), pane = $('#pane'), log = $('#log'), cmd = $('#cmd'), route = $('#route');
const ids = CONTENT.sections.map(s => s.id);
const rhythm = createRhythm(), agent = createAgent();
let current = -1, stopFigure = null;

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const go = id => { location.hash = id; };

/* Links and stats */
document.querySelectorAll('[data-links]').forEach(n => n.append(...CONTENT.links.map(([t, href]) => el('a', { href, textContent: t, rel: 'me noopener', target: '_blank' }))));
const stat = (k, v, cls = '') => { const dd = el('dd', { textContent: v }), d = el('div', { className: cls }, el('dt', { textContent: k }), dd); $('#stats').append(d); return [d, dd]; };
CONTENT.stats.forEach(([k, v]) => stat(k, v));
const [whoBox, whoText] = stat('This session', '', 'live');
const showSession = () => {
  const s = rhythm.state;
  whoText.textContent = s.base ? `${s.action === 'monitor' ? 'you' : s.action}, ${Math.round(s.trust * 100)}%` : s.learned ? `learning ${s.learned}/${s.need}` : 'type to begin';
  whoBox.classList.toggle('hot', !!s.base && s.action !== 'monitor');
};
rhythm.onchange(showSession); showSession();

/* Flags: a counter that opens the CTF page, and root once all are found */
const [flagBox, flagText] = stat('Flags', '');
const flagLink = el('a', { href: '#ctf', title: 'Find the flags hidden on this site' });
flagText.append(flagLink);
function showFlags() {
  flagLink.textContent = `${flags.count} of ${CONTENT.flags.length}`;
  $('#prompt .who span').textContent = flags.root ? 'root' : 'visitor';
  if (flags.root && !THEMES.includes('root')) THEMES.push('root');
}
showFlags();
flags.onchange(f => {
  const from = document.activeElement?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2 }, to = flagLink.getBoundingClientRect();
  const hues = ['accent', 'ok', 'num', 'ink'].map(themeColour);
  const bits = Array.from({ length: 260 }, (_, i) => ({ ch: (f.name.replace(/ /g, '') + '{}01#$')[i % (f.name.length + 5)] || '1', colour: hues[i % 4], x: from.left + Math.random() * 420, y: from.top - 20 + Math.random() * 60, size: 14 }));
  fly(bits, { x: to.left + 20, y: to.top + 8 }, () => { showFlags(); decrypt(flagLink); if (flags.root) setTheme('root'); }, 1100);
});

/* Themes */
const wall = createWall($('#wall'), [
  ['js/rhythm.js', createRhythm], ['js/agent.js', createAgent], ['js/figures.js', FIGURES.signals], ['js/wall.js', createWall],
]);
wall.onfile = (f, row) => { $('#wall-file').textContent = `~/portfolio/${f}`; $('#wall-pos').textContent = `${row}:1`; };
function setTheme(name) {
  if (!THEMES.includes(name)) return false;
  document.documentElement.dataset.theme = name;
  document.querySelectorAll('[data-theme-name]').forEach(n => { n.textContent = name; });
  store.set('theme', name);
  dispatchEvent(new Event('themechange'));
  if (body.classList.contains('at-intro')) wall.rebuild();
  return true;
}
const nextTheme = () => setTheme(THEMES[(THEMES.indexOf(document.documentElement.dataset.theme) + 1) % THEMES.length]);
document.querySelectorAll('[data-theme-next]').forEach(b => { b.onclick = nextTheme; });

/* The route: a single path, with a packet that travels to whichever section is open */
const SVG = 'http://www.w3.org/2000/svg';
const svg = document.createElementNS(SVG, 'svg');
const shape = (tag, cls, r) => { const n = document.createElementNS(SVG, tag); n.setAttribute('class', cls); if (r) n.setAttribute('r', r); svg.append(n); return n; };
const rail = shape('path', 'rail'), lit = shape('path', 'lit'), halo = shape('circle', 'halo', 11), packet = shape('circle', 'packet', 4.5);
route.append(svg);
const stops = CONTENT.sections.map(s => { const b = button(s.id, () => go(s.id)); route.append(b); return b; });
let marks = [], sent = 0, moving = false;
function layRoute() {
  const h = route.clientHeight, gap = Math.min(64, (h - 40) / (ids.length - 1));
  const pts = ids.map((_, i) => [18 + [0, 34, 62, 40, 8, 0, 30, 56, 34, 4][i % 10], 22 + i * gap]);
  let d = `M${pts[0]}`; marks = [0];
  pts.forEach(([x, y], i) => {
    stops[i].style.left = x - 5.5 + 'px'; stops[i].style.top = y + 'px';
    if (!i) return;
    const [px, py] = pts[i - 1];
    d += `C${px} ${(py + y) / 2} ${x} ${(py + y) / 2} ${x} ${y}`;
    rail.setAttribute('d', d); marks.push(rail.getTotalLength());
  });
  lit.setAttribute('d', d);
  if (current >= 0 && !moving) { sent = marks[current]; placePacket(); }
}
function placePacket() {
  const total = marks.at(-1) || 1, p = rail.getPointAtLength(sent);
  lit.setAttribute('stroke-dasharray', `${sent} ${total + 9}`);
  for (const n of [packet, halo]) { n.setAttribute('cx', p.x); n.setAttribute('cy', p.y); }
  stops.forEach((b, i) => b.classList.toggle('past', marks[i] <= sent + 1));
}
function travel() {
  const left = marks[current] - sent;
  moving = !STILL && Math.abs(left) > 0.5;
  sent = moving ? sent + left * 0.13 : marks[current];
  placePacket();
  if (moving) requestAnimationFrame(travel);
}
new ResizeObserver(layRoute).observe(route);

/* Text that decrypts into place. The real text is there from the start for screen readers and copy. */
function decrypt(node, ms = 520) {
  const text = node.textContent;
  if (STILL) return;
  const noise = '01#$%&/<>[]{}=+*?abcdef', t0 = performance.now();
  node.setAttribute('aria-label', text);
  (function tick(now) {
    if (!node.isConnected) return;
    const done = Math.min(1, (now - t0) / ms) * text.length;
    node.textContent = done >= text.length ? text : [...text].map((c, i) => i < done || c === ' ' ? c : noise[Math.random() * noise.length | 0]).join('');
    if (done < text.length) requestAnimationFrame(tick); else node.removeAttribute('aria-label');
  })(t0);
}

/* Sections */
const prose = (tag, text) => {
  // Set figures in their own colour so results stand out.
  const n = el(tag);
  text.split(/((?<![-\w])(?:INR )?\d(?:[\d.,]*\d)?(?:%|K\b| ms\b| lakh\b| minutes\b| days\b)?)/).forEach((t, i) => n.append(i % 2 ? el('span', { className: 'num', textContent: t }) : t));
  return n;
};
const list = items => el('ul', { className: 'points' }, ...items.map(t => prose('li', t)));
const who = () => el('p', { className: 'who' }, el('span', { textContent: 'nikhilesh' }), '@portfolio ', el('em', { textContent: '~' }));

function render(s) {
  stopFigure?.(); stopFigure = null;
  log.replaceChildren();
  const title = el('h2', { textContent: s.title });
  page.replaceChildren(who(), el('p', { className: 'typed', textContent: s.cmd }), title);
  const add = (...n) => page.append(...n);
  if (s.sub) add(el('p', { className: 'sub', textContent: s.sub }));
  if (s.link) add(el('a', { className: 'out', href: s.link[1], textContent: s.link[0] + ' ↗', target: '_blank', rel: 'noopener' }));
  s.text?.forEach(t => add(el('p', { className: 'text', textContent: t })));
  const fig = s.figure && el('section', { className: 'fig' });
  if (fig && !s.figureLast) add(fig);
  if (s.points) add(list(s.points));
  if (s.stack) add(el('p', { className: 'stack', textContent: s.stack }));
  if (s.facts) add(el('dl', { className: 'facts' }, ...s.facts.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])));
  s.jobs?.forEach(([org, role, when, points]) => add(el('section', { className: 'job' }, el('h3', {}, org, el('span', { textContent: when })), el('p', { textContent: role }), list(points))));
  if (s.contact) {
    const copy = button('Copy email', async () => {
      try { await navigator.clipboard.writeText(CONTENT.email); copy.textContent = 'Copied'; } catch { copy.textContent = CONTENT.email; }
    });
    add(el('dl', { className: 'facts' },
      ...[['email', 'mailto:' + CONTENT.email, CONTENT.email], ...CONTENT.links.map(([k, u]) => [k, u, u.replace('https://', '')])]
        .flatMap(([k, href, t]) => [el('dt', { textContent: k }), el('dd', {}, el('a', { href, textContent: t }))])),
    el('div', { className: 'controls' }, copy));
  }
  if (fig && s.figureLast) add(fig);
  if (fig) stopFigure = FIGURES[s.figure](fig, { rhythm, agent, go }) || null;
  pane.scrollTop = 0;
  decrypt(title);
}

let booted = false, open = null;
function show() {
  const id = location.hash.slice(1), secret = CONTENT.hidden.find(s => s.id === id);
  const i = secret ? Math.max(0, current) : ids.indexOf(id), intro = i < 0;
  const fromIntro = body.classList.contains('at-intro') && !intro && booted;
  const letters = fromIntro && !STILL ? wall.letters() : [];
  booted = true;
  body.classList.toggle('at-intro', intro);
  if (intro) { document.title = CONTENT.sections[0].title; stopFigure?.(); stopFigure = null; current = -1; open = null; wall.start(); return; }
  setTimeout(() => body.classList.contains('at-intro') || wall.stop(), 500);
  if (id === open) return;
  open = id;
  const first = current < 0;
  current = i;
  document.title = secret ? 'Nikhilesh Sharma' : i ? `${CONTENT.sections[i].title} · Nikhilesh Sharma` : 'Nikhilesh Sharma';
  stops.forEach((b, n) => n === i && !secret ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (first) layRoute();
  render(secret || CONTENT.sections[i]);
  travel();
  if (letters.length) {
    const r = (innerWidth <= 820 ? stops[i] : packet).getBoundingClientRect();
    fly(letters, { x: r.left + 5, y: r.top }, () => halo.animate([{ r: '11px', opacity: 1 }, { r: '46px', opacity: 0 }], { duration: 650, easing: 'ease-out' }), 1250);
  }
  if (innerWidth <= 820) { scrollTo(0, 0); route.scrollTo({ left: stops[i].offsetLeft - 60, behavior: STILL ? 'auto' : 'smooth' }); }
}
addEventListener('hashchange', show);

/* Scrolling over the route moves one stop at a time */
let wheelAt = 0;
route.addEventListener('wheel', e => {
  if (innerWidth <= 820) return;
  e.preventDefault();
  if (Math.abs(e.deltaY) < 8 || performance.now() - wheelAt < 170) return;
  wheelAt = performance.now(); hop(Math.sign(e.deltaY));
}, { passive: false });
const hop = d => { const n = current + d; if (ids[n]) go(ids[n]); };

/* Command line */
const print = (typed, out) => { log.append(el('div', {}, el('span', { className: 'typed', textContent: typed }), out ? '\n' + out : '')); };
const COMMANDS = {
  help: () => 'ls              list sections\nopen <name>     go to one, or just type its name\ntheme [name]    ' + THEMES.join(', ') + '\nflag <answer>   submit a flag, there are ' + CONTENT.flags.length + ' on this site\nemail           print my address\nclear, exit',
  ls: a => (/^-\w*a/.test(a) ? CONTENT.hidden.map(s => '.' + s.id + '  ').join('') : '') + ids.join('  '),
  open: a => ids.includes(a) || CONTENT.hidden.some(s => s.id === a.replace(/^\./, '')) ? go(a.replace(/^\./, '')) : `no section called "${a}". try ls`,
  theme: a => a ? (setTheme(a) ? `theme is ${a}` : `themes: ${THEMES.join(', ')}`) : (nextTheme(), `theme is ${document.documentElement.dataset.theme}`),
  flag: a => flags.submit(a),
  race: () => go('art-ai'),
  email: () => CONTENT.email,
  clear: () => { log.replaceChildren(); },
  exit: () => { cmd.blur(); location.hash = ''; },
  sudo: () => flags.root ? `you already have root. mail ${CONTENT.email} with the subject "got root" and tell me how.` : 'visitor is not in the sudoers file. find the flags first.',
};
Object.assign(COMMANDS, { cd: COMMANDS.open, cat: COMMANDS.open });
$('#prompt').onsubmit = e => {
  e.preventDefault();
  const typed = cmd.value.trim(); cmd.value = '';
  if (!typed) return;
  const [name, ...rest] = typed.replace(/^:/, '').split(/\s+/);
  const key = name.toLowerCase(), arg = rest.join(' ');
  const out = Object.hasOwn(COMMANDS, key) ? COMMANDS[key](arg) : ids.includes(key) ? go(key) : `${name}: command not found. try help`;
  if (key !== 'clear' && out) print(typed, out);
  pane.scrollTop = pane.scrollHeight;
};

/* Keys. Timing goes to the rhythm model, the key itself does not. */
addEventListener('keydown', e => {
  if (!e.repeat && e.code) rhythm.press(e.code, e.timeStamp);
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const field = e.target.matches?.('input');
  if (body.classList.contains('at-intro')) {
    if (e.key === 'Enter' && !e.target.closest?.('a,button')) go('whoami');
    return;
  }
  if (e.key === 'Escape') return field ? e.target.blur() : void (location.hash = '');
  if (field && !(e.target === cmd && !cmd.value)) return;
  if (e.key === 'ArrowDown' || (!field && e.key === 'j')) { e.preventDefault(); hop(1); }
  else if (e.key === 'ArrowUp' || (!field && e.key === 'k')) { e.preventDefault(); hop(-1); }
  else if (!field && (e.key === ':' || e.key === '/')) { e.preventDefault(); cmd.focus(); }
});
addEventListener('keyup', e => { if (e.code) rhythm.release(e.code, e.timeStamp); });

/* The polygraph: one paper strip, three pens. Pointer speed, key holds, confidence. */
{
  const N = 360, speed = new Array(N).fill(0), press = new Array(N).fill(0), conf = new Array(N).fill(1);
  let v = 0, kick = 0, px = 0, py = 0, phase = 0;
  addEventListener('pointermove', e => { v = Math.min(1, v + Math.hypot(e.clientX - px, e.clientY - py) / 420); px = e.clientX; py = e.clientY; });
  rhythm.onchange(() => { const s = rhythm.state.samples.at(-1); if (s) kick = Math.min(1, s.hold / 200); });
  const strip = plate($('#strip'), 104, (c, w, h, k) => {
    const sx = (w - 150) / (N - 1);
    c.fillStyle = k.rule;
    for (let x = w - 150 - (phase % 24) * sx; x > 0; x -= 24 * sx) c.fillRect(x, 0, 1, h);
    const pen = (data, base, amp, colour, label) => {
      c.beginPath(); data.forEach((d, i) => c.lineTo(i * sx, base - d * amp));
      c.strokeStyle = colour; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = colour; c.beginPath(); c.arc((N - 1) * sx, base - data[N - 1] * amp, 3, 0, 7); c.fill();
      c.fillStyle = k.dim; c.fillText(label, w - 134, base);
    };
    pen(speed, 26, 20, k.ok, 'pointer speed'); pen(press, 56, 20, k.num, 'your keystrokes'); pen(conf, 92, 20, k.accent, 'is it still you');
  });
  if (!STILL) every(33, () => {
    if (body.classList.contains('at-intro') || !$('#strip').clientWidth) return;
    phase++;
    v *= 0.88; kick *= -0.72;
    speed.push(v * Math.sin(phase * 0.9)); press.push(kick); conf.push(rhythm.state.trust);
    speed.shift(); press.shift(); conf.shift();
    strip.draw();
  });
}

console.log('Looking around? Good. There are ' + CONTENT.flags.length + ' flags on this site. Start with: ls -a');
setTheme(store.get('theme')) || setTheme(THEMES[0]);
show();
// Canvas text needs the fonts, so draw the wall again once they are in.
Promise.all(['700 40px "Plex Condensed"', '12px "Plex Mono"'].map(f => document.fonts.load(f))).then(() => body.classList.contains('at-intro') && wall.rebuild());
