// Puzzle 4b: an equal crossing. Tap the vehicles in the order they may go; a second tap takes one back out.

export const toggleOrder = (order, id) => order.includes(id) ? order.filter(o => o !== id) : [...order, id];

// true, or the reply for the vehicle that should have been at the first wrong place.
export function checkOrder(order, answer, replies) {
  if (order.length < answer.length) return "Tik eerst alle vier de voertuigen aan.";
  const i = answer.findIndex((id, k) => order[k] !== id);
  return i < 0 ? true : replies[answer[i]] || replies["*"];
}

export function order(ctx) {
  const { p } = ctx;
  let chosen = [];
  return {
    async render(area) {
      const url = await ctx.img(p.img);
      area.innerHTML = `
        <div class="pic" style="position:relative;touch-action:manipulation"><img src="${url}" style="width:100%;border-radius:8px;display:block"><div class="lay" style="position:absolute;inset:0"></div></div>
        <p class="small ord-said" style="margin-top:8px;min-height:1.4em"></p>`;
      const lay = area.querySelector(".lay"), said = area.querySelector(".ord-said");
      const draw = () => {
        lay.innerHTML = p.spots.map(s => {
          const k = chosen.indexOf(s.id);
          return `<button class="ord-spot${k >= 0 ? " on" : ""}" data-id="${s.id}" aria-label="${s.name}"
            style="left:${s.x * 100}%;top:${s.y * 100}%">${k >= 0 ? k + 1 : ""}</button>`;
        }).join("");
        lay.querySelectorAll(".ord-spot").forEach(b => b.onclick = () => {
          chosen = toggleOrder(chosen, b.dataset.id);
          const s = p.spots.find(o => o.id === b.dataset.id);
          said.textContent = chosen.map(id => p.spots.find(o => o.id === id).name).join(" → ") || "";
          if (s) ctx.audio.sfx("pickup", 0.4);
          draw();
        });
      };
      draw();
      ctx.audio.siren?.();
    },
    check() { return checkOrder(chosen, p.answer, p.replies); },
  };
}
