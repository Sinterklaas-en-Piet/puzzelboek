// Boot: read the passphrase (QR or tag URL), decrypt the story, pick the chapter for the scanned face.
import { deriveKey, fetchDecrypt } from "./crypto.js";
import { store } from "./store.js";
import { audio } from "./audio.js";
import { Engine } from "./engine.js";
import { FACES } from "./book3d.js";
import * as ui from "./ui.js";

const $ = id => document.getElementById(id);
const FINALE = 7;

async function boot() {
  store.load();
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("p")) store.set({ pass: h.get("p") });
  if (q.has("debug")) { document.body.classList.add("debug"); import("../devtest.js").catch(() => {}); }
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);

  ui.updateBar();
  $("mute").onclick = () => { audio.setMuted(!store.s.muted); ui.updateBar(); };

  if (!store.s.pass) return locked();
  ui.sheet(`<div class="spinner"></div><p class="small">Het puzzelboek wordt geopend...</p>`);

  let data, key, meta;
  try {
    meta = await (await fetch("meta.json", { cache: "no-store" })).json();
    key = await deriveKey(store.s.pass, meta);
    data = JSON.parse(new TextDecoder().decode(await fetchDecrypt(key, "d/" + meta.story)));
  } catch (e) {
    console.error(e);
    return locked(true);
  }

  const cache = {};
  const assets = {
    url(name) {
      if (!cache[name]) {
        const a = data.assets[name];
        if (!a) return Promise.reject(new Error("no asset " + name));
        cache[name] = fetchDecrypt(key, "d/" + a.f).then(buf => URL.createObjectURL(new Blob([buf], { type: a.t })));
      }
      return cache[name];
    },
  };

  // only the newest tab plays: an NFC scan often opens a new tab
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("puzzelboek") : null;
  if (bc) {
    bc.postMessage("new");
    bc.onmessage = () => { audio.play(null); ui.sheet(`<div style="flex:1"></div><h1>Het puzzelboek gaat verder in het andere tabblad.</h1><div style="flex:1"></div>`); };
  }
  document.addEventListener("visibilitychange", () => (document.hidden ? audio.suspend() : audio.resume()));

  const engine = new Engine(data, assets);
  engine.meta = meta;
  if (q.has("debug")) window.__engine = engine;
  const token = q.get("z");
  const face = token ? meta.faces[token] : null;
  const replay = q.has("replay") ? +q.get("replay") : null;

  await startTap();
  ui.closeSheet();

  if (q.has("debug") && q.get("puzzle")) return engine.puzzle(q.get("puzzle"));
  if (replay !== null) return play(engine, replay, true);
  if (face) return onFace(engine, face);
  if (store.s.done >= 6) return play(engine, FINALE, true);
  if (store.s.done === 0 && !store.s.introDone) return play(engine, 0);
  return resume(engine);
}

function locked(bad) {
  ui.sheet(`<div style="flex:1"></div><h1>${bad ? "Deze sleutel past niet" : "Dit is een geheim puzzelboek"}</h1>
    <p style="text-align:center">${bad ? "Er ging iets mis bij het openen. Houd je telefoon nog eens tegen de voorkant van het boek." :
      "Het opent alleen met het echte boek. Zet NFC aan en houd je telefoon tegen de voorkant."}</p><div style="flex:1"></div>`);
}

function startTap() {
  const el = ui.sheet(`<div style="flex:1"></div><h2>Anne’s</h2><h1 style="font-family:'Great Vibes',cursive;font-size:56px;font-weight:400">Puzzelboek</h1>
    <p class="small">Zet je geluid aan</p>
    <div class="hintbox" style="font-style:normal;font-size:15px;line-height:1.4;margin:6px 4px 0">
      <b>Iedereen mag meekijken!</b> Cast je scherm naar de tv als dat kan:<br>
      Android: veeg van boven naar beneden en kies <i>Scherm casten</i>, <i>Smart View</i> of <i>Screen Cast</i>, en kies de tv.<br>
      iPhone: Bedieningspaneel → <i>Synchrone weergave</i>.</div>
    <div style="flex:1"></div><button class="btn">Tik om te beginnen</button><div style="flex:.4"></div>`);
  return ui.clickOnce(el.querySelector(".btn")).then(() => audio.unlock());
}

async function onFace(engine, face) {
  const n = face; // face n opens chapter n
  if (n <= store.s.done) {
    const el = ui.sheet(`<div style="flex:1"></div><h1>Dit hoofdstuk heb je al opgelost</h1>
      <div class="row"><button class="btn again">Opnieuw bekijken</button><button class="btn light on">Verder waar ik was</button></div><div style="flex:1"></div>`);
    const r = await Promise.race([ui.clickOnce(el.querySelector(".again")).then(() => 1), ui.clickOnce(el.querySelector(".on")).then(() => 0)]);
    ui.closeSheet();
    return r ? play(engine, n, true) : resume(engine);
  }
  if (n > store.s.done + 1) {
    const need = FACES[store.s.done + 1] || FACES[1];
    const el = ui.sheet(`<div style="flex:1"></div><h1>Nog niet zo snel!</h1>
      <p style="text-align:center">Eerst moet je ${store.s.done === 0 ? "het boek openen met de QR-code en " : ""}de <b>${need.label}</b> scannen.</p>
      <div style="flex:1"></div><button class="link far">Ik was al verder (op een andere telefoon)</button>`);
    await ui.clickOnce(el.querySelector(".far"));
    store.set({ done: n - 1, introDone: true });
    ui.closeSheet();
  }
  if (n === 1 && !store.s.introDone) { await engine.runChapter(0); store.set({ introDone: true }); }
  return play(engine, n);
}

async function resume(engine) {
  const next = store.s.done + 1;
  const el = ui.sheet(`<div style="flex:1"></div><h1>Welkom terug, Anne!</h1>
    <p style="text-align:center">Je bent bij hoofdstuk ${next}.</p>
    <div class="row"><button class="btn go">Scan-opdracht tonen</button></div><div style="flex:1"></div>`);
  await ui.clickOnce(el.querySelector(".go"));
  ui.closeSheet();
  await chain(engine, next);
}

async function play(engine, n, replay = false) {
  await engine.runChapter(n);
  if (n === 0) store.set({ introDone: true });
  if (replay && n !== FINALE) return engine.replayMenu();
  if (n === 6) return play(engine, FINALE);
  if (n < 6 && !replay) await chain(engine, n + 1);
}

// show the scan prompt for chapter n; the page reads the tag (or a tag URL reloads the page)
async function chain(engine, n) {
  if (n > 6) return play(engine, FINALE);
  await engine.scanPrompt(n); // "scanned" (Web NFC or test button) or "skip"
  return play(engine, n);
}

boot();
