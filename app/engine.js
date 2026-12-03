// Runs the story steps of a chapter: dialogue, scenes, exploring, puzzles, poem cards, scan prompts.
import { store } from "./store.js";
import { audio } from "./audio.js";
import { makeBook, FACES } from "./book3d.js";
import * as ui from "./ui.js";
import { PUZZLES } from "./puzzles/index.js";

const $ = id => document.getElementById(id);

// Poem text: escaped, and "word{{explanation}}" becomes the word with an (i) button that shows the explanation.
function poemHtml(text) {
  return ui.esc(text || "").replace(/(\S+)\{\{(.+?)\}\}/g, (m, w, tip) =>
    `<span class="tipword">${w}<button class="tipbtn" type="button" aria-label="Uitleg">i</button><span class="tiptext">${tip}</span></span>`);
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest(".tipbtn");
  if (b) b.parentElement.classList.toggle("open");
});

// One NFC reader for the whole visit. While a Web NFC scan is active and the page is in front, Chrome takes the tags,
// so Android does not open the tag's URL itself. Stopping the scan right after a read (the old way) let Android see the
// tag again while the phone still lay on the book: it opened the URL, the page reloaded and showed the start screen.
let nfcReader = null, nfcStarted = null, nfcHandler = null;
function nfcListen() {
  if (!nfcReader) {
    nfcReader = new NDEFReader();
    nfcReader.onreading = ev => nfcHandler && nfcHandler.reading(ev);
    nfcReader.onreadingerror = () => nfcHandler && nfcHandler.error();
  }
  if (!nfcStarted) nfcStarted = nfcReader.scan().catch(e => { nfcStarted = null; throw e; });
  return nfcStarted;
}

export class Engine {
  constructor(data, assets) {
    this.d = data;          // decrypted story: { chapters, scenes, poem, puzzles }
    this.assets = assets;   // name -> blob URL loader
    this.scene = null;
  }

  // ---------- text with board names ----------
  name(role) {
    const b = store.s.board;
    if (b && b.anne === role) return "Anne";
    const n = b && b.names && b.names[role];
    return n || this.d.roles[role] || role;
  }
  fill(text) {
    return text.replace(/\{(\w+)\}/g, (m, k) => (this.d.roles[k] ? this.name(k) : m));
  }
  who(w) {
    if (!w) return "";
    return this.d.roles[w] ? this.name(w) : w;
  }

  // ---------- chapter ----------
  async runChapter(n) {
    const ch = this.d.chapters[n];
    store.set({ current: n });
    ui.chapterTag(ch.tag || "");
    this.preload(ch);
    for (const step of ch.steps) await this.step(step, n);
  }

  preload(ch) {
    const imgs = new Set();
    for (const s of ch.steps) if (s[0] === "scene") imgs.add(this.d.scenes[s[1]].img);
    imgs.forEach(i => this.assets.url(i).catch(() => {}));
  }

  async step(s, n) {
    const [op, a, b] = s;
    switch (op) {
      case "music": return audio.play(a);
      case "sfx": return audio.sfx(a);
      case "wait": return ui.wait(a);
      case "scene": return this.setScene(a);
      case "say": return ui.say(this.who(a), this.fill(b));
      case "think": return ui.say("Anne", this.fill(a), true);
      case "title": return this.titleCard(a, b);
      case "letter": return this.letter(a);
      case "explore": return this.explore(a || {});
      case "puzzle": return this.puzzle(a);
      case "poem": return this.poem(a, n);
      case "board": return this.boardForm();
      case "choose": return this.choose(a);
      case "done": store.set({ done: Math.max(store.s.done, a) }); return;
      case "scan": return this.scanPrompt(a);
      case "end": return this.finalPage();
      default: console.warn("unknown step", s);
    }
  }

  async setScene(id) {
    this.scene = id;
    this.clearHot();
    const sc = this.d.scenes[id];
    const url = await this.assets.url(sc.img).catch(() => null);
    if (url) await ui.setScene(url);
  }

  clearHot() { $("hot").innerHTML = ""; }

  // ---------- titles and letters ----------
  async titleCard(n, title) {
    const el = ui.sheet(`<div style="flex:1"></div><h2>${n === 0 ? "Proloog" : "Hoofdstuk " + n}</h2>
      <h1>${ui.esc(title)}</h1><div style="flex:1"></div><button class="btn">Begin</button>`);
    await ui.clickOnce(el.querySelector(".btn"));
    ui.closeSheet();
  }

  async letter(text) {
    const el = ui.sheet(`<h2>Een brief voor Anne</h2>
      <div class="letter"><div class="lines">${poemHtml(text)}</div><div class="seal">S</div></div>
      <div style="height:10px"></div><button class="btn">Verder</button>`);
    await ui.clickOnce(el.querySelector(".btn"));
    ui.closeSheet();
  }

  // ---------- explore: tap the picture ----------
  explore(opt) {
    const sc = this.d.scenes[this.scene];
    const hot = $("hot");
    const need = opt.need || [];
    const seen = new Set();
    const hasGo = (sc.hot || []).some(h => h.go && (!h.only || h.only.includes(opt.id)));
    ui.hintLine(opt.hint || "Tik op dingen in de afbeelding.");
    return new Promise(resolve => {
      let busy = false;
      const finish = id => { cleanup(); resolve(id); };
      const hint = document.createElement("div");
      hint.className = "explorehint";
      const updHint = () => {
        const left = need.filter(x => !seen.has(x)).length;
        hint.textContent = left ? `Nog ${left} ding${left > 1 ? "en" : ""} te ontdekken` : "";
        hint.style.display = left && !opt.quiet ? "" : "none";
      };
      hot.appendChild(hint);
      updHint();

      for (const h of sc.hot || []) {
        if (h.only && !h.only.includes(opt.id)) continue;
        if (h.go) {
          const g = document.createElement("button");
          g.className = "go";
          g.style.left = h.x * 100 + "%";
          g.style.top = h.y * 100 + "%";
          g.textContent = h.arrow || "➜";
          g.onclick = ev => { ev.stopPropagation(); if (!busy) finish("go:" + h.go); };
          if (h.after && ![...h.after].every(x => seen.has(x))) g.style.display = "none";
          g.dataset.after = (h.after || []).join(",");
          hot.appendChild(g);
        }
      }
      const showGos = () => hot.querySelectorAll(".go").forEach(g => {
        const af = g.dataset.after ? g.dataset.after.split(",") : [];
        g.style.display = af.every(x => seen.has(x)) ? "" : "none";
      });

      const onTap = async ev => {
        if (busy || ev.target.closest(".go")) return;
        const r = hot.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        ui.ring(x * 100, y * 100);
        const h = (sc.hot || []).find(h => !h.go && (!h.only || h.only.includes(opt.id)) &&
          Math.hypot((x - h.x) * r.width / r.height, y - h.y) < Math.max(h.r || 0.06, 0.05));
        if (!h) return;
        busy = true;
        if (h.pn) {
          const key = this.scene + ":" + h.id;
          if (!store.s.found[key]) {
            store.s.found[key] = 1;
            store.set({ pepernoten: store.s.pepernoten + 1 });
            audio.sfx("pickup");
            ui.flyPepernoot(h.x * 100, h.y * 100);
            ui.updateBar();
            await ui.say("", h.text ? this.fill(h.text) : "Een pepernoot! Daar kun je een hint mee kopen.");
          }
        } else {
          for (const [w, t] of h.lines || []) await ui.say(this.who(w), this.fill(t), w === "think");
        }
        seen.add(h.id);
        updHint();
        showGos();
        ui.setPanel("", opt.idle || "");
        busy = false;
        if (!hasGo && need.length && need.every(x => seen.has(x))) finish("all");
      };
      ui.setPanel("", opt.idle || "");
      hot.addEventListener("pointerup", onTap);
      const cleanup = () => {
        hot.removeEventListener("pointerup", onTap);
        this.clearHot();
        ui.hintLine("");
      };
    });
  }

  // ---------- a choice in the story (red light): wrong options answer back, the right one goes on ----------
  async choose(o) {
    const el = ui.sheet(`<div class="choose-card"><h1>${ui.esc(this.fill(o.prompt))}</h1>
      <div class="choose">${o.options.map((x, i) => `<button class="btn light" data-i="${i}">${ui.esc(x.t)}</button>`).join("")}</div>
      <p class="choose-reply" style="min-height:3em;font-style:italic"></p></div>`);
    el.classList.add("clear");   // keep the picture (the red light) visible above the choice
    const reply = el.querySelector(".choose-reply");
    const pick = await new Promise(resolve => el.querySelectorAll(".choose .btn").forEach(b => b.onclick = () => {
      const x = o.options[+b.dataset.i];
      if (x.ok) return resolve(x);
      audio.sfx("wrong");
      reply.textContent = this.fill(x.reply);
    }));
    ui.closeSheet();
    if (o.fx === "flash") {
      const f = document.createElement("div");
      f.className = "flash";
      document.body.appendChild(f);
      audio.sfx("scan", 0.4);
      setTimeout(() => f.remove(), 900);
      await ui.wait(700);
    }
    if (pick.reply) await ui.say("", this.fill(pick.reply));
  }

  // ---------- puzzles ----------
  async puzzle(id) {
    const p = this.d.puzzles[id];
    const mod = PUZZLES[p.type];
    audio.play("puzzle");
    const el = ui.sheet(`
      <div class="pz-head"><span class="pz-num">Puzzel ${p.n}</span><span class="pz-num"><i class="pn"></i> <b class="pzpn">${store.s.pepernoten}</b></span></div>
      <h1>${ui.esc(p.title)}</h1>
      <p>${this.fill(p.text).split("\n").map(ui.esc).join("<br>")}</p>
      <div class="pz-area"></div>
      <div class="hintbox" style="display:none"></div>
      <div class="pz-hints">${p.hints.map((h, i) => `<button class="pz-hint" data-i="${i}">Hint ${i + 1}<br><i class="pn"></i> 1</button>`).join("")}</div>
      <div class="row"><button class="btn check">${p.button || "Klaar!"}</button></div>`);
    const area = el.querySelector(".pz-area"), hb = el.querySelector(".hintbox");
    const used = store.s.hintsUsed[id] || (store.s.hintsUsed[id] = []);
    const showHint = i => { hb.style.display = ""; hb.textContent = this.fill(p.hints[i]); };
    el.querySelectorAll(".pz-hint").forEach(b => {
      const i = +b.dataset.i;
      if (used.includes(i)) b.classList.add("open");
      b.onclick = () => {
        if (used.includes(i)) return showHint(i);
        if (i > 0 && !used.includes(i - 1)) { hb.style.display = ""; hb.textContent = "Open eerst de vorige hint."; return; }
        if (store.s.pepernoten > 0) store.s.pepernoten--;
        else if (!p.freeHintGiven) { p.freeHintGiven = true; hb.style.display = ""; }
        used.push(i);
        store.save();
        b.classList.add("open");
        el.querySelector(".pzpn").textContent = store.s.pepernoten;
        ui.updateBar();
        showHint(i);
      };
    });
    const solvedP = new Promise(resolve => {
      const ctx = {
        p, engine: this, store, audio, area,
        img: name => this.assets.url(name),
        fill: t => this.fill(t), name: r => this.name(r),
        solved: () => resolve(),
        wrong: msg => { audio.sfx("wrong"); ui.stamp(false); if (msg) { hb.style.display = ""; hb.textContent = msg; } },
        setButton: (txt, show = true) => { const c = el.querySelector(".check"); c.textContent = txt; c.style.display = show ? "" : "none"; },
      };
      const inst = mod(ctx);
      inst.render(area);
      el.querySelector(".check").onclick = async () => {
        const r = await inst.check();
        if (r === true) resolve(); else if (r !== null) ctx.wrong(typeof r === "string" ? this.fill(r) : "");
      };
    });
    await solvedP;
    store.s.solved[id] = 1;
    store.save();
    audio.sfx("solved");
    ui.stamp(true);
    await ui.wait(1500);
    ui.closeSheet();
  }

  // ---------- poem card ----------
  async poem(i, n) {
    const text = this.d.poem[i] || "";
    const el = ui.sheet(`<h2>Een stukje gedicht</h2>
      <div class="poem"><div class="lines">${poemHtml(text)}</div><div class="sig">${i === this.d.poem.length - 1 ? "Sint en Piet" : ""}</div></div>
      <p class="small">Lees het hardop voor!</p>
      <button class="btn">Verder</button>`);
    await ui.clickOnce(el.querySelector(".btn"));
    ui.closeSheet();
  }

  // ---------- scan the next face ----------
  // The page reads the tag itself (Web NFC, Chrome on Android). Resolves "scanned" or "skip".
  async scanPrompt(face) {
    const f = FACES[face];
    const canNfc = "NDEFReader" in window;
    audio.sfx("scan");
    const el = ui.sheet(`<h2>Volgend hoofdstuk</h2>
      <h1>Scan de ${f.label}<br>van je puzzelboek</h1>
      <div class="bookslot"></div>
      <p class="small status">${canNfc ? `Houd je telefoon tegen het midden van de ${f.label}.` :
        "Deze telefoon of browser kan geen NFC-tags lezen vanuit een webpagina (dat kan Chrome op Android)."}</p>
      ${canNfc ? `<button class="btn startscan" style="display:none">Start scannen</button>` : ""}
      ${this.meta && this.meta.dev ? `<button class="btn light devscan">Scan NFC (test)</button>` : ""}
      <button class="link skip" style="visibility:${canNfc ? "hidden" : "visible"}">${canNfc ? "Lukt het scannen niet? Ga dan hier verder." : "Ga verder zonder scannen"}</button>`);
    const book = makeBook();
    el.querySelector(".bookslot").appendChild(book.el);
    book.show(1);
    setTimeout(() => book.show(face), 500);
    const status = el.querySelector(".status"), skip = el.querySelector(".skip"), start = el.querySelector(".startscan");
    const skipTimer = setTimeout(() => { skip.style.visibility = "visible"; }, 40000);
    const say = t => { status.textContent = t; };

    const result = await new Promise(resolve => {
      skip.onclick = () => resolve("skip");
      const dev = el.querySelector(".devscan");
      if (dev) dev.onclick = () => resolve("scanned");
      if (!canNfc) return;
      // The reader stays on for the rest of the visit (see nfcListen); this prompt only listens while it is open.
      nfcHandler = {
        reading: ev => {
          const got = this.faceFromRecords(ev.message.records);
          if (got === face) resolve("scanned");
          else if (got) { audio.sfx("wrong"); say(`Dat is de ${FACES[got].label}. Je zoekt de ${f.label}!`); }
          else say("Deze tag ken ik niet. Probeer de " + f.label + ".");
        },
        error: () => say("Lezen lukte niet. Houd de telefoon iets langer stil tegen het boek."),
      };
      const go = () => nfcListen()
        .then(() => { start.style.display = "none"; say(`Houd je telefoon tegen het midden van de ${f.label}.`); })
        .catch(e => {
          start.style.display = "";
          say(e.name === "NotAllowedError" ? "Tik op 'Start scannen' en sta NFC toe." : "Zet NFC aan in de instellingen van je telefoon en tik dan op 'Start scannen'.");
        });
      start.onclick = go;
      go();
    });
    nfcHandler = null;   // keep reading (so Android does not open the tag URL), but ignore tags from now on
    clearTimeout(skipTimer);
    if (result === "scanned") { audio.sfx("solved", 0.6); await ui.wait(500); }
    ui.closeSheet();
    return result;
  }

  // A tag holds either a URL (…?z=<token>…) or a text record with the token.
  faceFromRecords(records) {
    const faces = (this.meta && this.meta.faces) || {};
    for (const r of records) {
      let s = "";
      try {
        s = new TextDecoder(r.encoding || "utf-8").decode(r.data);
      } catch { continue; }
      let token = s.trim();
      try { token = new URL(s).searchParams.get("z") || token; } catch { /* not a URL */ }
      if (faces[token]) return faces[token];
    }
    return null;
  }

  // ---------- board attendance list (chapter 5) ----------
  async boardForm() {
    const roles = this.d.boardRoles;
    const label = r => { const s = this.d.roles[r].replace(/^(de|het) /, ""); return s[0].toUpperCase() + s.slice(1); };
    const prev = store.s.board || { anne: "", names: {} };
    const el = ui.sheet(`<h2>Presentielijst</h2><h1>Bestuur JV Immanuel</h1>
      <p>Welke functie heb jij?</p>
      <select class="anne" style="font-size:18px;padding:8px;border-radius:8px">
        <option value="">Kies je functie...</option>
        ${roles.map(r => `<option value="${r}" ${prev.anne === r ? "selected" : ""}>${label(r)}</option>`).join("")}
      </select>
      <p>Wie zitten er nog meer in het bestuur? Vul de voornamen in.</p>
      <div class="names" style="display:flex;flex-direction:column;gap:8px"></div>
      <button class="btn">Klaar</button>`);
    const sel = el.querySelector(".anne"), box = el.querySelector(".names");
    const draw = () => {
      box.innerHTML = roles.filter(r => r !== sel.value).map(r =>
        `<label style="display:flex;gap:8px;align-items:center;font-size:16px"><span style="flex:1">${label(r)}</span>
         <input data-r="${r}" value="${ui.esc(prev.names[r] || "")}" style="flex:1.2;font-size:17px;padding:8px;border-radius:8px;border:2px solid #b78a5a"></label>`).join("");
    };
    sel.onchange = draw;
    draw();
    for (;;) {
      await ui.clickOnce(el.querySelector(".btn"));
      if (!sel.value) { sel.focus(); continue; }
      const names = {};
      box.querySelectorAll("input").forEach(i => { names[i.dataset.r] = i.value.trim(); });
      store.set({ board: { anne: sel.value, names } });
      break;
    }
    ui.closeSheet();
  }

  // ---------- after the finale ----------
  async finalPage() {
    audio.play("finale");
    const el = ui.sheet(`<h2>Het hele gedicht</h2>
      <div class="poem"><div class="lines">${poemHtml([this.d.poemIntro, ...this.d.poem].filter(Boolean).join("\n\n"))}</div><div class="sig">Sint en Piet</div></div>
      <p class="small">Dit puzzelboek blijft op je telefoon bewaard, ook als het echte boek gesloopt is.</p>
      <button class="btn light again">Hoofdstuk opnieuw bekijken</button>`);
    el.querySelector(".again").onclick = () => this.replayMenu();
    return new Promise(() => {});
  }

  replayMenu() {
    const el = ui.sheet(`<h2>Terugkijken</h2><h1>Kies een hoofdstuk</h1>
      ${this.d.chapters.map((c, i) => `<button class="btn light" data-i="${i}">${i === 0 ? "Proloog" : i === 7 ? "Finale" : "Hoofdstuk " + i}: ${ui.esc(c.title)}</button>`).join("")}
      <button class="link back">Terug naar het gedicht</button>`);
    el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { location.href = `?replay=${b.dataset.i}`; });
    el.querySelector(".back").onclick = () => this.finalPage();
  }
}
