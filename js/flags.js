/* The site-wide CTF. Answers are stored as FNV-1a hashes in content.js; progress stays in this browser. */
const flags = (() => {
  const found = new Set(), listeners = new Set();
  try { JSON.parse(localStorage.getItem('flags') || '[]').forEach(id => CONTENT.flags.some(f => f.id === id) && found.add(id)); } catch { /* start fresh */ }
  const hash = s => {
    let h = 2166136261;
    for (const ch of s.trim()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  return {
    has: id => found.has(id),
    get count() { return found.size; },
    get root() { return found.size === CONTENT.flags.length; },
    onchange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // Returns a sentence to show the visitor.
    submit(text) {
      const f = CONTENT.flags.find(f => f.check === hash(text));
      if (!f) return 'Not a flag.';
      if (found.has(f.id)) return `You already have ${f.name}.`;
      found.add(f.id);
      try { localStorage.setItem('flags', JSON.stringify([...found])); } catch { /* private mode */ }
      listeners.forEach(fn => fn(f));
      return this.root ? 'That was the last one. You have root.' : `Correct: ${f.name}. ${CONTENT.flags.length - found.size} to go.`;
    },
  };
})();
