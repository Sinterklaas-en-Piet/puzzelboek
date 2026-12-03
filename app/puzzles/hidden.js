// Puzzle 4: find the hidden birds in the living room picture, then a few messy things.
export function hiddenObjects(ctx) {
  const { p } = ctx;
  const found = new Set();
  let phase = 0; // 0: birds, 1: tidy up
  const list = () => (phase === 0 ? p.birds : p.mess);
  return {
    async render(area) {
      const url = await ctx.img(p.img);
      area.innerHTML = `
        <div class="pic" style="position:relative;touch-action:manipulation"><img src="${url}" style="width:100%;border-radius:8px;display:block"><div class="lay" style="position:absolute;inset:0"></div></div>
        <p class="small cnt" style="margin-top:8px"></p><div class="said" style="font-style:italic;min-height:2.6em;font-size:16px"></div>`;
      const lay = area.querySelector(".lay"), cnt = area.querySelector(".cnt"), said = area.querySelector(".said");
      const upd = () => { cnt.textContent = phase === 0 ? `Vogels gevangen: ${found.size} van ${p.birds.length}` : `Opgeruimd: ${found.size} van ${p.mess.length}`; };
      upd();
      area.querySelector(".pic").addEventListener("click", ev => {
        const r = lay.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        const hit = list().find(s => !found.has(s.id) && Math.hypot((x - s.x) * r.width / r.height, y - s.y) < Math.max(s.r || 0.06, 0.05));
        if (!hit) return;
        found.add(hit.id);
        ctx.audio.sfx("pickup", 0.6);
        const m = document.createElement("div");
        m.style.cssText = `position:absolute;left:${hit.x * 100}%;top:${hit.y * 100}%;width:44px;height:44px;margin:-22px;border-radius:50%;
          border:4px solid ${phase ? "#2f6fb5" : "#2e7d4f"};box-shadow:0 0 10px #fff`;
        lay.appendChild(m);
        said.textContent = hit.say ? `${hit.name}! Lucas: "${hit.say}"` : hit.name;
        upd();
        if (found.size === list().length) {
          if (phase === 0) {
            setTimeout(() => {
              phase = 1; found.clear(); lay.innerHTML = "";
              said.textContent = p.tidyText; upd();
            }, 1400);
          } else ctx.solved();
        }
      });
      ctx.setButton("", false);
    },
    check() { return null; },
  };
}
