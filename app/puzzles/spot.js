// Puzzle 2: two pictures of the baby shelf (before / now). Tap the missing things in the "now" picture.
export function spotMissing(ctx) {
  const { p } = ctx;
  const found = new Set();
  let area;
  const mark = (layer, x, y, ok) => {
    const m = document.createElement("div");
    m.style.cssText = `position:absolute;left:${x * 100}%;top:${y * 100}%;width:${ok ? 52 : 30}px;height:${ok ? 52 : 30}px;margin:${ok ? -26 : -15}px;
      border-radius:50%;border:4px solid ${ok ? "#2e7d4f" : "#b33a3a"};pointer-events:none;${ok ? "" : "animation:ring .7s forwards"}`;
    layer.appendChild(m);
    if (!ok) setTimeout(() => m.remove(), 700);
  };
  return {
    async render(a) {
      area = a;
      const [before, now] = await Promise.all([ctx.img(p.before), ctx.img(p.now)]);
      area.innerHTML = `
        <p class="small" style="margin:0 0 4px">Zo stond het er vanochtend:</p>
        <div style="position:relative"><img src="${before}" style="width:100%;border-radius:8px;display:block"></div>
        <p class="small" style="margin:10px 0 4px">En nu. Tik op wat er weg is:</p>
        <div class="now" style="position:relative;touch-action:manipulation"><img src="${now}" style="width:100%;border-radius:8px;display:block"></div>
        <p class="small cnt" style="margin-top:8px">0 van ${p.spots.length} gevonden</p>`;
      const layer = area.querySelector(".now");
      layer.addEventListener("click", ev => {
        const r = layer.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        const k = r.width / r.height;
        const hit = p.spots.find(s => Math.hypot((x - s.x) * k, y - s.y) < Math.max(s.r || 0.07, 0.06));
        const decoy = p.decoys?.find(s => Math.hypot((x - s.x) * k, y - s.y) < Math.max(s.r || 0.07, 0.06));
        if (hit && !found.has(hit.id)) {
          found.add(hit.id);
          mark(layer, hit.x, hit.y, true);
          ctx.audio.sfx("pickup", 0.6);
          area.querySelector(".cnt").textContent = `${found.size} van ${p.spots.length} gevonden: ${p.spots.filter(s => found.has(s.id)).map(s => s.name).join(", ")}`;
          if (found.size === p.spots.length) ctx.solved();
        } else if (decoy) {
          area.querySelector(".cnt").textContent = decoy.text;
        } else if (!hit) mark(layer, x, y, false);
      });
      ctx.setButton("", false);
    },
    check() { return null; },
  };
}
