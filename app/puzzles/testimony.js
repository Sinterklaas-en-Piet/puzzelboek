// Puzzle 3: pick the false statement of the witness, then the evidence that proves it.
export function testimony(ctx) {
  const { p } = ctx;
  let st = null, ev = null;
  return {
    render(area) {
      area.innerHTML = `
        <p class="small" style="text-align:left;margin:0 0 6px">De getuigenis van de beveiliger:</p>
        ${p.statements.map((s, i) => `<button class="st" data-i="${i}" style="display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;
          border-radius:10px;border:2px solid #b78a5a;background:#fff;font-family:inherit;font-size:16px;line-height:1.35">${i + 1}. ${s}</button>`).join("")}
        <p class="small" style="text-align:left;margin:12px 0 6px">Jouw bewijsstukken:</p>
        <div style="display:flex;gap:10px">
          ${p.evidence.map((e, i) => `<button class="ev" data-i="${i}" style="flex:1;padding:10px;border-radius:10px;border:2px solid #b78a5a;background:#fffaf0;
            font-family:inherit;font-size:14px;text-align:left"><b style="font-size:15px">${e.name}</b><br>${e.text}</button>`).join("")}
        </div>`;
      const sel = (cls, i) => area.querySelectorAll(cls).forEach(b => {
        const on = +b.dataset.i === i;
        b.style.background = on ? "#ffe3a3" : cls === ".st" ? "#fff" : "#fffaf0";
        b.style.borderColor = on ? "#5f3150" : "#b78a5a";
      });
      area.querySelectorAll(".st").forEach(b => b.onclick = () => { st = +b.dataset.i; sel(".st", st); });
      area.querySelectorAll(".ev").forEach(b => b.onclick = () => { ev = +b.dataset.i; sel(".ev", ev); });
      ctx.setButton("Bezwaar!");
    },
    check() {
      if (st === null || ev === null) return "Kies een uitspraak én een bewijsstuk.";
      if (st === p.answer[0] && ev === p.answer[1]) return true;
      return p.replies[`${st},${ev}`] || p.replies[`${st},*`] || p.replies["*"];
    },
  };
}
