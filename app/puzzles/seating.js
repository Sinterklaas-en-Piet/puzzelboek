// Puzzle 5: seat the board and Lucas at an 8-chair table. Tap a person, then a chair.
const SEATS = { kop: [50, 9], voet: [50, 91], r1: [20, 30], r2: [20, 50], r3: [20, 70], m1: [80, 30], m2: [80, 50], m3: [80, 70] };

export function seating(ctx) {
  const { p } = ctx;
  const at = {};       // seat -> person
  let pick = null;
  const label = who => (who === "lucas" ? "Lucas" : ctx.name(who));
  return {
    render(area) {
      const draw = () => {
        const placed = new Set(Object.values(at));
        area.innerHTML = `
          <div style="position:relative;width:100%;aspect-ratio:1/1.15;max-width:420px;margin:0 auto">
            <div style="position:absolute;left:4%;top:18%;bottom:18%;width:5%;border-radius:4px;background:linear-gradient(#bfe0ff,#e9f5ff);border:2px solid #7aa3c9"></div>
            <div style="position:absolute;left:2%;top:13%;font-size:12px;color:#4a6f94">raam</div>
            <div style="position:absolute;right:2%;top:13%;font-size:12px;color:#8a6a4a">muur</div>
            <div style="position:absolute;left:33%;right:33%;top:18%;bottom:18%;border-radius:14px;background:linear-gradient(#b9774a,#8a5332);
              box-shadow:inset 0 0 0 5px rgba(255,255,255,.15)"></div>
            <div style="position:absolute;left:50%;top:86%;transform:translate(-50%,-50%);font-size:20px" title="koektrommel">🍪</div>
            ${Object.entries(SEATS).map(([s, [x, y]]) => `<button class="seat" data-s="${s}" style="position:absolute;left:${x}%;top:${y}%;
              transform:translate(-50%,-50%);width:30%;min-height:44px;padding:4px;border-radius:12px;font-family:inherit;font-size:13px;line-height:1.15;
              border:2px ${at[s] ? "solid #5f3150" : "dashed #b78a5a"};background:${at[s] ? "#f6e3f0" : "#fffaf0"}">${at[s] ? label(at[s]) : "&nbsp;"}</button>`).join("")}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px">
            ${p.people.filter(w => !placed.has(w)).map(w => `<button class="who" data-w="${w}" style="padding:8px 10px;border-radius:20px;font-family:inherit;
              font-size:14px;border:2px solid ${pick === w ? "#5f3150" : "#b78a5a"};background:${pick === w ? "#ffe3a3" : "#fff"}">${label(w)}<br>
              <span style="font-size:11px;opacity:.7">${w === "lucas" ? "broertje" : ctx.p.roleNames[w]}</span></button>`).join("")}
          </div>
          <p class="small" style="margin-top:6px">Tik op een persoon en dan op een stoel. Tik op een stoel om iemand weer op te laten staan.</p>`;
        area.querySelectorAll(".who").forEach(b => b.onclick = () => { pick = b.dataset.w; draw(); });
        area.querySelectorAll(".seat").forEach(b => b.onclick = () => {
          const s = b.dataset.s;
          if (at[s]) { delete at[s]; draw(); return; }
          if (!pick) return;
          at[s] = pick; pick = null; draw();
        });
      };
      draw();
    },
    check() {
      if (Object.keys(at).length < p.people.length) return "Eerst moet iedereen een stoel hebben.";
      const bad = Object.entries(p.solution).filter(([s, w]) => at[s] !== w).length;
      return bad === 0 ? true : `Bijna! ${bad} ${bad === 1 ? "persoon zit" : "mensen zitten"} nog niet goed. Lees de aanwijzingen nog eens.`;
    },
  };
}
