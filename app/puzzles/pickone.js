// Puzzle 1: four boxes on a shelf, labels turned away; tap the right one.
export function pickOne(ctx) {
  const { p } = ctx;
  let chosen = null;
  return {
    render(area) {
      area.innerHTML = `
        <div style="display:flex;gap:10px;justify-content:center;align-items:flex-end;padding:18px 4px 10px;
          background:linear-gradient(transparent 82%, #a9693d 82% 90%, #7d4a2b 90%);border-radius:8px">
          ${p.items.map((it, i) => `
            <button class="box" data-i="${i}" style="flex:1;max-width:96px;height:${110 + (i % 2) * 18}px;border-radius:8px 8px 4px 4px;
              border:3px solid rgba(0,0,0,.25);background:${it.color};box-shadow:inset -8px 0 0 rgba(0,0,0,.08);position:relative;
              font-family:inherit;font-size:22px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.4);transition:transform .15s">
              ${i + 1}<span style="position:absolute;left:12%;right:12%;top:14px;height:30px;border-radius:4px;background:rgba(255,255,255,.55)"></span>
            </button>`).join("")}
        </div>
        <p class="small" style="margin-top:10px">Tik op het doosje dat Anne moet pakken.</p>`;
      area.querySelectorAll(".box").forEach(b => b.onclick = () => {
        chosen = +b.dataset.i;
        area.querySelectorAll(".box").forEach(x => {
          const on = +x.dataset.i === chosen;
          x.style.transform = on ? "translateY(-12px)" : "";
          x.style.outline = on ? "4px solid #fff" : "";
        });
      });
    },
    check() {
      if (chosen === null) return "Kies eerst een doosje.";
      return chosen === p.answer ? true : p.wrong?.[chosen] || "Dat is niet het goede doosje.";
    },
  };
}
