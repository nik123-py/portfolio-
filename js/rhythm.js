/* A toy version of AuthWho that runs on the visitor's own typing, in this tab only. */
function createRhythm() {
  // nik{torch_in_hand}
  // Timing only. A key code is held just long enough to pair
  // a press with its release, then dropped. Nothing is sent anywhere.
  const LEARN = 40, WINDOW = 16;
  const down = new Map(), listeners = new Set();
  let samples = [], base = null, trust = 1, lastPress = 0;

  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
  const spread = xs => {
    const m = mean(xs);
    return Math.sqrt(mean(xs.map(x => (x - m) ** 2))) || 0.1;
  };
  // Log time: 40 ms to 80 ms matters as much as 200 ms to 400 ms.
  const profile = set => ['hold', 'gap'].map(f => {
    const xs = set.map(s => Math.log(s[f]));
    return { mean: mean(xs), sd: Math.max(spread(xs), 0.12) };
  });

  function push(hold, gap, other = false) {
    samples.push({ hold, gap, other });
    if (!base && samples.length >= LEARN) base = profile(samples);
    else if (base) {
      const now = profile(samples.slice(-WINDOW));
      // How many of your own standard deviations away is this window?
      const drift = mean(now.map((p, i) => Math.abs(p.mean - base[i].mean) / base[i].sd));
      const score = Math.min(1, Math.max(0, 1.3 - drift * 0.7));
      trust += (score - trust) * 0.25;
    }
    if (samples.length > 400) samples = samples.slice(-200);
    listeners.forEach(fn => fn());
  }

  return {
    press(code, t) {
      if (down.has(code)) return; // auto-repeat
      down.set(code, { t, gap: t - lastPress });
      lastPress = t;
    },
    release(code, t) {
      const d = down.get(code);
      down.delete(code);
      // A long gap is thinking, not typing.
      if (d && d.gap < 900 && t - d.t < 600) push(Math.max(t - d.t, 5), Math.max(d.gap, 5));
    },
    // Synthetic keystrokes from somebody who types differently.
    impostor() {
      if (!base) while (!base) push(85 + Math.random() * 40, 140 + Math.random() * 90);
      const [h, g] = base.map(p => Math.exp(p.mean));
      push(h * (1.7 + Math.random() * 0.5), g * (0.35 + Math.random() * 0.25), true);
    },
    reset() { samples = []; base = null; trust = 1; listeners.forEach(fn => fn()); },
    onchange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    get state() {
      const action = !base ? 'learning' : trust > 0.6 ? 'monitor' : trust > 0.3 ? 'ask for a code' : 'end session';
      return { samples, base, trust, action, learned: Math.min(samples.length, LEARN), need: LEARN };
    },
  };
}
