// Puzzle 4 screen: drag the vehicles in the parking garage until Anne's Mini can drive out on the right.
// Pictures: park_floor (square board, exit gap right of exitRow) and park_<kind> (top-down sprite facing right,
// len cells wide, 1 cell high). Missing sprite: a coloured block with the name.
import { maxSlide, slide, isSolved } from "./parking-core.js";

const FALLBACK = { mini: "#f29bbf", van: "#f4f1e8", truck: "#c9b48a", judge: "#2b2b38", segway: "#8a8f99",
  car_blue: "#4f7fc4", car_green: "#5fa36a", car_yellow: "#e8c34a", car_white: "#eeeeee", car_orange: "#e98a3a" };

export function parking(ctx) {
  const { p } = ctx;
  let vs = p.vehicles.map(v => ({ ...v })), moves = 0, done = false;
  return {
    async render(area) {
      const url = async n => { try { return await ctx.img(n); } catch { return null; } };
      const floor = await url("park_floor");
      const sprites = {};
      for (const k of new Set(vs.map(v => v.kind))) sprites[k] = await url("park_" + k);
      area.innerHTML = `
        <div class="park-wrap"><div class="park" style="${floor ? `background-image:url(${floor})` : ""}">
          <div class="park-exit" style="top:${(p.exitRow / p.size) * 100}%;height:${100 / p.size}%">UIT ➜</div>
        </div></div>
        <div class="park-bar"><span class="park-moves">Zetten: 0</span><button class="link park-reset">Opnieuw</button></div>`;
      const board = area.querySelector(".park"), cnt = area.querySelector(".park-moves");
      const pct = n => (n / p.size) * 100;
      const els = {};
      const place = (v, el = els[v.id]) => {
        el.style.left = pct(v.x) + "%"; el.style.top = pct(v.y) + "%";
        el.style.width = pct(v.dir === "h" ? v.len : 1) + "%"; el.style.height = pct(v.dir === "v" ? v.len : 1) + "%";
      };
      const draw = () => {
        board.querySelectorAll(".park-car").forEach(e => e.remove());
        for (const v of vs) {
          const el = document.createElement("div");
          el.className = "park-car" + (v.id === p.target ? " target" : "");
          el.dataset.id = v.id;
          const s = sprites[v.kind];
          // the sprite faces right; a vertical vehicle shows it turned a quarter
          el.innerHTML = s ? `<img src="${s}" draggable="false" class="${v.dir}" style="--len:${v.len}">`
            : `<span style="background:${FALLBACK[v.kind] || "#ccc"}">${p.names[v.id] || v.id}</span>`;
          board.appendChild(el);
          els[v.id] = el;
          place(v);
          drag(el, v.id);
        }
      };
      // One drag at a time (one finger, one vehicle): a second touch is ignored until the first one lifts.
      let active = null;
      const drag = (el, id) => {
        el.addEventListener("pointerdown", ev => {
          if (done || active !== null) return;
          ev.preventDefault();
          active = ev.pointerId;
          el.setPointerCapture(ev.pointerId);
          const v = vs.find(o => o.id === id), cell = board.getBoundingClientRect().width / p.size;
          const range = maxSlide(vs, id, p.size, p.exitRow, p.target);
          const start = v.dir === "h" ? ev.clientX : ev.clientY;
          let d = 0;
          el.classList.add("drag");
          const move = e => {
            if (e.pointerId !== active) return;
            const off = ((v.dir === "h" ? e.clientX : e.clientY) - start) / cell;
            const clamped = Math.max(range.min, Math.min(range.max, off));
            d = Math.abs(clamped) < 0.25 ? 0 : Math.round(clamped);   // dead zone: a sloppy tap is not a move
            el.style.transform = `translate${v.dir === "h" ? "X" : "Y"}(${clamped * cell}px)`;
          };
          const finish = (e, commit) => {
            if (e.pointerId !== active) return;
            active = null;
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerup", up);
            el.removeEventListener("pointercancel", cancel);
            el.classList.remove("drag");
            if (!commit) d = 0;   // an OS gesture or a call: no move
            const cur = vs.find(o => o.id === id);
            // the Mini may stop half out of the exit: then it drives out all the way
            if (id === p.target && cur.x + d + cur.len > p.size) d = p.size - cur.x;
            if (d) {
              vs = slide(vs, id, d);
              moves++;
              cnt.textContent = `Zetten: ${moves}`;
              ctx.audio.sfx("pickup", 0.4);
            }
            // jump to the new cell without the slide-back: no transition for this one frame
            el.style.transition = "none";
            place(vs.find(o => o.id === id));
            el.style.transform = "";
            requestAnimationFrame(() => { el.style.transition = ""; });
            if (isSolved(vs, p.target, p.size)) {
              done = true;
              requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("away")));
              setTimeout(() => ctx.solved(), 900);
            }
          };
          const up = e => finish(e, true), cancel = e => finish(e, false);
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerup", up);
          el.addEventListener("pointercancel", cancel);
        });
      };
      area.querySelector(".park-reset").onclick = () => {
        if (done) return;
        vs = p.vehicles.map(v => ({ ...v })); moves = 0; cnt.textContent = "Zetten: 0"; draw();
      };
      draw();
      ctx.setButton("", false);
    },
    check() { return null; },
  };
}
