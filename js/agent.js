/* A toy version of ART-AI: Q-learning over a made-up nine-host network. */
function createAgent() {
  const hosts = {
    internet: [0.05, 0.5], vpn: [0.27, 0.14], web: [0.27, 0.5], mail: [0.27, 0.86],
    app: [0.5, 0.3], build: [0.5, 0.7], files: [0.73, 0.14], db: [0.73, 0.5],
    admin: [0.73, 0.86], vault: [0.95, 0.5],
  };
  // from, to, chance the exploit lands, already a known vector?
  const moves = [
    ['internet', 'vpn', 0.1, 0], ['internet', 'web', 0.75, 1], ['internet', 'mail', 0.4, 0],
    ['vpn', 'files', 0.5, 0], ['web', 'app', 0.5, 0], ['web', 'build', 0.65, 1],
    ['mail', 'build', 0.3, 0], ['mail', 'admin', 0.12, 0], ['app', 'files', 0.5, 0],
    ['app', 'db', 0.35, 0], ['build', 'db', 0.25, 0], ['build', 'admin', 0.7, 1],
    ['files', 'vault', 0.12, 0], ['db', 'vault', 0.3, 0], ['admin', 'vault', 0.8, 1],
  ].map(([from, to, p, known]) => ({ from, to, p, known, q: 0, heat: 0 }));

  const LR = 0.2, DISCOUNT = 0.95;
  let at, steps, episode, history, priors = true;
  const from = h => moves.filter(m => m.from === h);
  const best = h => from(h).reduce((a, b) => (b.q > a.q ? b : a));

  function reset() {
    // With priors on, known vectors start out looking promising.
    moves.forEach(m => { m.q = priors && m.known ? 6 : 0; m.heat = 0; });
    at = 'internet'; steps = 0; episode = 1; history = [];
  }

  function step() {
    const explore = Math.max(0.03, 0.35 * 0.96 ** episode);
    const options = from(at);
    const m = Math.random() < explore ? options[Math.floor(Math.random() * options.length)] : best(at);
    const landed = Math.random() < m.p;
    const next = landed ? m.to : at;
    // Every attempt costs one: it is a chance to be noticed.
    const target = next === 'vault' ? 20 : -1 + DISCOUNT * best(next).q;
    m.q += LR * (target - m.q);
    m.heat = 1; m.landed = landed;
    at = next; steps++;
    if (at === 'vault' || steps >= 80) {
      history.push(steps);
      if (history.length > 120) history.shift();
      at = 'internet'; steps = 0; episode++;
    }
  }

  reset();
  return {
    hosts, moves, step, reset, best,
    train(n) { const until = episode + n; while (episode < until) step(); },
    set priors(v) { priors = v; reset(); }, get priors() { return priors; },
    get at() { return at; }, get episode() { return episode; }, get history() { return history; },
  };
}
