// Progress and settings live in localStorage on Anne's phone.
const KEY = "puzzelboek.v1";

const fresh = () => ({ pass: null, done: 0, current: null, pepernoten: 0, found: {}, solved: {}, board: null, hintsUsed: {}, muted: false });

export const store = {
  s: fresh(),
  load() {
    try { Object.assign(this.s, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* first run */ }
    return this.s;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode */ } },
  set(patch) { Object.assign(this.s, patch); this.save(); },
  reset() { const pass = this.s.pass; this.s = fresh(); this.s.pass = pass; this.save(); },
};
