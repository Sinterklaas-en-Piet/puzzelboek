// Screen pieces: dialogue panel, scene image, tap feedback, full-screen sheets.
import { store } from "./store.js";

const $ = id => document.getElementById(id);
export const wait = ms => new Promise(r => setTimeout(r, ms));

export function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// ---------- dialogue ----------
let skipTyping = null;
export function setName(who) {
  const t = $("nameTag");
  t.textContent = who || "";
  t.classList.toggle("on", !!who);
}

export function typeText(html, think = false) {
  const box = $("text");
  box.innerHTML = "";
  const span = document.createElement("span");
  if (think) span.className = "think";
  box.appendChild(span);
  const plain = html; // text only, no markup inside dialogue
  return new Promise(resolve => {
    let i = 0;
    const tick = () => {
      i = Math.min(plain.length, i + 2);
      span.textContent = plain.slice(0, i);
      if (i < plain.length) timer = setTimeout(tick, 22); else { skipTyping = null; resolve(); }
    };
    let timer = setTimeout(tick, 22);
    skipTyping = () => { clearTimeout(timer); span.textContent = plain; skipTyping = null; resolve(); };
  });
}

export function tapToContinue() {
  $("next").classList.add("on");
  return new Promise(resolve => {
    const go = e => {
      if (e.target.closest("#bar") || e.target.closest("#overlay")) return;
      document.removeEventListener("pointerup", go);
      $("next").classList.remove("on");
      resolve();
    };
    setTimeout(() => document.addEventListener("pointerup", go), 120);
  });
}

export async function say(who, text, think = false) {
  setName(who);
  const typing = typeText(text, think);
  const skip = e => { if (!e.target.closest("#bar") && skipTyping) skipTyping(); };
  document.addEventListener("pointerup", skip);
  await typing;
  document.removeEventListener("pointerup", skip);
  await tapToContinue();
}

export function setPanel(who, text) { setName(who); $("text").textContent = text; }

// ---------- scene ----------
let front = "bg";
export function setScene(url) {
  return new Promise(resolve => {
    const back = front === "bg" ? "bg2" : "bg";
    const img = $(back);
    img.onload = () => {
      $(back).style.opacity = 1;
      $(front).style.opacity = 0;
      front = back;
      setTimeout(resolve, 350);
    };
    img.onerror = () => resolve();
    img.src = url;
  });
}

export function chapterTag(text) {
  const t = $("chapterTag");
  t.textContent = text || "";
  t.classList.toggle("on", !!text);
}

export function ring(xPct, yPct) {
  const r = document.createElement("div");
  r.className = "ring";
  r.style.left = xPct + "%";
  r.style.top = yPct + "%";
  $("fx").appendChild(r);
  setTimeout(() => r.remove(), 700);
}

export function flyPepernoot(xPct, yPct) {
  const fx = $("fx"), stage = $("stage").getBoundingClientRect(), target = $("peper").getBoundingClientRect();
  const d = document.createElement("div");
  d.className = "flypn";
  d.innerHTML = '<i class="pn"></i>';
  d.style.left = xPct + "%";
  d.style.top = yPct + "%";
  fx.appendChild(d);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    d.style.left = (target.left - stage.left + 9) + "px";
    d.style.top = (target.top - stage.top + 9) + "px";
    d.style.transform = "scale(.6)";
  }));
  setTimeout(() => d.remove(), 1000);
}

export function updateBar() {
  $("peper").querySelector("b").textContent = store.s.pepernoten;
  $("mute").classList.toggle("off", store.s.muted);
}
export function hintLine(t) { $("hintline").textContent = t || ""; }

// ---------- overlay sheets ----------
export function sheet(html) {
  const o = $("overlay");
  o.innerHTML = `<div class="sheet">${html}</div>`;
  o.classList.add("on");
  o.scrollTop = 0;
  return o.firstElementChild;
}
export function closeSheet() {
  const o = $("overlay");
  o.classList.remove("on");
  o.innerHTML = "";
}
export function clickOnce(el) { return new Promise(r => el.addEventListener("click", r, { once: true })); }

export function stamp(ok, text) {
  const v = document.createElement("div");
  v.className = "verdict " + (ok ? "ok" : "no");
  v.textContent = text || (ok ? "Opgelost!" : "Helaas!");
  document.body.appendChild(v);
  setTimeout(() => v.remove(), ok ? 1600 : 1100);
}
